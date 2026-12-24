import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client';
import { AppException, ErrorCode } from '../../../common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { OBJECTIVE_QUESTION_TYPES } from '../scholarship-exams.constants';

export interface GradeableQuestion {
  id: string;
  questionType: string;
  marks: number;
  negativeMarks: number;
  correctAnswerJson: unknown;
  options: Array<{ id: string; isCorrect: boolean }>;
}

export interface GradeableAnswer {
  questionId: string;
  selectedOptionIds: string[];
  textAnswer: string | null;
  numericAnswer: number | null;
}

export interface GradedAnswerOutcome {
  attempted: boolean;
  isEvaluated: boolean;
  isCorrect: boolean | null;
  marksAwarded: number;
}

export function gradeObjectiveAnswer(
  question: GradeableQuestion,
  answer: GradeableAnswer | undefined,
  examNegativeEnabled: boolean,
  defaultNegativeMarks: number,
): GradedAnswerOutcome {
  if (!answer) {
    return {
      attempted: false,
      isEvaluated: OBJECTIVE_QUESTION_TYPES.has(question.questionType),
      isCorrect: OBJECTIVE_QUESTION_TYPES.has(question.questionType)
        ? false
        : null,
      marksAwarded: 0,
    };
  }

  const penalty = examNegativeEnabled
    ? Number(
        question.negativeMarks > 0
          ? question.negativeMarks
          : defaultNegativeMarks,
      )
    : 0;

  if (
    question.questionType === 'MCQ_SINGLE' ||
    question.questionType === 'TRUE_FALSE'
  ) {
    const selected = answer.selectedOptionIds ?? [];
    if (selected.length === 0) {
      return {
        attempted: false,
        isEvaluated: true,
        isCorrect: false,
        marksAwarded: 0,
      };
    }
    const correctIds = question.options
      .filter((o) => o.isCorrect)
      .map((o) => o.id);
    const isCorrect = selected.length === 1 && correctIds.includes(selected[0]);
    return {
      attempted: true,
      isEvaluated: true,
      isCorrect,
      marksAwarded: isCorrect ? question.marks : penalty > 0 ? -penalty : 0,
    };
  }

  if (question.questionType === 'MCQ_MULTI') {
    const selected = Array.from(new Set(answer.selectedOptionIds ?? []));
    if (selected.length === 0) {
      return {
        attempted: false,
        isEvaluated: true,
        isCorrect: false,
        marksAwarded: 0,
      };
    }
    const correctSet = new Set(
      question.options.filter((o) => o.isCorrect).map((o) => o.id),
    );
    const isCorrect =
      correctSet.size > 0 &&
      selected.length === correctSet.size &&
      selected.every((id) => correctSet.has(id));
    return {
      attempted: true,
      isEvaluated: true,
      isCorrect,
      marksAwarded: isCorrect ? question.marks : penalty > 0 ? -penalty : 0,
    };
  }

  if (question.questionType === 'NUMERICAL') {
    if (answer.numericAnswer === null || answer.numericAnswer === undefined) {
      return {
        attempted: false,
        isEvaluated: true,
        isCorrect: false,
        marksAwarded: 0,
      };
    }
    const cfg = question.correctAnswerJson as
      { value?: number; tolerance?: number } | number | null;
    const target = typeof cfg === 'number' ? cfg : Number(cfg?.value);
    const tolerance =
      typeof cfg === 'object' && cfg !== null && Number.isFinite(cfg.tolerance)
        ? Number(cfg.tolerance)
        : 0.001;
    const isCorrect =
      Number.isFinite(target) &&
      Math.abs(Number(answer.numericAnswer) - target) <= tolerance;
    return {
      attempted: true,
      isEvaluated: true,
      isCorrect,
      marksAwarded: isCorrect ? question.marks : penalty > 0 ? -penalty : 0,
    };
  }

  // Non-objective / manual evaluation types
  const hasResponse =
    (answer.selectedOptionIds?.length ?? 0) > 0 ||
    Boolean(answer.textAnswer?.trim()) ||
    (answer.numericAnswer !== null && answer.numericAnswer !== undefined);

  return {
    attempted: hasResponse,
    isEvaluated: !hasResponse,
    isCorrect: null,
    marksAwarded: 0,
  };
}

@Injectable()
export class ScholarshipEvaluationService {
  constructor(private readonly prisma: PrismaService) {}

  async evaluateAttempt(attemptId: string) {
    const attempt = await this.prisma.scholarshipExamAttempt.findUnique({
      where: { id: attemptId },
      include: {
        exam: {
          include: {
            questions: {
              include: { options: true },
            },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      throw new AppException('Attempt not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
    let totalMarks = 0;
    let positiveMarks = 0;
    let negativeMarks = 0;
    let attemptedCount = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let pendingManual = 0;

    for (const q of attempt.exam.questions) {
      const qMarks = Number(q.marks);
      totalMarks += qMarks;
      const ans = answerMap.get(q.id);

      // Preserve already manually evaluated answers
      if (
        ans &&
        ans.isEvaluated &&
        !OBJECTIVE_QUESTION_TYPES.has(q.questionType)
      ) {
        const awarded = Number(ans.marksAwarded ?? 0);
        attemptedCount += 1;
        if (awarded > 0) positiveMarks += awarded;
        if (awarded < 0) negativeMarks += Math.abs(awarded);
        if (ans.isCorrect) correctCount += 1;
        else incorrectCount += 1;
        continue;
      }

      const outcome = gradeObjectiveAnswer(
        {
          id: q.id,
          questionType: q.questionType,
          marks: qMarks,
          negativeMarks: Number(q.negativeMarks),
          correctAnswerJson: q.correctAnswerJson,
          options: q.options.map((o) => ({ id: o.id, isCorrect: o.isCorrect })),
        },
        ans
          ? {
              questionId: ans.questionId,
              selectedOptionIds: ans.selectedOptionIds,
              textAnswer: ans.textAnswer,
              numericAnswer:
                ans.numericAnswer !== null ? Number(ans.numericAnswer) : null,
            }
          : undefined,
        attempt.exam.negativeMarkingEnabled,
        Number(attempt.exam.negativeMarksPerWrong),
      );

      if (outcome.attempted) attemptedCount += 1;
      if (!outcome.isEvaluated) {
        pendingManual += 1;
      } else if (outcome.attempted) {
        if (outcome.isCorrect) correctCount += 1;
        else incorrectCount += 1;
        if (outcome.marksAwarded > 0) positiveMarks += outcome.marksAwarded;
        if (outcome.marksAwarded < 0)
          negativeMarks += Math.abs(outcome.marksAwarded);
      }

      if (ans) {
        await this.prisma.scholarshipExamAnswer.update({
          where: { id: ans.id },
          data: {
            isEvaluated: outcome.isEvaluated,
            isCorrect: outcome.isCorrect,
            marksAwarded: new Prisma.Decimal(outcome.marksAwarded.toFixed(2)),
          },
        });
      }
    }

    const totalQuestions = attempt.exam.questions.length;
    const unansweredCount = Math.max(0, totalQuestions - attemptedCount);
    const finalScore = Number((positiveMarks - negativeMarks).toFixed(2));
    const effectiveTotalMarks =
      totalMarks > 0 ? totalMarks : Number(attempt.exam.totalMarks);
    const percentage =
      effectiveTotalMarks > 0
        ? Number(((finalScore / effectiveTotalMarks) * 100).toFixed(2))
        : 0;
    const accuracy =
      attemptedCount > 0
        ? Number(((correctCount / attemptedCount) * 100).toFixed(2))
        : 0;
    const completionTimeSeconds =
      attempt.completionTimeSeconds ??
      Math.max(
        1,
        Math.round(
          ((attempt.submittedAt ?? new Date()).getTime() -
            attempt.startedAt.getTime()) /
            1000,
        ),
      );
    const passed = finalScore >= Number(attempt.exam.passingMarks);

    const result = await this.prisma.scholarshipExamResult.upsert({
      where: { attemptId: attempt.id },
      update: {
        totalQuestions,
        attemptedQuestions: attemptedCount,
        correctCount,
        incorrectCount,
        unansweredCount,
        positiveMarks: new Prisma.Decimal(positiveMarks.toFixed(2)),
        negativeMarks: new Prisma.Decimal(negativeMarks.toFixed(2)),
        finalScore: new Prisma.Decimal(finalScore.toFixed(2)),
        totalMarks: new Prisma.Decimal(effectiveTotalMarks.toFixed(2)),
        percentage: new Prisma.Decimal(
          Math.max(-100, Math.min(100, percentage)).toFixed(2),
        ),
        accuracy: new Prisma.Decimal(accuracy.toFixed(2)),
        completionTimeSeconds,
        passed,
        isScholarshipEligible: passed && !attempt.isDisqualified,
        isFinalized: pendingManual === 0,
      },
      create: {
        examId: attempt.examId,
        attemptId: attempt.id,
        studentUserId: attempt.studentUserId,
        totalQuestions,
        attemptedQuestions: attemptedCount,
        correctCount,
        incorrectCount,
        unansweredCount,
        positiveMarks: new Prisma.Decimal(positiveMarks.toFixed(2)),
        negativeMarks: new Prisma.Decimal(negativeMarks.toFixed(2)),
        finalScore: new Prisma.Decimal(finalScore.toFixed(2)),
        totalMarks: new Prisma.Decimal(effectiveTotalMarks.toFixed(2)),
        percentage: new Prisma.Decimal(
          Math.max(-100, Math.min(100, percentage)).toFixed(2),
        ),
        accuracy: new Prisma.Decimal(accuracy.toFixed(2)),
        completionTimeSeconds,
        passed,
        isScholarshipEligible: passed && !attempt.isDisqualified,
        isFinalized: pendingManual === 0,
      },
    });

    if (pendingManual === 0 && !attempt.isDisqualified) {
      await this.prisma.scholarshipExamAttempt.update({
        where: { id: attempt.id },
        data: { status: 'EVALUATED' },
      });
    }

    return { result, pendingManual };
  }

  async manualEvaluateAnswer(params: {
    answerId: string;
    marksAwarded: number;
    isCorrect?: boolean;
    evaluatorNote?: string;
    actorUserId: string;
  }) {
    const answer = await this.prisma.scholarshipExamAnswer.findUnique({
      where: { id: params.answerId },
      include: { question: true, attempt: true },
    });
    if (!answer) {
      throw new AppException('Answer not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    const maxMarks = Number(answer.question.marks);
    if (params.marksAwarded > maxMarks) {
      throw new AppException(
        `Awarded marks cannot exceed question maximum (${maxMarks}).`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    await this.prisma.scholarshipExamAnswer.update({
      where: { id: answer.id },
      data: {
        marksAwarded: new Prisma.Decimal(params.marksAwarded.toFixed(2)),
        isCorrect: params.isCorrect ?? params.marksAwarded >= maxMarks * 0.5,
        isEvaluated: true,
        evaluatedByUserId: params.actorUserId,
        evaluatorNote: params.evaluatorNote?.trim() || null,
        evaluatedAt: new Date(),
      },
    });

    return this.evaluateAttempt(answer.attemptId);
  }

  /**
   * Default ranking rules:
   * 1. Highest finalScore
   * 2. Highest correctCount
   * 3. Lowest incorrectCount
   * 4. Shortest valid completionTimeSeconds
   * Remaining exact ties are flagged for admin review.
   */
  async generateRankingsAndSelectWinners(examId: string, actorUserId: string) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: { prizes: { orderBy: { rankNumber: 'asc' } } },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const attempts = await this.prisma.scholarshipExamAttempt.findMany({
      where: {
        examId,
        status: { in: ['SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED'] },
      },
      select: { id: true },
    });

    for (const att of attempts) {
      await this.evaluateAttempt(att.id);
    }

    const results = await this.prisma.scholarshipExamResult.findMany({
      where: {
        examId,
        attempt: { isDisqualified: false },
      },
      orderBy: [
        { finalScore: 'desc' },
        { correctCount: 'desc' },
        { incorrectCount: 'asc' },
        { completionTimeSeconds: 'asc' },
      ],
      include: { attempt: true },
    });

    let currentRank = 1;
    const ranked: Array<{ id: string; rank: number; tie: boolean }> = [];
    for (let i = 0; i < results.length; i += 1) {
      const r = results[i];
      const prev = i > 0 ? results[i - 1] : null;
      const isExactTie =
        prev !== null &&
        Number(prev.finalScore) === Number(r.finalScore) &&
        prev.correctCount === r.correctCount &&
        prev.incorrectCount === r.incorrectCount &&
        prev.completionTimeSeconds === r.completionTimeSeconds;

      if (i > 0 && !isExactTie) {
        currentRank = i + 1;
      }
      if (isExactTie && ranked[i - 1]) {
        ranked[i - 1].tie = true;
      }
      ranked.push({ id: r.id, rank: currentRank, tie: isExactTie });
    }

    await this.prisma.runInTransaction(async (tx) => {
      for (const item of ranked) {
        await tx.scholarshipExamResult.update({
          where: { id: item.id },
          data: {
            rank: item.rank,
            isTieFlagged: item.tie,
          },
        });
      }

      // Auto-identify Rank 1 and Rank 2 eligible winners
      const prizeMap = new Map(exam.prizes.map((p) => [p.rankNumber, p]));
      const winnerTargets: Array<{
        rankNumber: number;
        fallbackAmount: number;
      }> = [
        { rankNumber: 1, fallbackAmount: Number(exam.firstPrizeAmountInr) },
        { rankNumber: 2, fallbackAmount: Number(exam.secondPrizeAmountInr) },
      ];

      for (const target of winnerTargets) {
        if (target.fallbackAmount <= 0) continue;
        const candidate = results.find((_, idx) => {
          return ranked[idx]?.rank === target.rankNumber && results[idx].passed;
        });
        if (!candidate) continue;

        const prize = prizeMap.get(target.rankNumber);
        const amount = prize ? Number(prize.amountInr) : target.fallbackAmount;

        await tx.scholarshipWinner.upsert({
          where: {
            examId_rankNumber: { examId, rankNumber: target.rankNumber },
          },
          update: {
            resultId: candidate.id,
            prizeId: prize?.id ?? null,
            studentUserId: candidate.studentUserId,
            amountInr: new Prisma.Decimal(amount.toFixed(2)),
          },
          create: {
            examId,
            resultId: candidate.id,
            prizeId: prize?.id ?? null,
            studentUserId: candidate.studentUserId,
            rankNumber: target.rankNumber,
            amountInr: new Prisma.Decimal(amount.toFixed(2)),
            isApproved: false,
          },
        });
      }

      await tx.scholarshipExamAuditLog.create({
        data: {
          examId,
          actorUserId,
          action: 'RANKINGS_GENERATED',
          targetEntity: 'ScholarshipExam',
          targetRecordId: examId,
          metadataJson: {
            totalRanked: ranked.length,
            tiesDetected: ranked.filter((x) => x.tie).length,
          },
        },
      });
    });

    return {
      rankedCount: ranked.length,
      tiesDetected: ranked.filter((x) => x.tie).length,
    };
  }
}
