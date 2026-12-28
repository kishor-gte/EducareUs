import { InjectQueue } from '@nestjs/bullmq';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import type { Queue } from 'bullmq';
import { randomBytes } from 'node:crypto';
import * as XLSX from 'xlsx';
import { AppException, ErrorCode } from '../../../common';
import {
  Prisma,
  type ScholarshipExamStatus,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { MailService } from '../../../infrastructure/mail/mail.service';
import { CryptoService } from '../../../infrastructure/security/crypto.service';
import { MessagesGateway } from '../../../infrastructure/realtime/messages.gateway';
import type {
  AttemptHeartbeatDto,
  CreateScholarshipExamDto,
  CreateScholarshipQuestionDto,
  LogViolationDto,
  ReorderQuestionsDto,
  ReviewIntegrityDto,
  ReviewViolationDto,
  SaveAnswerDto,
  ScholarshipExamQueryDto,
  StartAttemptDto,
  SubmitAttemptDto,
  SubmitExamConsentDto,
  UpdateExamStatusDto,
  UpdateScholarshipExamDto,
} from '../dto/scholarship-exams.dto';
import {
  SCHOLARSHIP_EXAM_QUEUE,
  type ScholarshipExamJobPayload,
  computeQuestionHash,
  deterministicShuffle,
  slugifyText,
} from '../scholarship-exams.constants';
import { ScholarshipEvaluationService } from './scholarship-evaluation.service';

@Injectable()
export class ScholarshipExamService {
  private readonly logger = new Logger(ScholarshipExamService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: CryptoService,
    private readonly evaluationService: ScholarshipEvaluationService,
    private readonly messagesGateway: MessagesGateway,
    private readonly mailService: MailService,
    @InjectQueue(SCHOLARSHIP_EXAM_QUEUE)
    private readonly examQueue: Queue<ScholarshipExamJobPayload>,
  ) {}

  private async logAudit(params: {
    examId?: string;
    actorUserId: string;
    action: string;
    targetEntity: string;
    targetRecordId?: string;
    metadataJson?: Record<string, unknown>;
  }) {
    await this.prisma.scholarshipExamAuditLog.create({
      data: {
        examId: params.examId ?? null,
        actorUserId: params.actorUserId,
        action: params.action,
        targetEntity: params.targetEntity,
        targetRecordId: params.targetRecordId ?? null,
        metadataJson: params.metadataJson as Prisma.InputJsonValue | undefined,
      },
    });
  }

  private validateScheduleAndPrizes(dto: {
    examStartAt: string;
    examEndAt: string;
    durationMinutes: number;
    registrationOpenAt?: string | null;
    registrationCloseAt?: string | null;
    resultPublishAt?: string | null;
    totalMarks?: number;
    passingMarks?: number;
    firstPrizeAmountInr?: number;
    secondPrizeAmountInr?: number;
    minAge?: number | null;
    maxAge?: number | null;
  }) {
    const start = new Date(dto.examStartAt);
    const end = new Date(dto.examEndAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new AppException('Invalid exam start or end date.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    if (end <= start) {
      throw new AppException('Exam end time must be after exam start time.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    const windowMinutes = (end.getTime() - start.getTime()) / 60000;
    if (dto.durationMinutes > windowMinutes) {
      throw new AppException(
        'Exam duration cannot exceed the scheduled exam window.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    if (dto.registrationOpenAt && dto.registrationCloseAt) {
      const regOpen = new Date(dto.registrationOpenAt);
      const regClose = new Date(dto.registrationCloseAt);
      if (regClose <= regOpen) {
        throw new AppException(
          'Registration closing time must be after opening time.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
      if (regClose > end) {
        throw new AppException(
          'Registration cannot close after the exam has ended.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
    }

    if (dto.resultPublishAt && new Date(dto.resultPublishAt) < end) {
      throw new AppException(
        'Result publication date must not be before the exam end time.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    if (
      dto.minAge !== undefined &&
      dto.minAge !== null &&
      dto.maxAge !== undefined &&
      dto.maxAge !== null &&
      dto.minAge > dto.maxAge
    ) {
      throw new AppException('Minimum age cannot exceed maximum age.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    if (
      dto.totalMarks !== undefined &&
      dto.passingMarks !== undefined &&
      dto.totalMarks > 0 &&
      dto.passingMarks > dto.totalMarks
    ) {
      throw new AppException('Passing marks cannot exceed total marks.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const first = Number(dto.firstPrizeAmountInr ?? 0);
    const second = Number(dto.secondPrizeAmountInr ?? 0);
    if (first < 0 || second < 0) {
      throw new AppException('Scholarship prize amounts must be positive.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    if (second > 0 && first < second) {
      throw new AppException(
        'First-place scholarship prize cannot be lower than second-place prize.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
  }

  private async recalculateExamTotals(examId: string) {
    const agg = await this.prisma.scholarshipExamQuestion.aggregate({
      where: { examId },
      _count: { id: true },
      _sum: { marks: true },
    });
    const totalQuestions = agg._count.id;
    const totalMarks = Number(agg._sum.marks ?? 0);
    await this.prisma.scholarshipExam.update({
      where: { id: examId },
      data: {
        totalQuestions,
        totalMarks: new Prisma.Decimal(totalMarks.toFixed(2)),
      },
    });
  }

  private async buildUniqueSlug(title: string): Promise<string> {
    const base = slugifyText(title).slice(0, 180);
    let candidate = base;
    let attempt = 1;
    while (
      await this.prisma.scholarshipExam.findUnique({
        where: { slug: candidate },
        select: { id: true },
      })
    ) {
      attempt += 1;
      candidate = `${base}-${attempt}`;
    }
    return candidate;
  }

  // ---------------------------------------------------------------------------
  // Admin Dashboard & Exam Management
  // ---------------------------------------------------------------------------

  async getAdminDashboardStats() {
    const now = new Date();
    const [
      totalExams,
      upcomingExams,
      liveExams,
      completedExams,
      totalParticipants,
      prizeAgg,
      pendingDistributions,
    ] = await Promise.all([
      this.prisma.scholarshipExam.count({
        where: { status: { not: 'ARCHIVED' } },
      }),
      this.prisma.scholarshipExam.count({
        where: {
          status: {
            in: [
              'PUBLISHED',
              'REGISTRATION_OPEN',
              'REGISTRATION_CLOSED',
              'UPCOMING',
            ],
          },
          examStartAt: { gt: now },
        },
      }),
      this.prisma.scholarshipExam.count({
        where: {
          OR: [
            { status: 'LIVE' },
            {
              status: {
                in: [
                  'PUBLISHED',
                  'REGISTRATION_OPEN',
                  'REGISTRATION_CLOSED',
                  'UPCOMING',
                ],
              },
              examStartAt: { lte: now },
              examEndAt: { gte: now },
            },
          ],
        },
      }),
      this.prisma.scholarshipExam.count({
        where: {
          status: {
            in: ['COMPLETED', 'UNDER_EVALUATION', 'RESULTS_PUBLISHED'],
          },
        },
      }),
      this.prisma.scholarshipExamRegistration.count(),
      this.prisma.scholarshipExam.aggregate({
        where: { status: { notIn: ['CANCELLED', 'ARCHIVED'] } },
        _sum: { totalPrizePoolInr: true },
      }),
      this.prisma.scholarshipWinner.count({
        where: {
          isDisqualified: false,
          OR: [{ claim: null }, { claim: { status: { not: 'PAID' } } }],
        },
      }),
    ]);

    return {
      totalExams,
      upcomingExams,
      liveExams,
      completedExams,
      totalParticipants,
      totalScholarshipAmountInr: Number(prizeAgg._sum.totalPrizePoolInr ?? 0),
      pendingScholarshipDistributions: pendingDistributions,
    };
  }

  async listAdminExams(query: ScholarshipExamQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ScholarshipExamWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.difficultyLevel) where.difficultyLevel = query.difficultyLevel;
    if (query.search?.trim()) {
      const s = query.search.trim();
      where.OR = [
        { title: { contains: s, mode: 'insensitive' } },
        { description: { contains: s, mode: 'insensitive' } },
        { organisingAuthority: { contains: s, mode: 'insensitive' } },
      ];
    }

    const sortField = query.sortBy ?? 'createdAt';
    const order = query.sortOrder ?? 'desc';

    const [items, total] = await Promise.all([
      this.prisma.scholarshipExam.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortField]: order },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subject: { select: { id: true, name: true } },
          topic: { select: { id: true, name: true } },
          _count: {
            select: {
              questions: true,
              registrations: true,
              attempts: true,
              winners: true,
            },
          },
        },
      }),
      this.prisma.scholarshipExam.count({ where }),
    ]);

    return {
      items: items.map((e) => ({
        ...e,
        totalMarks: Number(e.totalMarks),
        passingMarks: Number(e.passingMarks),
        negativeMarksPerWrong: Number(e.negativeMarksPerWrong),
        marksPerCorrect: Number(e.marksPerCorrect),
        firstPrizeAmountInr: Number(e.firstPrizeAmountInr),
        secondPrizeAmountInr: Number(e.secondPrizeAmountInr),
        totalPrizePoolInr: Number(e.totalPrizePoolInr),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getAdminExamById(examId: string) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: {
        category: true,
        subject: true,
        topic: true,
        prizes: { orderBy: { rankNumber: 'asc' } },
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: { options: { orderBy: { sortOrder: 'asc' } } },
        },
        _count: {
          select: {
            registrations: true,
            attempts: true,
            results: true,
            winners: true,
          },
        },
      },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return exam;
  }

  async createExam(dto: CreateScholarshipExamDto, actorUserId: string) {
    this.validateScheduleAndPrizes(dto);

    const cat = await this.prisma.scholarshipExamCategory.findUnique({
      where: { id: dto.categoryId },
    });
    if (!cat) {
      throw new AppException('Selected exam category not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const firstPrize = Number(dto.firstPrizeAmountInr ?? 0);
    const secondPrize = Number(dto.secondPrizeAmountInr ?? 0);
    const totalPool = firstPrize + secondPrize;
    const slug = await this.buildUniqueSlug(dto.title);

    const created = await this.prisma.runInTransaction(async (tx) => {
      const exam = await tx.scholarshipExam.create({
        data: {
          title: dto.title.trim(),
          slug,
          description: dto.description.trim(),
          categoryId: dto.categoryId,
          subjectId: dto.subjectId || null,
          topicId: dto.topicId || null,
          difficultyLevel: dto.difficultyLevel ?? 'MEDIUM',
          instructions: dto.instructions.trim(),
          bannerImageUrl: dto.bannerImageUrl?.trim() || null,
          language: dto.language?.trim() || 'English',
          organisingAuthority: dto.organisingAuthority?.trim() || 'EducarrUs',
          termsAndConditions: dto.termsAndConditions?.trim() || null,
          openToAllStudents: dto.openToAllStudents ?? true,
          eligibleEducationLevels: dto.eligibleEducationLevels ?? [],
          eligibleStreams: dto.eligibleStreams ?? [],
          eligibleStates: dto.eligibleStates ?? [],
          minAge: dto.minAge ?? null,
          maxAge: dto.maxAge ?? null,
          requireVerifiedEmail: dto.requireVerifiedEmail ?? false,
          requireVerifiedMobile: dto.requireVerifiedMobile ?? false,
          requireCompleteProfile: dto.requireCompleteProfile ?? false,
          maxParticipants: dto.maxParticipants ?? null,
          registrationOpenAt: dto.registrationOpenAt
            ? new Date(dto.registrationOpenAt)
            : null,
          registrationCloseAt: dto.registrationCloseAt
            ? new Date(dto.registrationCloseAt)
            : null,
          examStartAt: new Date(dto.examStartAt),
          examEndAt: new Date(dto.examEndAt),
          durationMinutes: dto.durationMinutes,
          totalMarks: new Prisma.Decimal((dto.totalMarks ?? 0).toFixed(2)),
          passingMarks: new Prisma.Decimal((dto.passingMarks ?? 0).toFixed(2)),
          maxAttemptsPerUser: dto.maxAttemptsPerUser ?? 1,
          negativeMarkingEnabled: dto.negativeMarkingEnabled ?? false,
          negativeMarksPerWrong: new Prisma.Decimal(
            (dto.negativeMarksPerWrong ?? 0).toFixed(2),
          ),
          marksPerCorrect: new Prisma.Decimal(
            (dto.marksPerCorrect ?? 1).toFixed(2),
          ),
          allowPrevNavigation: dto.allowPrevNavigation ?? true,
          randomiseQuestions: dto.randomiseQuestions ?? true,
          randomiseOptions: dto.randomiseOptions ?? true,
          autoSubmitOnTimeout: dto.autoSubmitOnTimeout ?? true,
          allowLateEntry: dto.allowLateEntry ?? false,
          lateEntryGraceMinutes: dto.lateEntryGraceMinutes ?? 0,
          resultPublishAt: dto.resultPublishAt
            ? new Date(dto.resultPublishAt)
            : null,
          firstPrizeAmountInr: new Prisma.Decimal(firstPrize.toFixed(2)),
          secondPrizeAmountInr: new Prisma.Decimal(secondPrize.toFixed(2)),
          totalPrizePoolInr: new Prisma.Decimal(totalPool.toFixed(2)),
          scholarshipDescription: dto.scholarshipDescription?.trim() || null,
          scholarshipEligibility: dto.scholarshipEligibility?.trim() || null,
          winnerVerificationReqs: dto.winnerVerificationReqs?.trim() || null,
          distributionDeadlineAt: dto.distributionDeadlineAt
            ? new Date(dto.distributionDeadlineAt)
            : null,
          tieBreakingRules: dto.tieBreakingRules?.trim() || null,
          prizePoolFundedConfirmed: Boolean(dto.prizePoolFundedConfirmed),
          prizePoolConfirmedById: dto.prizePoolFundedConfirmed
            ? actorUserId
            : null,
          prizePoolConfirmedAt: dto.prizePoolFundedConfirmed
            ? new Date()
            : null,
          requireFullscreen: dto.requireFullscreen ?? true,
          detectTabSwitch: dto.detectTabSwitch ?? true,
          detectWindowBlur: dto.detectWindowBlur ?? true,
          blockCopyPaste: dto.blockCopyPaste ?? true,
          blockRightClick: dto.blockRightClick ?? true,
          maxViolationsBeforeAutoEnd: dto.maxViolationsBeforeAutoEnd ?? 5,
          preventMultipleDevices: dto.preventMultipleDevices ?? true,
          warningLimit: dto.warningLimit ?? 3,
          leaderboardVisibility: dto.leaderboardVisibility ?? 'WINNERS_ONLY',
          showSolutionsOnResult: dto.showSolutionsOnResult ?? false,
          scheduledPublishAt: dto.scheduledPublishAt
            ? new Date(dto.scheduledPublishAt)
            : null,
          createdByUserId: actorUserId,
        },
      });

      if (firstPrize > 0) {
        await tx.scholarshipExamPrize.create({
          data: {
            examId: exam.id,
            rankNumber: 1,
            title: 'First Place Scholarship',
            amountInr: new Prisma.Decimal(firstPrize.toFixed(2)),
            description: dto.scholarshipDescription?.trim() || null,
          },
        });
      }
      if (secondPrize > 0) {
        await tx.scholarshipExamPrize.create({
          data: {
            examId: exam.id,
            rankNumber: 2,
            title: 'Second Place Scholarship',
            amountInr: new Prisma.Decimal(secondPrize.toFixed(2)),
            description: dto.scholarshipDescription?.trim() || null,
          },
        });
      }

      await tx.scholarshipExamAuditLog.create({
        data: {
          examId: exam.id,
          actorUserId,
          action: 'EXAM_CREATED',
          targetEntity: 'ScholarshipExam',
          targetRecordId: exam.id,
          metadataJson: { title: exam.title, totalPool },
        },
      });

      return exam;
    });

    return created;
  }

  async updateExam(
    examId: string,
    dto: UpdateScholarshipExamDto,
    actorUserId: string,
  ) {
    const existing = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: { _count: { select: { attempts: true } } },
    });
    if (!existing) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    this.validateScheduleAndPrizes(dto);

    // Prevent destructive editing of prizes/marks after attempts start
    const hasAttempts =
      existing._count.attempts > 0 || Boolean(existing.configLockedAt);
    const firstPrize = hasAttempts
      ? Number(existing.firstPrizeAmountInr)
      : Number(dto.firstPrizeAmountInr ?? existing.firstPrizeAmountInr);
    const secondPrize = hasAttempts
      ? Number(existing.secondPrizeAmountInr)
      : Number(dto.secondPrizeAmountInr ?? existing.secondPrizeAmountInr);
    const totalPool = firstPrize + secondPrize;

    const updated = await this.prisma.runInTransaction(async (tx) => {
      const exam = await tx.scholarshipExam.update({
        where: { id: examId },
        data: {
          title: dto.title.trim(),
          description: dto.description.trim(),
          categoryId: dto.categoryId,
          subjectId: dto.subjectId || null,
          topicId: dto.topicId || null,
          difficultyLevel: dto.difficultyLevel ?? existing.difficultyLevel,
          instructions: dto.instructions.trim(),
          bannerImageUrl: dto.bannerImageUrl?.trim() || null,
          language: dto.language?.trim() || existing.language,
          organisingAuthority:
            dto.organisingAuthority?.trim() || existing.organisingAuthority,
          termsAndConditions: dto.termsAndConditions?.trim() || null,
          openToAllStudents:
            dto.openToAllStudents ?? existing.openToAllStudents,
          eligibleEducationLevels:
            dto.eligibleEducationLevels ?? existing.eligibleEducationLevels,
          eligibleStreams: dto.eligibleStreams ?? existing.eligibleStreams,
          eligibleStates: dto.eligibleStates ?? existing.eligibleStates,
          minAge: dto.minAge ?? null,
          maxAge: dto.maxAge ?? null,
          requireVerifiedEmail:
            dto.requireVerifiedEmail ?? existing.requireVerifiedEmail,
          requireVerifiedMobile:
            dto.requireVerifiedMobile ?? existing.requireVerifiedMobile,
          requireCompleteProfile:
            dto.requireCompleteProfile ?? existing.requireCompleteProfile,
          maxParticipants: dto.maxParticipants ?? null,
          registrationOpenAt: dto.registrationOpenAt
            ? new Date(dto.registrationOpenAt)
            : null,
          registrationCloseAt: dto.registrationCloseAt
            ? new Date(dto.registrationCloseAt)
            : null,
          examStartAt: hasAttempts
            ? existing.examStartAt
            : new Date(dto.examStartAt),
          examEndAt: hasAttempts ? existing.examEndAt : new Date(dto.examEndAt),
          durationMinutes: hasAttempts
            ? existing.durationMinutes
            : dto.durationMinutes,
          passingMarks: hasAttempts
            ? existing.passingMarks
            : new Prisma.Decimal(
                (dto.passingMarks ?? existing.passingMarks).toString(),
              ),
          maxAttemptsPerUser: hasAttempts
            ? existing.maxAttemptsPerUser
            : (dto.maxAttemptsPerUser ?? existing.maxAttemptsPerUser),
          negativeMarkingEnabled: hasAttempts
            ? existing.negativeMarkingEnabled
            : (dto.negativeMarkingEnabled ?? existing.negativeMarkingEnabled),
          negativeMarksPerWrong: hasAttempts
            ? existing.negativeMarksPerWrong
            : new Prisma.Decimal(
                (
                  dto.negativeMarksPerWrong ??
                  Number(existing.negativeMarksPerWrong)
                ).toFixed(2),
              ),
          marksPerCorrect: hasAttempts
            ? existing.marksPerCorrect
            : new Prisma.Decimal(
                (
                  dto.marksPerCorrect ?? Number(existing.marksPerCorrect)
                ).toFixed(2),
              ),
          allowPrevNavigation:
            dto.allowPrevNavigation ?? existing.allowPrevNavigation,
          randomiseQuestions:
            dto.randomiseQuestions ?? existing.randomiseQuestions,
          randomiseOptions: dto.randomiseOptions ?? existing.randomiseOptions,
          autoSubmitOnTimeout:
            dto.autoSubmitOnTimeout ?? existing.autoSubmitOnTimeout,
          allowLateEntry: dto.allowLateEntry ?? existing.allowLateEntry,
          lateEntryGraceMinutes:
            dto.lateEntryGraceMinutes ?? existing.lateEntryGraceMinutes,
          resultPublishAt: dto.resultPublishAt
            ? new Date(dto.resultPublishAt)
            : null,
          firstPrizeAmountInr: new Prisma.Decimal(firstPrize.toFixed(2)),
          secondPrizeAmountInr: new Prisma.Decimal(secondPrize.toFixed(2)),
          totalPrizePoolInr: new Prisma.Decimal(totalPool.toFixed(2)),
          scholarshipDescription: dto.scholarshipDescription?.trim() || null,
          scholarshipEligibility: dto.scholarshipEligibility?.trim() || null,
          winnerVerificationReqs: dto.winnerVerificationReqs?.trim() || null,
          distributionDeadlineAt: dto.distributionDeadlineAt
            ? new Date(dto.distributionDeadlineAt)
            : null,
          tieBreakingRules: dto.tieBreakingRules?.trim() || null,
          prizePoolFundedConfirmed:
            dto.prizePoolFundedConfirmed ?? existing.prizePoolFundedConfirmed,
          prizePoolConfirmedById:
            dto.prizePoolFundedConfirmed && !existing.prizePoolFundedConfirmed
              ? actorUserId
              : existing.prizePoolConfirmedById,
          prizePoolConfirmedAt:
            dto.prizePoolFundedConfirmed && !existing.prizePoolFundedConfirmed
              ? new Date()
              : existing.prizePoolConfirmedAt,
          requireFullscreen:
            dto.requireFullscreen ?? existing.requireFullscreen,
          detectTabSwitch: dto.detectTabSwitch ?? existing.detectTabSwitch,
          detectWindowBlur: dto.detectWindowBlur ?? existing.detectWindowBlur,
          blockCopyPaste: dto.blockCopyPaste ?? existing.blockCopyPaste,
          blockRightClick: dto.blockRightClick ?? existing.blockRightClick,
          maxViolationsBeforeAutoEnd:
            dto.maxViolationsBeforeAutoEnd ??
            existing.maxViolationsBeforeAutoEnd,
          preventMultipleDevices:
            dto.preventMultipleDevices ?? existing.preventMultipleDevices,
          warningLimit: dto.warningLimit ?? existing.warningLimit,
          leaderboardVisibility:
            dto.leaderboardVisibility ?? existing.leaderboardVisibility,
          showSolutionsOnResult:
            dto.showSolutionsOnResult ?? existing.showSolutionsOnResult,
        },
      });

      if (!hasAttempts) {
        if (firstPrize > 0) {
          await tx.scholarshipExamPrize.upsert({
            where: { examId_rankNumber: { examId, rankNumber: 1 } },
            update: { amountInr: new Prisma.Decimal(firstPrize.toFixed(2)) },
            create: {
              examId,
              rankNumber: 1,
              title: 'First Place Scholarship',
              amountInr: new Prisma.Decimal(firstPrize.toFixed(2)),
            },
          });
        }
        if (secondPrize > 0) {
          await tx.scholarshipExamPrize.upsert({
            where: { examId_rankNumber: { examId, rankNumber: 2 } },
            update: { amountInr: new Prisma.Decimal(secondPrize.toFixed(2)) },
            create: {
              examId,
              rankNumber: 2,
              title: 'Second Place Scholarship',
              amountInr: new Prisma.Decimal(secondPrize.toFixed(2)),
            },
          });
        }
      }

      await tx.scholarshipExamAuditLog.create({
        data: {
          examId,
          actorUserId,
          action: 'EXAM_UPDATED',
          targetEntity: 'ScholarshipExam',
          targetRecordId: examId,
        },
      });

      return exam;
    });

    return updated;
  }

  async updateExamStatus(
    examId: string,
    dto: UpdateExamStatusDto,
    actorUserId: string,
  ) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          select: { id: true, isAiGenerated: true, aiApproved: true },
        },
      },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const publishStatuses: ScholarshipExamStatus[] = [
      'PUBLISHED',
      'REGISTRATION_OPEN',
      'UPCOMING',
      'LIVE',
    ];
    if (publishStatuses.includes(dto.status)) {
      if (exam.questions.length === 0) {
        throw new AppException(
          'Add at least one question before publishing this examination.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
      const unapprovedAi = exam.questions.filter(
        (q) => q.isAiGenerated && !q.aiApproved,
      );
      if (unapprovedAi.length > 0) {
        throw new AppException(
          `${unapprovedAi.length} AI-generated question(s) still require administrator approval before publishing.`,
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
      const funded =
        dto.prizePoolFundedConfirmed ?? exam.prizePoolFundedConfirmed;
      if (Number(exam.totalPrizePoolInr) > 0 && !funded) {
        throw new AppException(
          'Administrator must confirm that the scholarship prize pool is funded/approved before publishing a prize-bearing exam.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
    }

    const updated = await this.prisma.scholarshipExam.update({
      where: { id: examId },
      data: {
        status: dto.status,
        publishedAt:
          publishStatuses.includes(dto.status) && !exam.publishedAt
            ? new Date()
            : exam.publishedAt,
        prizePoolFundedConfirmed:
          dto.prizePoolFundedConfirmed ?? exam.prizePoolFundedConfirmed,
        prizePoolConfirmedById:
          dto.prizePoolFundedConfirmed && !exam.prizePoolFundedConfirmed
            ? actorUserId
            : exam.prizePoolConfirmedById,
        prizePoolConfirmedAt:
          dto.prizePoolFundedConfirmed && !exam.prizePoolFundedConfirmed
            ? new Date()
            : exam.prizePoolConfirmedAt,
        resultsPublishedAt:
          dto.status === 'RESULTS_PUBLISHED'
            ? new Date()
            : exam.resultsPublishedAt,
      },
    });

    await this.logAudit({
      examId,
      actorUserId,
      action: `EXAM_STATUS_${dto.status}`,
      targetEntity: 'ScholarshipExam',
      targetRecordId: examId,
      metadataJson: { previousStatus: exam.status, nextStatus: dto.status },
    });

    if (dto.status === 'PUBLISHED' || dto.status === 'REGISTRATION_OPEN') {
      this.messagesGateway.server?.emit('scholarship:exam-published', {
        examId: updated.id,
        title: updated.title,
        slug: updated.slug,
        totalPrizePoolInr: Number(updated.totalPrizePoolInr),
      });
    }

    return updated;
  }

  async deleteExam(examId: string, actorUserId: string) {
    const existing = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: {
        winners: {
          include: { claim: { include: { payouts: true } } },
        },
      },
    });
    if (!existing) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const hasPaidPayout = existing.winners.some((w) =>
      w.claim?.payouts.some((p) => p.status === 'PAID'),
    );
    if (hasPaidPayout) {
      throw new AppException(
        'Cannot delete an exam that already has verified PAID scholarship payouts. Archive it instead.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    await this.prisma.runInTransaction(async (tx) => {
      await tx.scholarshipPayout.deleteMany({
        where: { claim: { winner: { examId } } },
      });
      await tx.scholarshipClaim.deleteMany({
        where: { winner: { examId } },
      });
      await tx.scholarshipWinner.deleteMany({ where: { examId } });
      await tx.scholarshipExamResult.deleteMany({ where: { examId } });
      await tx.scholarshipExamAnswer.deleteMany({
        where: { attempt: { examId } },
      });
      await tx.scholarshipExamViolation.deleteMany({
        where: { attempt: { examId } },
      });
      await tx.scholarshipExamAttempt.deleteMany({ where: { examId } });
      await tx.scholarshipExamConsent.deleteMany({ where: { examId } });
      await tx.scholarshipExam.delete({ where: { id: examId } });
      await tx.scholarshipExamAuditLog.create({
        data: {
          examId: null,
          actorUserId,
          action: 'EXAM_DELETED',
          targetEntity: 'ScholarshipExam',
          targetRecordId: examId,
          metadataJson: { title: existing.title },
        },
      });
    });

    return { deleted: true, id: examId };
  }

  async duplicateExam(examId: string, actorUserId: string) {
    const source = await this.getAdminExamById(examId);
    const slug = await this.buildUniqueSlug(`${source.title} Copy`);

    return this.prisma.runInTransaction(async (tx) => {
      const copy = await tx.scholarshipExam.create({
        data: {
          title: `${source.title} (Copy)`,
          slug,
          description: source.description,
          categoryId: source.categoryId,
          subjectId: source.subjectId,
          topicId: source.topicId,
          difficultyLevel: source.difficultyLevel,
          instructions: source.instructions,
          bannerImageUrl: source.bannerImageUrl,
          language: source.language,
          organisingAuthority: source.organisingAuthority,
          termsAndConditions: source.termsAndConditions,
          status: 'DRAFT',
          openToAllStudents: source.openToAllStudents,
          eligibleEducationLevels: source.eligibleEducationLevels,
          eligibleStreams: source.eligibleStreams,
          eligibleStates: source.eligibleStates,
          minAge: source.minAge,
          maxAge: source.maxAge,
          requireVerifiedEmail: source.requireVerifiedEmail,
          requireVerifiedMobile: source.requireVerifiedMobile,
          requireCompleteProfile: source.requireCompleteProfile,
          maxParticipants: source.maxParticipants,
          examStartAt: source.examStartAt,
          examEndAt: source.examEndAt,
          durationMinutes: source.durationMinutes,
          totalQuestions: source.totalQuestions,
          totalMarks: source.totalMarks,
          passingMarks: source.passingMarks,
          maxAttemptsPerUser: source.maxAttemptsPerUser,
          negativeMarkingEnabled: source.negativeMarkingEnabled,
          negativeMarksPerWrong: source.negativeMarksPerWrong,
          marksPerCorrect: source.marksPerCorrect,
          allowPrevNavigation: source.allowPrevNavigation,
          randomiseQuestions: source.randomiseQuestions,
          randomiseOptions: source.randomiseOptions,
          autoSubmitOnTimeout: source.autoSubmitOnTimeout,
          allowLateEntry: source.allowLateEntry,
          lateEntryGraceMinutes: source.lateEntryGraceMinutes,
          firstPrizeAmountInr: source.firstPrizeAmountInr,
          secondPrizeAmountInr: source.secondPrizeAmountInr,
          totalPrizePoolInr: source.totalPrizePoolInr,
          scholarshipDescription: source.scholarshipDescription,
          scholarshipEligibility: source.scholarshipEligibility,
          winnerVerificationReqs: source.winnerVerificationReqs,
          tieBreakingRules: source.tieBreakingRules,
          prizePoolFundedConfirmed: false,
          requireFullscreen: source.requireFullscreen,
          detectTabSwitch: source.detectTabSwitch,
          detectWindowBlur: source.detectWindowBlur,
          blockCopyPaste: source.blockCopyPaste,
          blockRightClick: source.blockRightClick,
          maxViolationsBeforeAutoEnd: source.maxViolationsBeforeAutoEnd,
          preventMultipleDevices: source.preventMultipleDevices,
          warningLimit: source.warningLimit,
          leaderboardVisibility: source.leaderboardVisibility,
          showSolutionsOnResult: source.showSolutionsOnResult,
          createdByUserId: actorUserId,
        },
      });

      for (const q of source.questions) {
        await tx.scholarshipExamQuestion.create({
          data: {
            examId: copy.id,
            categoryName: q.categoryName,
            subjectName: q.subjectName,
            topicName: q.topicName,
            questionType: q.questionType,
            questionText: q.questionText,
            passageText: q.passageText,
            imageUrl: q.imageUrl,
            codeSnippet: q.codeSnippet,
            correctAnswerJson: q.correctAnswerJson as
              Prisma.InputJsonValue | undefined,
            explanation: q.explanation,
            marks: q.marks,
            negativeMarks: q.negativeMarks,
            difficultyLevel: q.difficultyLevel,
            isBankQuestion: q.isBankQuestion,
            isAiGenerated: q.isAiGenerated,
            aiApproved: q.aiApproved,
            contentHash: q.contentHash,
            sortOrder: q.sortOrder,
            createdByUserId: actorUserId,
            options: {
              create: q.options.map((o) => ({
                label: o.label,
                optionText: o.optionText,
                imageUrl: o.imageUrl,
                isCorrect: o.isCorrect,
                sortOrder: o.sortOrder,
              })),
            },
          },
        });
      }

      await tx.scholarshipExamAuditLog.create({
        data: {
          examId: copy.id,
          actorUserId,
          action: 'EXAM_DUPLICATED',
          targetEntity: 'ScholarshipExam',
          targetRecordId: copy.id,
          metadataJson: { sourceExamId: examId },
        },
      });

      return copy;
    });
  }

  // ---------------------------------------------------------------------------
  // Question Management
  // ---------------------------------------------------------------------------

  async addQuestion(
    examId: string,
    dto: CreateScholarshipQuestionDto,
    actorUserId: string,
  ) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: { _count: { select: { attempts: true } } },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (exam._count.attempts > 0) {
      throw new AppException(
        'Cannot modify questions after participants have started attempting the exam.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    const hash = computeQuestionHash(dto.questionText, dto.questionType);
    const duplicate = await this.prisma.scholarshipExamQuestion.findFirst({
      where: { examId, contentHash: hash },
      select: { id: true },
    });
    if (duplicate) {
      throw new AppException(
        'A duplicate question with the same text and type already exists in this exam.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    const maxSort = await this.prisma.scholarshipExamQuestion.aggregate({
      where: { examId },
      _max: { sortOrder: true },
    });
    const sortOrder = dto.sortOrder ?? (maxSort._max.sortOrder ?? -1) + 1;

    const created = await this.prisma.scholarshipExamQuestion.create({
      data: {
        examId,
        categoryName: dto.categoryName ?? null,
        subjectName: dto.subjectName ?? null,
        topicName: dto.topicName ?? null,
        questionType: dto.questionType,
        questionText: dto.questionText.trim(),
        passageText: dto.passageText?.trim() || null,
        imageUrl: dto.imageUrl?.trim() || null,
        codeSnippet: dto.codeSnippet || null,
        correctAnswerJson: dto.correctAnswerJson as
          Prisma.InputJsonValue | undefined,
        explanation: dto.explanation?.trim() || null,
        marks: new Prisma.Decimal(
          (dto.marks ?? Number(exam.marksPerCorrect)).toFixed(2),
        ),
        negativeMarks: new Prisma.Decimal(
          (dto.negativeMarks ?? Number(exam.negativeMarksPerWrong)).toFixed(2),
        ),
        difficultyLevel: dto.difficultyLevel ?? exam.difficultyLevel,
        isBankQuestion: Boolean(dto.isBankQuestion),
        contentHash: hash,
        sortOrder,
        createdByUserId: actorUserId,
        options: {
          create: (dto.options ?? []).map((opt, idx) => ({
            label: opt.label || String.fromCharCode(65 + idx),
            optionText: opt.optionText,
            imageUrl: opt.imageUrl?.trim() || null,
            isCorrect: opt.isCorrect,
            sortOrder: opt.sortOrder ?? idx,
          })),
        },
      },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });

    await this.recalculateExamTotals(examId);
    return created;
  }

  async deleteQuestion(examId: string, questionId: string) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      include: { _count: { select: { attempts: true } } },
    });
    if (!exam) {
      throw new AppException('Exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (exam._count.attempts > 0) {
      throw new AppException(
        'Cannot delete questions after attempts have started.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }
    await this.prisma.scholarshipExamQuestion.deleteMany({
      where: { id: questionId, examId },
    });
    await this.recalculateExamTotals(examId);
    return { deleted: true };
  }

  async approveAiQuestion(
    examId: string,
    questionId: string,
    actorUserId: string,
  ) {
    const updated = await this.prisma.scholarshipExamQuestion.update({
      where: { id: questionId },
      data: { aiApproved: true },
    });
    await this.logAudit({
      examId,
      actorUserId,
      action: 'AI_QUESTION_APPROVED',
      targetEntity: 'ScholarshipExamQuestion',
      targetRecordId: questionId,
    });
    return updated;
  }

  async reorderQuestions(examId: string, dto: ReorderQuestionsDto) {
    await this.prisma.runInTransaction(async (tx) => {
      for (let i = 0; i < dto.questionIds.length; i += 1) {
        await tx.scholarshipExamQuestion.updateMany({
          where: { id: dto.questionIds[i], examId },
          data: { sortOrder: i },
        });
      }
    });
    return { ok: true };
  }

  async listQuestionBank(search?: string) {
    return this.prisma.scholarshipExamQuestion.findMany({
      where: {
        isBankQuestion: true,
        ...(search?.trim()
          ? { questionText: { contains: search.trim(), mode: 'insensitive' } }
          : {}),
      },
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: { options: { orderBy: { sortOrder: 'asc' } } },
    });
  }

  // ---------------------------------------------------------------------------
  // Public Discovery (NEVER exposes correct answers)
  // ---------------------------------------------------------------------------

  async listPublicExams(query: ScholarshipExamQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const where: Prisma.ScholarshipExamWhereInput = {
      status: {
        in: [
          'PUBLISHED',
          'REGISTRATION_OPEN',
          'REGISTRATION_CLOSED',
          'UPCOMING',
          'LIVE',
          'COMPLETED',
          'RESULTS_PUBLISHED',
        ],
      },
    };
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.difficultyLevel) where.difficultyLevel = query.difficultyLevel;
    if (query.search?.trim()) {
      const s = query.search.trim();
      where.OR = [
        { title: { contains: s, mode: 'insensitive' } },
        { description: { contains: s, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.scholarshipExam.findMany({
        where,
        skip,
        take: limit,
        orderBy: { examStartAt: 'asc' },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          difficultyLevel: true,
          bannerImageUrl: true,
          language: true,
          organisingAuthority: true,
          status: true,
          examStartAt: true,
          examEndAt: true,
          registrationOpenAt: true,
          registrationCloseAt: true,
          durationMinutes: true,
          totalQuestions: true,
          totalMarks: true,
          passingMarks: true,
          firstPrizeAmountInr: true,
          secondPrizeAmountInr: true,
          totalPrizePoolInr: true,
          category: { select: { id: true, name: true, slug: true } },
          subject: { select: { id: true, name: true } },
          questions: { select: { marks: true } },
          _count: { select: { registrations: true } },
        },
      }),
      this.prisma.scholarshipExam.count({ where }),
    ]);

    return {
      items: items.map(({ questions, ...e }) => ({
        ...e,
        totalQuestions: questions.length,
        totalMarks: questions.reduce((sum, q) => sum + Number(q.marks), 0),
        passingMarks: Number(e.passingMarks),
        firstPrizeAmountInr: Number(e.firstPrizeAmountInr),
        secondPrizeAmountInr: Number(e.secondPrizeAmountInr),
        totalPrizePoolInr: Number(e.totalPrizePoolInr),
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getPublicExamBySlugOrId(identifier: string) {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        identifier,
      );
    const exam = await this.prisma.scholarshipExam.findFirst({
      where: {
        ...(isUuid ? { id: identifier } : { slug: identifier }),
        status: { notIn: ['DRAFT', 'ARCHIVED'] },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        difficultyLevel: true,
        instructions: true,
        bannerImageUrl: true,
        language: true,
        organisingAuthority: true,
        termsAndConditions: true,
        status: true,
        openToAllStudents: true,
        eligibleEducationLevels: true,
        eligibleStreams: true,
        eligibleStates: true,
        minAge: true,
        maxAge: true,
        requireVerifiedEmail: true,
        requireVerifiedMobile: true,
        requireCompleteProfile: true,
        maxParticipants: true,
        registrationOpenAt: true,
        registrationCloseAt: true,
        examStartAt: true,
        examEndAt: true,
        durationMinutes: true,
        totalQuestions: true,
        totalMarks: true,
        passingMarks: true,
        maxAttemptsPerUser: true,
        negativeMarkingEnabled: true,
        negativeMarksPerWrong: true,
        marksPerCorrect: true,
        allowPrevNavigation: true,
        allowLateEntry: true,
        lateEntryGraceMinutes: true,
        resultPublishAt: true,
        resultsPublishedAt: true,
        firstPrizeAmountInr: true,
        secondPrizeAmountInr: true,
        totalPrizePoolInr: true,
        scholarshipDescription: true,
        scholarshipEligibility: true,
        winnerVerificationReqs: true,
        distributionDeadlineAt: true,
        tieBreakingRules: true,
        requireFullscreen: true,
        detectTabSwitch: true,
        detectWindowBlur: true,
        blockCopyPaste: true,
        blockRightClick: true,
        warningLimit: true,
        leaderboardVisibility: true,
        category: { select: { id: true, name: true, slug: true } },
        subject: { select: { id: true, name: true } },
        topic: { select: { id: true, name: true } },
        prizes: { orderBy: { rankNumber: 'asc' } },
        questions: { select: { marks: true } },
        _count: { select: { registrations: true } },
      },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    const { questions, ...rest } = exam;
    return {
      ...rest,
      totalQuestions: questions.length,
      totalMarks: questions.reduce((sum, q) => sum + Number(q.marks), 0),
      passingMarks: Number(exam.passingMarks),
      negativeMarksPerWrong: Number(exam.negativeMarksPerWrong),
      marksPerCorrect: Number(exam.marksPerCorrect),
      firstPrizeAmountInr: Number(exam.firstPrizeAmountInr),
      secondPrizeAmountInr: Number(exam.secondPrizeAmountInr),
      totalPrizePoolInr: Number(exam.totalPrizePoolInr),
      prizes: exam.prizes.map((p) => ({
        ...p,
        amountInr: Number(p.amountInr),
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // Student Eligibility, Registration & Attempt Lifecycle
  // ---------------------------------------------------------------------------

  async checkEligibility(examId: string, studentUserId: string) {
    const [exam, user, regCount, existingReg, existingAttempt] =
      await Promise.all([
        this.prisma.scholarshipExam.findUnique({ where: { id: examId } }),
        this.prisma.user.findUnique({
          where: { id: studentUserId },
          include: { studentProfile: true, userProfile: true },
        }),
        this.prisma.scholarshipExamRegistration.count({ where: { examId } }),
        this.prisma.scholarshipExamRegistration.findUnique({
          where: { examId_studentUserId: { examId, studentUserId } },
        }),
        this.prisma.scholarshipExamAttempt.findUnique({
          where: { examId_studentUserId: { examId, studentUserId } },
          select: {
            id: true,
            status: true,
            warningCount: true,
            maxWarnings: true,
            submittedAt: true,
            terminationReason: true,
          },
        }),
      ]);

    if (!exam || !user) {
      throw new AppException('Exam or student account not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const reasons: string[] = [];
    if (exam.requireVerifiedEmail && !user.emailVerifiedAt) {
      reasons.push('Verified email address is required.');
    }
    if (exam.requireVerifiedMobile && !user.mobileVerifiedAt) {
      reasons.push('Verified mobile number is required.');
    }
    if (
      exam.requireCompleteProfile &&
      (user.studentProfile?.completionPercentage ?? 0) < 80
    ) {
      reasons.push('Please complete at least 80% of your student profile.');
    }
    if (
      exam.maxParticipants &&
      regCount >= exam.maxParticipants &&
      !existingReg
    ) {
      reasons.push('Maximum participant limit has been reached.');
    }
    const now = new Date();
    if (exam.registrationOpenAt && now < exam.registrationOpenAt) {
      reasons.push('Registration has not opened yet.');
    }
    if (
      exam.registrationCloseAt &&
      now > exam.registrationCloseAt &&
      !existingReg
    ) {
      reasons.push('Registration window has closed.');
    }

    return {
      eligible: reasons.length === 0,
      reasons,
      alreadyRegistered: Boolean(existingReg),
      registrationId: existingReg?.id ?? null,
      hasAttempted: Boolean(existingAttempt),
      attemptStatus: existingAttempt?.status ?? null,
      warningCount: existingAttempt?.warningCount ?? 0,
      maxWarnings: existingAttempt?.maxWarnings ?? 3,
      terminationReason: existingAttempt?.terminationReason ?? null,
    };
  }

  async registerStudent(examId: string, studentUserId: string) {
    const elig = await this.checkEligibility(examId, studentUserId);
    if (elig.alreadyRegistered) {
      throw new AppException('You are already registered for this exam.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }
    if (!elig.eligible) {
      throw new AppException(elig.reasons.join(' '), {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const registration = await this.prisma.scholarshipExamRegistration.create({
      data: {
        examId,
        studentUserId,
        eligibilitySnapshot: {
          checkedAt: new Date().toISOString(),
          eligible: true,
        },
        status: 'REGISTERED',
      },
    });

    this.messagesGateway.server
      ?.to(`user:${studentUserId}`)
      .emit('scholarship:notification', {
        type: 'REGISTERED',
        examId,
        message: 'Successfully registered for the scholarship examination.',
      });

    void this.sendRegistrationConfirmationEmail(
      registration.id,
      examId,
      studentUserId,
    );

    return registration;
  }

  private async sendRegistrationConfirmationEmail(
    registrationId: string,
    examId: string,
    studentUserId: string,
  ): Promise<void> {
    try {
      const [user, exam] = await Promise.all([
        this.prisma.user.findUnique({
          where: { id: studentUserId },
          select: {
            email: true,
            userProfile: { select: { fullName: true } },
          },
        }),
        this.prisma.scholarshipExam.findUnique({
          where: { id: examId },
          select: {
            title: true,
            examStartAt: true,
            examEndAt: true,
            durationMinutes: true,
            organisingAuthority: true,
          },
        }),
      ]);

      if (!user?.email || !exam) return;

      const formatIst = (d: Date) =>
        `${d.toLocaleString('en-IN', {
          timeZone: 'Asia/Kolkata',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })} IST`;

      const escapeHtml = (value: string) =>
        value
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');

      const studentName = user.userProfile?.fullName?.trim() || 'Student';
      const startIst = formatIst(exam.examStartAt);
      const endIst = formatIst(exam.examEndAt);
      const now = Date.now();
      const isLiveNow =
        now >= exam.examStartAt.getTime() && now <= exam.examEndAt.getTime();
      const frontendBase = (
        process.env.FRONTEND_URL || 'http://localhost:3000'
      ).replace(/\/$/, '');
      const examUrl = `${frontendBase}/student/scholarship-exams`;

      const liveNoteText = isLiveNow
        ? 'Your exam is currently live. You can start your attempt right away!'
        : 'Please make sure to join on time before the exam window closes.';

      const textBody = [
        `Hi ${studentName},`,
        '',
        `You have successfully registered for the exam: ${exam.title}.`,
        '',
        'Exam Schedule Details:',
        `- Start Time: ${startIst}`,
        `- End Time: ${endIst}`,
        `- Duration: ${exam.durationMinutes} minutes`,
        `- Organised By: ${exam.organisingAuthority}`,
        '',
        liveNoteText,
        '',
        `View your exam here: ${examUrl}`,
        '',
        'Best regards,',
        'EducarrUs Admin Team',
      ].join('\n');

      const htmlBody = `
        <div style="font-family: Arial, sans-serif; color: #102438; line-height: 1.6; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #102445; margin-bottom: 12px;">Exam Registration Confirmed</h2>
          <p>Hi ${escapeHtml(studentName)},</p>
          <p>You have successfully registered for <strong>${escapeHtml(exam.title)}</strong>.</p>
          <div style="background: #F8FAFF; border: 1px solid #D3DEF0; border-radius: 10px; padding: 14px 16px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Exam Start Time:</strong> ${escapeHtml(startIst)}</p>
            <p style="margin: 4px 0;"><strong>Exam End Time:</strong> ${escapeHtml(endIst)}</p>
            <p style="margin: 4px 0;"><strong>Duration:</strong> ${exam.durationMinutes} minutes</p>
            <p style="margin: 4px 0;"><strong>Organised By:</strong> ${escapeHtml(exam.organisingAuthority)}</p>
          </div>
          <p>${escapeHtml(liveNoteText)}</p>
          <p style="margin: 20px 0;">
            <a href="${escapeHtml(examUrl)}" style="background: #2455D6; color: #FFFFFF; padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Go to Scholarship Exams</a>
          </p>
          <p style="color: #526174; font-size: 13px;">Best regards,<br/>EducarrUs Admin Team</p>
        </div>
      `;

      await this.mailService.enqueueEmail(
        {
          to: user.email,
          subject: `Registration Confirmed: ${exam.title} — EducarrUs`,
          template: 'SCHOLARSHIP_EXAM_REGISTERED',
          textBody,
          htmlBody,
        },
        `scholarship-reg-${registrationId}`,
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Failed to send scholarship exam registration email (registrationId=${registrationId}): ${msg}`,
      );
    }
  }

  async getStudentMyExams(studentUserId: string) {
    const [registrations, attempts, results, wins] = await Promise.all([
      this.prisma.scholarshipExamRegistration.findMany({
        where: { studentUserId },
        orderBy: { registeredAt: 'desc' },
        include: {
          exam: {
            include: { category: { select: { name: true } } },
          },
        },
      }),
      this.prisma.scholarshipExamAttempt.findMany({
        where: { studentUserId },
        select: {
          id: true,
          examId: true,
          status: true,
          startedAt: true,
          submittedAt: true,
          deadlineAt: true,
        },
      }),
      this.prisma.scholarshipExamResult.findMany({
        where: { studentUserId },
      }),
      this.prisma.scholarshipWinner.findMany({
        where: { studentUserId },
        include: { claim: { include: { payouts: true } } },
      }),
    ]);

    return registrations.map((r) => {
      const attempt = attempts.find((a) => a.examId === r.examId) ?? null;
      const result = results.find((res) => res.examId === r.examId) ?? null;
      const win = wins.find((w) => w.examId === r.examId) ?? null;
      return {
        registrationId: r.id,
        registeredAt: r.registeredAt,
        exam: {
          id: r.exam.id,
          title: r.exam.title,
          slug: r.exam.slug,
          categoryName: r.exam.category.name,
          status: r.exam.status,
          examStartAt: r.exam.examStartAt,
          examEndAt: r.exam.examEndAt,
          durationMinutes: r.exam.durationMinutes,
          totalMarks: Number(r.exam.totalMarks),
          firstPrizeAmountInr: Number(r.exam.firstPrizeAmountInr),
          secondPrizeAmountInr: Number(r.exam.secondPrizeAmountInr),
          totalPrizePoolInr: Number(r.exam.totalPrizePoolInr),
        },
        attempt,
        result:
          result && r.exam.status === 'RESULTS_PUBLISHED'
            ? {
                finalScore: Number(result.finalScore),
                totalMarks: Number(result.totalMarks),
                percentage: Number(result.percentage),
                rank: result.rank,
                passed: result.passed,
              }
            : null,
        win:
          win && r.exam.status === 'RESULTS_PUBLISHED'
            ? {
                rankNumber: win.rankNumber,
                amountInr: Number(win.amountInr),
                claimStatus: win.claim?.status ?? 'WINNER_SELECTED',
              }
            : null,
      };
    });
  }

  async startOrResumeAttempt(
    examId: string,
    studentUserId: string,
    dto: StartAttemptDto,
  ) {
    if (!dto.rulesAccepted) {
      throw new AppException(
        'You must accept the examination instructions and rules before starting.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const [exam, registration] = await Promise.all([
      this.prisma.scholarshipExam.findUnique({
        where: { id: examId },
        include: {
          questions: {
            orderBy: { sortOrder: 'asc' },
            include: { options: { orderBy: { sortOrder: 'asc' } } },
          },
        },
      }),
      this.prisma.scholarshipExamRegistration.findUnique({
        where: { examId_studentUserId: { examId, studentUserId } },
      }),
    ]);

    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (!registration) {
      throw new AppException('Please register for this examination first.', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }

    // Resume any active in-progress attempt without resetting timer
    const activeAttempt = await this.prisma.scholarshipExamAttempt.findFirst({
      where: { examId, studentUserId, status: 'IN_PROGRESS' },
      include: { answers: true },
    });

    if (activeAttempt) {
      if (new Date() >= activeAttempt.deadlineAt) {
        await this.finalizeAttempt(activeAttempt.id, 'AUTO_SUBMITTED');
        throw new AppException(
          'Your examination time has expired and your attempt was auto-submitted.',
          {
            statusCode: HttpStatus.CONFLICT,
            code: ErrorCode.CONFLICT,
          },
        );
      }
      const rawToken = randomBytes(24).toString('base64url');
      await this.prisma.scholarshipExamAttempt.update({
        where: { id: activeAttempt.id },
        data: {
          sessionTokenHash: this.cryptoService.sha256(rawToken),
          deviceFingerprint:
            dto.deviceFingerprint ?? activeAttempt.deviceFingerprint,
          lastHeartbeatAt: new Date(),
        },
      });
      return this.formatCandidateAttemptPayload(activeAttempt, exam, rawToken);
    }

    // Validate exam window
    const now = new Date();
    if (now < exam.examStartAt) {
      throw new AppException('This examination has not started yet.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    const maxStartAt = exam.allowLateEntry
      ? new Date(
          exam.examStartAt.getTime() + exam.lateEntryGraceMinutes * 60000,
        )
      : exam.examEndAt;
    if (now > exam.examEndAt || (exam.allowLateEntry && now > maxStartAt)) {
      throw new AppException(
        'The entry window for this examination has closed.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    // Single-attempt hard check (DB also enforces @@unique([examId, studentUserId]))
    const existingAny = await this.prisma.scholarshipExamAttempt.findUnique({
      where: { examId_studentUserId: { examId, studentUserId } },
    });
    if (existingAny && existingAny.status !== 'IN_PROGRESS') {
      throw new AppException(
        existingAny.status === 'TERMINATED'
          ? 'This examination attempt was terminated after 3 warnings. You cannot start another attempt.'
          : 'You have already attempted this examination. Only one attempt is permitted.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    const attemptCount = existingAny ? 1 : 0;

    const rawToken = randomBytes(24).toString('base64url');
    const sessionTokenHash = this.cryptoService.sha256(rawToken);
    const deadlineMs = Math.min(
      now.getTime() + exam.durationMinutes * 60000,
      exam.examEndAt.getTime(),
    );
    const deadlineAt = new Date(deadlineMs);

    const qIds = exam.randomiseQuestions
      ? deterministicShuffle(
          exam.questions.map((q) => q.id),
          `${examId}:${studentUserId}:${attemptCount + 1}`,
        )
      : exam.questions.map((q) => q.id);

    const optionOrderMap: Record<string, string[]> = {};
    for (const q of exam.questions) {
      const optIds = q.options.map((o) => o.id);
      optionOrderMap[q.id] = exam.randomiseOptions
        ? deterministicShuffle(optIds, `${q.id}:${studentUserId}`)
        : optIds;
    }

    const attempt = await this.prisma.runInTransaction(async (tx) => {
      if (!exam.configLockedAt) {
        await tx.scholarshipExam.update({
          where: { id: examId },
          data: { configLockedAt: now },
        });
      }
      return tx.scholarshipExamAttempt.create({
        data: {
          examId,
          studentUserId,
          attemptNumber: attemptCount + 1,
          status: 'IN_PROGRESS',
          sessionTokenHash,
          deviceFingerprint: dto.deviceFingerprint ?? null,
          rulesAcceptedAt: now,
          startedAt: now,
          deadlineAt,
          questionOrderJson: qIds,
          optionOrderJson: optionOrderMap,
          examSnapshotJson: {
            title: exam.title,
            durationMinutes: exam.durationMinutes,
            totalMarks: Number(exam.totalMarks),
            passingMarks: Number(exam.passingMarks),
            negativeMarkingEnabled: exam.negativeMarkingEnabled,
            negativeMarksPerWrong: Number(exam.negativeMarksPerWrong),
            allowPrevNavigation: exam.allowPrevNavigation,
          },
          lastHeartbeatAt: now,
        },
        include: { answers: true },
      });
    });

    // Schedule BullMQ auto-submit job on deadline expiry
    const delayMs = Math.max(1000, deadlineAt.getTime() - Date.now() + 2000);
    await this.examQueue
      .add(
        'attempt-deadline-submit',
        { examId, attemptId: attempt.id },
        {
          jobId: `attempt-deadline--${attempt.id}`,
          delay: delayMs,
          removeOnComplete: true,
          removeOnFail: true,
        },
      )
      .catch(() => {});

    return this.formatCandidateAttemptPayload(attempt, exam, rawToken);
  }

  /**
   * NEVER exposes isCorrect, correctAnswerJson, or explanation to candidates!
   */
  private formatCandidateAttemptPayload(
    attempt: {
      id: string;
      status: string;
      startedAt: Date;
      deadlineAt: Date;
      questionOrderJson: unknown;
      optionOrderJson: unknown;
      violationCount: number;
      warningCount: number;
      maxWarnings: number;
      answers: Array<{
        questionId: string;
        selectedOptionIds: string[];
        textAnswer: string | null;
        numericAnswer: Prisma.Decimal | null;
        isMarkedForReview: boolean;
      }>;
    },
    exam: {
      id: string;
      title: string;
      durationMinutes: number;
      allowPrevNavigation: boolean;
      requireFullscreen: boolean;
      detectTabSwitch: boolean;
      detectWindowBlur: boolean;
      blockCopyPaste: boolean;
      blockRightClick: boolean;
      warningLimit: number;
      maxViolationsBeforeAutoEnd: number;
      questions: Array<{
        id: string;
        questionType: string;
        questionText: string;
        passageText: string | null;
        imageUrl: string | null;
        codeSnippet: string | null;
        marks: Prisma.Decimal;
        negativeMarks: Prisma.Decimal;
        options: Array<{
          id: string;
          label: string;
          optionText: string;
          imageUrl: string | null;
        }>;
      }>;
    },
    sessionToken: string,
  ) {
    const qOrder = Array.isArray(attempt.questionOrderJson)
      ? (attempt.questionOrderJson as string[])
      : exam.questions.map((q) => q.id);
    const optOrder = (attempt.optionOrderJson ?? {}) as Record<
      string,
      string[]
    >;
    const qMap = new Map(exam.questions.map((q) => [q.id, q]));

    const questions = qOrder
      .map((qid) => qMap.get(qid))
      .filter((q): q is NonNullable<typeof q> => Boolean(q))
      .map((q, idx) => {
        const orderIds = optOrder[q.id] ?? q.options.map((o) => o.id);
        const oMap = new Map(q.options.map((o) => [o.id, o]));
        const orderedOptions = orderIds
          .map((oid) => oMap.get(oid))
          .filter((o): o is NonNullable<typeof o> => Boolean(o))
          .map((o, oIdx) => ({
            id: o.id,
            label: String.fromCharCode(65 + oIdx),
            optionText: o.optionText,
            imageUrl: o.imageUrl,
          }));
        return {
          id: q.id,
          number: idx + 1,
          questionType: q.questionType,
          questionText: q.questionText,
          passageText: q.passageText,
          imageUrl: q.imageUrl,
          codeSnippet: q.codeSnippet,
          marks: Number(q.marks),
          negativeMarks: Number(q.negativeMarks),
          options: orderedOptions,
        };
      });

    return {
      attemptId: attempt.id,
      status: attempt.status,
      sessionToken,
      serverNow: new Date().toISOString(),
      startedAt: attempt.startedAt.toISOString(),
      deadlineAt: attempt.deadlineAt.toISOString(),
      violationCount: attempt.violationCount,
      warningCount: attempt.warningCount,
      maxWarnings: attempt.maxWarnings || 3,
      exam: {
        id: exam.id,
        title: exam.title,
        durationMinutes: exam.durationMinutes,
        allowPrevNavigation: exam.allowPrevNavigation,
        requireFullscreen: exam.requireFullscreen,
        detectTabSwitch: exam.detectTabSwitch,
        detectWindowBlur: exam.detectWindowBlur,
        blockCopyPaste: exam.blockCopyPaste,
        blockRightClick: exam.blockRightClick,
        warningLimit: exam.warningLimit,
        maxViolationsBeforeAutoEnd: exam.maxViolationsBeforeAutoEnd,
      },
      questions,
      savedAnswers: attempt.answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionIds: a.selectedOptionIds,
        textAnswer: a.textAnswer,
        numericAnswer:
          a.numericAnswer !== null ? Number(a.numericAnswer) : null,
        isMarkedForReview: a.isMarkedForReview,
      })),
    };
  }

  private verifyAttemptToken(storedHash: string, providedToken: string): void {
    const providedHash = this.cryptoService.sha256(providedToken);
    if (!this.cryptoService.timingSafeEqualHex(storedHash, providedHash)) {
      throw new AppException(
        'Invalid or expired examination session token. You may have opened this exam on another tab or device.',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.FORBIDDEN,
        },
      );
    }
  }

  async saveAnswer(examId: string, studentUserId: string, dto: SaveAnswerDto) {
    const attempt = await this.prisma.scholarshipExamAttempt.findFirst({
      where: { examId, studentUserId, status: 'IN_PROGRESS' },
    });
    if (!attempt) {
      throw new AppException('No active attempt found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    this.verifyAttemptToken(attempt.sessionTokenHash, dto.sessionToken);

    if (new Date() >= attempt.deadlineAt) {
      await this.finalizeAttempt(attempt.id, 'AUTO_SUBMITTED');
      throw new AppException('Examination deadline has passed.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }

    const saved = await this.prisma.scholarshipExamAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: dto.questionId,
        },
      },
      update: {
        selectedOptionIds: dto.selectedOptionIds ?? [],
        textAnswer: dto.textAnswer ?? null,
        numericAnswer:
          dto.numericAnswer !== null && dto.numericAnswer !== undefined
            ? new Prisma.Decimal(dto.numericAnswer)
            : null,
        isMarkedForReview: Boolean(dto.isMarkedForReview),
        savedAt: new Date(),
      },
      create: {
        attemptId: attempt.id,
        questionId: dto.questionId,
        selectedOptionIds: dto.selectedOptionIds ?? [],
        textAnswer: dto.textAnswer ?? null,
        numericAnswer:
          dto.numericAnswer !== null && dto.numericAnswer !== undefined
            ? new Prisma.Decimal(dto.numericAnswer)
            : null,
        isMarkedForReview: Boolean(dto.isMarkedForReview),
      },
    });

    await this.prisma.scholarshipExamAttempt.update({
      where: { id: attempt.id },
      data: { lastHeartbeatAt: new Date() },
    });

    return {
      savedAt: saved.savedAt.toISOString(),
      questionId: saved.questionId,
    };
  }

  async logViolation(
    examId: string,
    studentUserId: string,
    dto: LogViolationDto,
  ) {
    const attempt = await this.prisma.scholarshipExamAttempt.findFirst({
      where: { examId, studentUserId, status: 'IN_PROGRESS' },
      include: { exam: true },
    });
    if (!attempt) {
      return {
        recorded: false,
        terminated: false,
        warningCount: 0,
        maxWarnings: 3,
      };
    }
    this.verifyAttemptToken(attempt.sessionTokenHash, dto.sessionToken);

    const maxWarnings = attempt.maxWarnings || 3;
    const now = new Date();
    const cooldownMs = 12_000;

    // Cooldown check: avoid duplicate warnings from consecutive frames of the same continuous incident
    const recentSame = await this.prisma.scholarshipExamViolation.findFirst({
      where: {
        attemptId: attempt.id,
        type: dto.type,
        occurredAt: { gte: new Date(now.getTime() - cooldownMs) },
      },
      orderBy: { occurredAt: 'desc' },
    });

    if (recentSame) {
      return {
        recorded: false,
        cooldown: true,
        warningCount: attempt.warningCount,
        maxWarnings,
        terminated: false,
      };
    }

    const severity =
      dto.type === 'DUPLICATE_SESSION' ||
      dto.type === 'MULTIPLE_PERSONS' ||
      dto.type === 'CAMERA_DISCONNECTED' ||
      dto.type === 'CAMERA_OBSTRUCTED' ||
      dto.type === 'SUSPICIOUS_ACTIVITY'
        ? 'HIGH'
        : dto.type === 'FULLSCREEN_EXIT' ||
            dto.type === 'TAB_SWITCH' ||
            dto.type === 'FACE_NOT_VISIBLE' ||
            dto.type === 'MIC_DISCONNECTED'
          ? 'MEDIUM'
          : 'LOW';

    const result = await this.prisma.runInTransaction(async (tx) => {
      const fresh = await tx.scholarshipExamAttempt.findUnique({
        where: { id: attempt.id },
      });
      if (!fresh || fresh.status !== 'IN_PROGRESS') {
        return {
          terminated: false,
          warningCount: fresh?.warningCount ?? 0,
          alreadyEnded: true,
        };
      }

      const nextWarning = Math.min(maxWarnings, fresh.warningCount + 1);
      await tx.scholarshipExamViolation.create({
        data: {
          attemptId: attempt.id,
          type: dto.type,
          severity,
          confidence:
            dto.confidence !== undefined
              ? new Prisma.Decimal(dto.confidence.toFixed(3))
              : null,
          personCount: dto.personCount ?? null,
          evidenceRef: dto.evidenceRef ?? null,
          isConfirmed: true,
          warningNumber: nextWarning,
          details: dto.details?.slice(0, 1000) ?? null,
        },
      });

      const willTerminate = nextWarning >= maxWarnings;
      const reason = willTerminate
        ? `Automatically terminated after ${maxWarnings} confirmed violations (latest: ${dto.type.replace(/_/g, ' ')}).`
        : undefined;

      await tx.scholarshipExamAttempt.update({
        where: { id: attempt.id },
        data: {
          violationCount: { increment: 1 },
          warningCount: nextWarning,
          lastViolationAt: now,
          ...(willTerminate
            ? {
                status: 'TERMINATED',
                terminatedAt: now,
                submittedAt: now,
                terminationReason: reason,
                completionTimeSeconds: Math.max(
                  1,
                  Math.round(
                    (Math.min(now.getTime(), fresh.deadlineAt.getTime()) -
                      fresh.startedAt.getTime()) /
                      1000,
                  ),
                ),
              }
            : {}),
        },
      });

      await tx.scholarshipExamProctoringSession.upsert({
        where: { attemptId: attempt.id },
        update: {
          lastViolationType: dto.type,
          lastHeartbeatAt: now,
          ...(dto.personCount !== undefined
            ? { personCount: dto.personCount }
            : {}),
          ...(willTerminate ? { recordingStatus: 'STOPPED' } : {}),
        },
        create: {
          attemptId: attempt.id,
          lastViolationType: dto.type,
          personCount: dto.personCount ?? 1,
          recordingStatus: willTerminate ? 'STOPPED' : 'RECORDING',
        },
      });

      if (willTerminate) {
        await tx.scholarshipExamIntegrityReview.upsert({
          where: { attemptId: attempt.id },
          update: { status: 'PENDING_REVIEW', reason },
          create: {
            attemptId: attempt.id,
            status: 'PENDING_REVIEW',
            reason,
          },
        });
      }

      return {
        terminated: willTerminate,
        warningCount: nextWarning,
        alreadyEnded: false,
        reason,
      };
    });

    if (result.terminated && !result.alreadyEnded) {
      await this.evaluationService.evaluateAttempt(attempt.id);
      this.messagesGateway.server
        ?.to(`user:${studentUserId}`)
        .emit('exam:terminated', {
          examId,
          attemptId: attempt.id,
          warningCount: result.warningCount,
          maxWarnings,
          reason: result.reason,
        });
    } else if (!result.alreadyEnded) {
      this.messagesGateway.server
        ?.to(`user:${studentUserId}`)
        .emit('exam:warning-issued', {
          examId,
          attemptId: attempt.id,
          warningCount: result.warningCount,
          maxWarnings,
          type: dto.type,
          details: dto.details,
        });
    }

    return {
      recorded: !result.alreadyEnded,
      warningCount: result.warningCount,
      violationCount: result.warningCount,
      warningLimit: maxWarnings,
      maxWarnings,
      autoEnded: result.terminated,
      terminated: result.terminated,
      terminationReason: result.reason ?? null,
    };
  }

  async saveExamConsent(
    examId: string,
    studentUserId: string,
    dto: SubmitExamConsentDto,
  ) {
    if (
      !dto.recordingConsent ||
      !dto.proctoringConsent ||
      !dto.singleAttemptAck
    ) {
      throw new AppException(
        'Recording, proctoring, and single-attempt acknowledgements are all required to begin.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
    if (dto.isMinor && (!dto.guardianName?.trim() || !dto.guardianConsent)) {
      throw new AppException(
        'Guardian name and consent are required for minor participants.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    return this.prisma.scholarshipExamConsent.upsert({
      where: { examId_studentUserId: { examId, studentUserId } },
      update: {
        recordingConsent: true,
        proctoringConsent: true,
        singleAttemptAck: true,
        isMinor: Boolean(dto.isMinor),
        guardianName: dto.guardianName?.trim() || null,
        guardianConsent: Boolean(dto.guardianConsent),
        accommodationRequest: dto.accommodationRequest?.trim() || null,
        consentedAt: new Date(),
      },
      create: {
        examId,
        studentUserId,
        recordingConsent: true,
        proctoringConsent: true,
        singleAttemptAck: true,
        isMinor: Boolean(dto.isMinor),
        guardianName: dto.guardianName?.trim() || null,
        guardianConsent: Boolean(dto.guardianConsent),
        accommodationRequest: dto.accommodationRequest?.trim() || null,
      },
    });
  }

  async recordHeartbeat(
    examId: string,
    studentUserId: string,
    dto: AttemptHeartbeatDto,
  ) {
    const attempt = await this.prisma.scholarshipExamAttempt.findUnique({
      where: { examId_studentUserId: { examId, studentUserId } },
    });
    if (!attempt) {
      throw new AppException('Attempt not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    this.verifyAttemptToken(attempt.sessionTokenHash, dto.sessionToken);

    const now = new Date();
    if (attempt.status === 'IN_PROGRESS' && now >= attempt.deadlineAt) {
      await this.finalizeAttempt(attempt.id, 'AUTO_SUBMITTED');
      return {
        status: 'AUTO_SUBMITTED',
        warningCount: attempt.warningCount,
        maxWarnings: attempt.maxWarnings || 3,
        serverNow: now.toISOString(),
        deadlineAt: attempt.deadlineAt.toISOString(),
      };
    }

    await this.prisma.scholarshipExamProctoringSession.upsert({
      where: { attemptId: attempt.id },
      update: {
        cameraStatus: dto.cameraStatus ?? 'ACTIVE',
        micStatus: dto.micStatus ?? 'ACTIVE',
        recordingStatus: dto.recordingStatus ?? 'RECORDING',
        connectionStatus: 'ONLINE',
        personCount: dto.personCount ?? 1,
        lastHeartbeatAt: now,
      },
      create: {
        attemptId: attempt.id,
        cameraStatus: dto.cameraStatus ?? 'ACTIVE',
        micStatus: dto.micStatus ?? 'ACTIVE',
        recordingStatus: dto.recordingStatus ?? 'RECORDING',
        connectionStatus: 'ONLINE',
        personCount: dto.personCount ?? 1,
        lastHeartbeatAt: now,
      },
    });

    await this.prisma.scholarshipExamAttempt.update({
      where: { id: attempt.id },
      data: { lastHeartbeatAt: now },
    });

    return {
      status: attempt.status,
      warningCount: attempt.warningCount,
      maxWarnings: attempt.maxWarnings || 3,
      serverNow: now.toISOString(),
      deadlineAt: attempt.deadlineAt.toISOString(),
    };
  }

  async discoverExamsForStudent(studentUserId: string) {
    const [exams, registrations, attempts, results, wins] = await Promise.all([
      this.prisma.scholarshipExam.findMany({
        where: {
          status: {
            in: [
              'PUBLISHED',
              'REGISTRATION_OPEN',
              'REGISTRATION_CLOSED',
              'UPCOMING',
              'LIVE',
              'COMPLETED',
              'UNDER_EVALUATION',
              'RESULTS_PUBLISHED',
            ],
          },
        },
        orderBy: { examStartAt: 'asc' },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subject: { select: { id: true, name: true } },
          questions: { select: { marks: true } },
          _count: { select: { registrations: true } },
        },
      }),
      this.prisma.scholarshipExamRegistration.findMany({
        where: { studentUserId },
      }),
      this.prisma.scholarshipExamAttempt.findMany({ where: { studentUserId } }),
      this.prisma.scholarshipExamResult.findMany({ where: { studentUserId } }),
      this.prisma.scholarshipWinner.findMany({
        where: { studentUserId },
        include: { claim: true },
      }),
    ]);

    const now = new Date();
    const regMap = new Map(registrations.map((r) => [r.examId, r]));
    const attMap = new Map(attempts.map((a) => [a.examId, a]));
    const resMap = new Map(results.map((r) => [r.examId, r]));
    const winMap = new Map(wins.map((w) => [w.examId, w]));

    return exams.map((exam) => {
      const reg = regMap.get(exam.id);
      const att = attMap.get(exam.id);
      const res = resMap.get(exam.id);
      const win = winMap.get(exam.id);

      let actionState: string = 'REGISTER';
      if (att?.status === 'IN_PROGRESS') actionState = 'RESUME';
      else if (att?.status === 'TERMINATED') actionState = 'TERMINATED';
      else if (att && exam.status === 'RESULTS_PUBLISHED')
        actionState = 'VIEW_RESULT';
      else if (att) actionState = 'ALREADY_ATTEMPTED';
      else if (reg && now >= exam.examStartAt && now <= exam.examEndAt)
        actionState = 'START';
      else if (reg && now > exam.examEndAt) actionState = 'EXAM_ENDED';
      else if (reg) actionState = 'REGISTERED';
      else if (exam.registrationCloseAt && now > exam.registrationCloseAt)
        actionState = 'REGISTRATION_CLOSED';
      else if (now > exam.examEndAt) actionState = 'EXAM_ENDED';

      return {
        id: exam.id,
        title: exam.title,
        slug: exam.slug,
        description: exam.description,
        bannerImageUrl: exam.bannerImageUrl,
        categoryName: exam.category.name,
        subjectName: exam.subject?.name ?? null,
        difficultyLevel: exam.difficultyLevel,
        status: exam.status,
        examStartAt: exam.examStartAt,
        examEndAt: exam.examEndAt,
        registrationOpenAt: exam.registrationOpenAt,
        registrationCloseAt: exam.registrationCloseAt,
        durationMinutes: exam.durationMinutes,
        totalQuestions: exam.questions.length,
        totalMarks: exam.questions.reduce((sum, q) => sum + Number(q.marks), 0),
        firstPrizeAmountInr: Number(exam.firstPrizeAmountInr),
        secondPrizeAmountInr: Number(exam.secondPrizeAmountInr),
        totalPrizePoolInr: Number(exam.totalPrizePoolInr),
        isRegistered: Boolean(reg),
        actionState,
        attempt: att
          ? {
              id: att.id,
              status: att.status,
              warningCount: att.warningCount,
              maxWarnings: att.maxWarnings || 3,
              submittedAt: att.submittedAt,
              terminationReason: att.terminationReason,
            }
          : null,
        result:
          res && exam.status === 'RESULTS_PUBLISHED'
            ? {
                finalScore: Number(res.finalScore),
                totalMarks: Number(res.totalMarks),
                percentage: Number(res.percentage),
                rank: res.rank,
                passed: res.passed,
              }
            : null,
        win:
          win && exam.status === 'RESULTS_PUBLISHED'
            ? {
                rankNumber: win.rankNumber,
                amountInr: Number(win.amountInr),
                claimStatus: win.claim?.status ?? 'WINNER_SELECTED',
              }
            : null,
      };
    });
  }

  async getExamExaminees(examId: string) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        title: true,
        status: true,
        totalMarks: true,
        passingMarks: true,
        totalQuestions: true,
        negativeMarkingEnabled: true,
        negativeMarksPerWrong: true,
        firstPrizeAmountInr: true,
        secondPrizeAmountInr: true,
        questions: {
          orderBy: { sortOrder: 'asc' },
          include: { options: { orderBy: { sortOrder: 'asc' } } },
        },
      },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const attempts = await this.prisma.scholarshipExamAttempt.findMany({
      where: { examId },
      include: {
        student: {
          select: {
            id: true,
            email: true,
            mobileNumber: true,
            userProfile: { select: { fullName: true } },
            studentProfile: {
              select: {
                state: { select: { name: true } },
                district: { select: { name: true } },
                city: { select: { name: true } },
                currentEducationLevel: { select: { name: true } },
                currentStream: { select: { name: true } },
              },
            },
          },
        },
        result: true,
        recording: true,
        integrityReview: true,
        violations: { orderBy: { occurredAt: 'desc' } },
        answers: {
          include: {
            question: {
              include: { options: { orderBy: { sortOrder: 'asc' } } },
            },
          },
        },
      },
    });

    const rows = attempts.map((a) => {
      const answerMap = new Map(a.answers.map((ans) => [ans.questionId, ans]));
      const totalExamMarks =
        exam.questions.reduce((sum, q) => sum + Number(q.marks), 0) ||
        Number(exam.totalMarks);

      const detailedAnswers = exam.questions.map((q) => {
        const ans = answerMap.get(q.id);
        const optionMap = new Map(q.options.map((o) => [o.id, o]));
        const correctLabels = q.options
          .filter((o) => o.isCorrect)
          .map((o) => `${o.label}. ${o.optionText}`);
        const numCfg = q.correctAnswerJson as
          { value?: number } | number | null;
        const correctNumericAnswer =
          q.questionType === 'NUMERICAL'
            ? typeof numCfg === 'number'
              ? numCfg
              : typeof numCfg?.value === 'number'
                ? numCfg.value
                : null
            : null;

        if (!ans) {
          return {
            id: `unanswered-${a.id}-${q.id}`,
            questionId: q.id,
            questionText: q.questionText,
            questionType: q.questionType,
            maxMarks: Number(q.marks),
            marksAwarded: 0,
            isCorrect: null,
            isEvaluated: true,
            isUnanswered: true,
            selectedOptions: [] as string[],
            correctOptions: correctLabels,
            correctNumericAnswer,
            textAnswer: null,
            numericAnswer: null,
          };
        }

        const selectedLabels = (ans.selectedOptionIds ?? [])
          .map((oid) => optionMap.get(oid))
          .filter((o): o is NonNullable<typeof o> => Boolean(o))
          .map((o) => `${o.label}. ${o.optionText}`);
        const hasResponse =
          selectedLabels.length > 0 ||
          Boolean(ans.textAnswer?.trim()) ||
          ans.numericAnswer !== null;

        return {
          id: ans.id,
          questionId: ans.questionId,
          questionText: q.questionText,
          questionType: q.questionType,
          maxMarks: Number(q.marks),
          marksAwarded:
            ans.marksAwarded !== null ? Number(ans.marksAwarded) : 0,
          isCorrect: hasResponse ? ans.isCorrect : null,
          isEvaluated: ans.isEvaluated,
          isUnanswered: !hasResponse,
          selectedOptions: selectedLabels,
          correctOptions: correctLabels,
          correctNumericAnswer,
          textAnswer: ans.textAnswer,
          numericAnswer:
            ans.numericAnswer !== null ? Number(ans.numericAnswer) : null,
        };
      });

      const computedCorrect = detailedAnswers.filter(
        (d) => !d.isUnanswered && d.isCorrect === true,
      ).length;
      const computedIncorrect = detailedAnswers.filter(
        (d) => !d.isUnanswered && d.isCorrect === false,
      ).length;
      const computedUnanswered = detailedAnswers.filter(
        (d) => d.isUnanswered,
      ).length;
      const computedAttempted = computedCorrect + computedIncorrect;
      const computedScore = detailedAnswers.reduce(
        (sum, d) => sum + d.marksAwarded,
        0,
      );

      const finalScore = a.result ? Number(a.result.finalScore) : computedScore;
      const totalMarks = a.result
        ? Number(a.result.totalMarks)
        : totalExamMarks;
      const correctCount = a.result ? a.result.correctCount : computedCorrect;
      const incorrectCount = a.result
        ? a.result.incorrectCount
        : computedIncorrect;
      const unansweredCount = a.result
        ? a.result.unansweredCount
        : computedUnanswered;
      const percentage = a.result
        ? Number(a.result.percentage)
        : totalMarks > 0
          ? Number(((finalScore / totalMarks) * 100).toFixed(2))
          : 0;
      const accuracy = a.result
        ? Number(a.result.accuracy)
        : computedAttempted > 0
          ? Number(((correctCount / computedAttempted) * 100).toFixed(2))
          : 0;

      const studentLocation = [
        a.student.studentProfile?.city?.name,
        a.student.studentProfile?.district?.name,
        a.student.studentProfile?.state?.name,
      ]
        .filter(Boolean)
        .join(', ');

      return {
        attemptId: a.id,
        studentUserId: a.student.id,
        studentName: a.student.userProfile?.fullName ?? 'Student',
        studentEmail: a.student.email,
        studentMobile: a.student.mobileNumber,
        studentLocation: studentLocation || null,
        educationLevel:
          a.student.studentProfile?.currentEducationLevel?.name ?? null,
        stream: a.student.studentProfile?.currentStream?.name ?? null,
        contactStatus: a.contactStatus ?? 'NOT_CONTACTED',
        contactedAt: a.contactedAt,
        contactedByName: a.contactedByName,
        contactFeedback: a.contactFeedback,
        status: a.status,
        startedAt: a.startedAt,
        submittedAt: a.submittedAt,
        warningCount: a.warningCount,
        maxWarnings: a.maxWarnings || 3,
        terminationReason: a.terminationReason,
        isDisqualified: a.isDisqualified,
        finalScore,
        totalMarks,
        percentage,
        accuracy,
        correctCount,
        incorrectCount,
        unansweredCount,
        completionTimeSeconds:
          a.result?.completionTimeSeconds ?? a.completionTimeSeconds ?? 0,
        passed: a.result?.passed ?? finalScore >= Number(exam.passingMarks),
        recording: a.recording
          ? {
              id: a.recording.id,
              status: a.recording.status,
              totalChunks: a.recording.totalChunks,
              totalBytes: a.recording.totalBytes,
              gapCount: a.recording.gapCount,
              mimeType: a.recording.mimeType,
            }
          : null,
        violations: a.violations.map((v) => ({
          id: v.id,
          type: v.type,
          severity: v.severity,
          confidence: v.confidence !== null ? Number(v.confidence) : null,
          personCount: v.personCount,
          details: v.details,
          occurredAt: v.occurredAt,
        })),
        integrityReview: a.integrityReview
          ? {
              id: a.integrityReview.id,
              status: a.integrityReview.status,
              reviewNote: a.integrityReview.reviewNote,
            }
          : null,
        answers: detailedAnswers,
      };
    });

    // Sort strictly highest score -> lowest score (tie-break: correct desc, wrong asc, time asc)
    rows.sort((a, b) => {
      if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
      if (b.correctCount !== a.correctCount)
        return b.correctCount - a.correctCount;
      if (a.incorrectCount !== b.incorrectCount)
        return a.incorrectCount - b.incorrectCount;
      return a.completionTimeSeconds - b.completionTimeSeconds;
    });

    return {
      exam: {
        id: exam.id,
        title: exam.title,
        status: exam.status,
        totalMarks: Number(exam.totalMarks),
        passingMarks: Number(exam.passingMarks),
        totalQuestions: exam.questions.length || exam.totalQuestions,
        firstPrizeAmountInr: Number(exam.firstPrizeAmountInr),
        secondPrizeAmountInr: Number(exam.secondPrizeAmountInr),
      },
      examinees: rows.map((r, idx) => ({
        ...r,
        rank: idx + 1,
      })),
    };
  }

  async updateAttemptContactStatus(
    attemptId: string,
    contactStatus: 'CONTACTED' | 'NOT_CONTACTED',
    actorUserId: string,
    feedback?: string | null,
  ) {
    const existing = await this.prisma.scholarshipExamAttempt.findUnique({
      where: { id: attemptId },
      select: { id: true, examId: true, contactFeedback: true },
    });
    if (!existing) {
      throw new AppException('Exam attempt not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const actor = await this.prisma.user.findUnique({
      where: { id: actorUserId },
      select: {
        email: true,
        userProfile: { select: { fullName: true } },
      },
    });
    const actorName =
      actor?.userProfile?.fullName?.trim() || actor?.email || 'Counselor';

    const hasFeedbackArg = feedback !== undefined;
    const normalizedFeedback = hasFeedbackArg
      ? (feedback ?? '').trim() || null
      : existing.contactFeedback;

    const updated = await this.prisma.scholarshipExamAttempt.update({
      where: { id: attemptId },
      data:
        contactStatus === 'CONTACTED'
          ? {
              contactStatus: 'CONTACTED',
              contactedAt: new Date(),
              contactedByUserId: actorUserId,
              contactedByName: actorName,
              ...(hasFeedbackArg
                ? { contactFeedback: normalizedFeedback }
                : {}),
            }
          : {
              contactStatus: 'NOT_CONTACTED',
              contactedAt: null,
              contactedByUserId: null,
              contactedByName: null,
              contactFeedback: null,
            },
      select: {
        id: true,
        contactStatus: true,
        contactedAt: true,
        contactedByName: true,
        contactFeedback: true,
      },
    });

    return {
      attemptId: updated.id,
      contactStatus: updated.contactStatus,
      contactedAt: updated.contactedAt,
      contactedByName: updated.contactedByName,
      contactFeedback: updated.contactFeedback,
    };
  }

  async getAdminLiveMonitor(examId: string) {
    const [regCount, attempts] = await Promise.all([
      this.prisma.scholarshipExamRegistration.count({ where: { examId } }),
      this.prisma.scholarshipExamAttempt.findMany({
        where: { examId },
        orderBy: { startedAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              email: true,
              userProfile: { select: { fullName: true } },
            },
          },
          proctoringSession: true,
          recording: true,
          integrityReview: true,
          violations: { orderBy: { occurredAt: 'desc' }, take: 10 },
        },
      }),
    ]);

    const now = Date.now();
    const activeCount = attempts.filter(
      (a) => a.status === 'IN_PROGRESS',
    ).length;
    const completedCount = attempts.filter((a) =>
      ['SUBMITTED', 'AUTO_SUBMITTED', 'EVALUATED'].includes(a.status),
    ).length;
    const terminatedCount = attempts.filter(
      (a) => a.status === 'TERMINATED',
    ).length;
    const disconnectedCount = attempts.filter(
      (a) =>
        a.status === 'IN_PROGRESS' &&
        (!a.lastHeartbeatAt || now - a.lastHeartbeatAt.getTime() > 45_000),
    ).length;

    return {
      summary: {
        registeredCount: regCount,
        activeCount,
        completedCount,
        terminatedCount,
        disconnectedCount,
      },
      participants: attempts.map((a) => ({
        attemptId: a.id,
        studentName: a.student.userProfile?.fullName ?? 'Student',
        studentEmail: a.student.email,
        status: a.status,
        startedAt: a.startedAt,
        deadlineAt: a.deadlineAt,
        submittedAt: a.submittedAt,
        warningCount: a.warningCount,
        maxWarnings: a.maxWarnings || 3,
        terminationReason: a.terminationReason,
        cameraStatus: a.proctoringSession?.cameraStatus ?? 'UNKNOWN',
        micStatus: a.proctoringSession?.micStatus ?? 'UNKNOWN',
        recordingStatus:
          a.recording?.status ?? a.proctoringSession?.recordingStatus ?? 'IDLE',
        recordingId: a.recording?.id ?? null,
        totalChunks: a.recording?.totalChunks ?? 0,
        lastHeartbeatAt: a.lastHeartbeatAt,
        latestViolation: a.violations[0] ?? null,
        integrityReview: a.integrityReview,
      })),
    };
  }

  async reviewIntegrity(
    reviewId: string,
    dto: ReviewIntegrityDto,
    actorUserId: string,
  ) {
    const updated = await this.prisma.scholarshipExamIntegrityReview.update({
      where: { id: reviewId },
      data: {
        status: dto.status,
        reviewNote: dto.reviewNote?.trim() || null,
        reviewedByUserId: actorUserId,
        reviewedAt: new Date(),
      },
      include: { attempt: true },
    });

    if (dto.status === 'DISQUALIFIED') {
      await this.prisma.scholarshipExamAttempt.update({
        where: { id: updated.attemptId },
        data: {
          isDisqualified: true,
          disqualificationReason:
            dto.reviewNote ?? 'Disqualified after integrity review',
        },
      });
    } else if (dto.status === 'CLEARED') {
      await this.prisma.scholarshipExamAttempt.update({
        where: { id: updated.attemptId },
        data: { isDisqualified: false },
      });
    }

    await this.logAudit({
      examId: updated.attempt.examId,
      actorUserId,
      action: `INTEGRITY_REVIEW_${dto.status}`,
      targetEntity: 'ScholarshipExamIntegrityReview',
      targetRecordId: reviewId,
    });
    return updated;
  }

  async submitAttempt(
    examId: string,
    studentUserId: string,
    dto: SubmitAttemptDto,
  ) {
    if (dto.idempotencyKey) {
      const replay = await this.prisma.scholarshipExamAttempt.findUnique({
        where: { idempotencySubmitKey: dto.idempotencyKey },
      });
      if (replay) {
        return {
          attemptId: replay.id,
          status: replay.status,
          idempotent: true,
        };
      }
    }

    const attempt = await this.prisma.scholarshipExamAttempt.findFirst({
      where: { examId, studentUserId, status: 'IN_PROGRESS' },
    });
    if (!attempt) {
      const last = await this.prisma.scholarshipExamAttempt.findFirst({
        where: { examId, studentUserId },
        orderBy: { attemptNumber: 'desc' },
      });
      if (last && last.status !== 'IN_PROGRESS') {
        return { attemptId: last.id, status: last.status, idempotent: true };
      }
      throw new AppException('No active attempt found to submit.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    this.verifyAttemptToken(attempt.sessionTokenHash, dto.sessionToken);
    const finalized = await this.finalizeAttempt(
      attempt.id,
      'SUBMITTED',
      dto.idempotencyKey,
    );
    return {
      attemptId: finalized.id,
      status: finalized.status,
      idempotent: false,
    };
  }

  async finalizeAttempt(
    attemptId: string,
    status: 'SUBMITTED' | 'AUTO_SUBMITTED',
    idempotencyKey?: string,
  ) {
    const attempt = await this.prisma.scholarshipExamAttempt.findUnique({
      where: { id: attemptId },
    });
    if (!attempt) {
      throw new AppException('Attempt not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (attempt.status !== 'IN_PROGRESS') return attempt;

    const now = new Date();
    const completionTimeSeconds = Math.max(
      1,
      Math.round(
        (Math.min(now.getTime(), attempt.deadlineAt.getTime()) -
          attempt.startedAt.getTime()) /
          1000,
      ),
    );

    const updated = await this.prisma.scholarshipExamAttempt.update({
      where: { id: attemptId },
      data: {
        status,
        submittedAt: now,
        completionTimeSeconds,
        ...(idempotencyKey ? { idempotencySubmitKey: idempotencyKey } : {}),
      },
    });

    await this.evaluationService.evaluateAttempt(attemptId);
    return updated;
  }

  // ---------------------------------------------------------------------------
  // Results & Privacy-Safe Leaderboard
  // ---------------------------------------------------------------------------

  async getStudentResult(examId: string, studentUserId: string) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        showSolutionsOnResult: true,
        totalMarks: true,
        passingMarks: true,
      },
    });
    if (!exam) {
      throw new AppException('Scholarship exam not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (exam.status !== 'RESULTS_PUBLISHED') {
      return {
        published: false,
        examTitle: exam.title,
        message:
          'Results have not been published yet. Please check back later.',
      };
    }

    const [result, winner] = await Promise.all([
      this.prisma.scholarshipExamResult.findUnique({
        where: { examId_studentUserId: { examId, studentUserId } },
        include: {
          attempt: {
            include: {
              answers: {
                include: {
                  question: {
                    include: { options: { orderBy: { sortOrder: 'asc' } } },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.scholarshipWinner.findUnique({
        where: { examId_studentUserId: { examId, studentUserId } },
        include: { claim: { include: { payouts: true } } },
      }),
    ]);

    if (!result) {
      throw new AppException('No examination result found for your account.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      published: true,
      exam: {
        id: exam.id,
        title: exam.title,
        slug: exam.slug,
        totalMarks: Number(exam.totalMarks),
        passingMarks: Number(exam.passingMarks),
      },
      result: {
        totalQuestions: result.totalQuestions,
        attemptedQuestions: result.attemptedQuestions,
        correctCount: result.correctCount,
        incorrectCount: result.incorrectCount,
        unansweredCount: result.unansweredCount,
        positiveMarks: Number(result.positiveMarks),
        negativeMarks: Number(result.negativeMarks),
        finalScore: Number(result.finalScore),
        totalMarks: Number(result.totalMarks),
        percentage: Number(result.percentage),
        accuracy: Number(result.accuracy),
        completionTimeSeconds: result.completionTimeSeconds,
        rank: result.rank,
        passed: result.passed,
        isScholarshipEligible: result.isScholarshipEligible,
      },
      winner: winner
        ? {
            id: winner.id,
            rankNumber: winner.rankNumber,
            amountInr: Number(winner.amountInr),
            claim: winner.claim
              ? {
                  id: winner.claim.id,
                  status: winner.claim.status,
                  bankAccountMasked: winner.claim.bankAccountLast4,
                  ifscMasked: winner.claim.ifscMasked,
                  upiIdMasked: winner.claim.upiIdMasked,
                  submittedAt: winner.claim.submittedAt,
                  rejectionReason: winner.claim.rejectionReason,
                  payouts: winner.claim.payouts.map((p) => ({
                    id: p.id,
                    status: p.status,
                    mode: p.mode,
                    amountInr: Number(p.amountInr),
                    transactionRef: p.transactionRef,
                    receiptNumber: p.receiptNumber,
                    processedAt: p.processedAt,
                  })),
                }
              : null,
          }
        : null,
      questionAnalysis: exam.showSolutionsOnResult
        ? result.attempt.answers.map((a) => ({
            questionText: a.question.questionText,
            questionType: a.question.questionType,
            isCorrect: a.isCorrect,
            marksAwarded: Number(a.marksAwarded ?? 0),
            explanation: a.question.explanation,
          }))
        : null,
    };
  }

  async getPublicLeaderboard(examId: string) {
    const exam = await this.prisma.scholarshipExam.findUnique({
      where: { id: examId },
      select: {
        id: true,
        status: true,
        leaderboardVisibility: true,
        firstPrizeAmountInr: true,
        secondPrizeAmountInr: true,
      },
    });
    if (
      !exam ||
      exam.status !== 'RESULTS_PUBLISHED' ||
      exam.leaderboardVisibility === 'HIDDEN'
    ) {
      return { visibility: 'HIDDEN', entries: [] };
    }

    const whereClause: Prisma.ScholarshipExamResultWhereInput = {
      examId,
      rank: { not: null },
      ...(exam.leaderboardVisibility === 'WINNERS_ONLY'
        ? { rank: { in: [1, 2] } }
        : {}),
    };

    const results = await this.prisma.scholarshipExamResult.findMany({
      where: whereClause,
      orderBy: { rank: 'asc' },
      take: 100,
      include: {
        student: {
          select: { userProfile: { select: { fullName: true } } },
        },
        winner: { select: { rankNumber: true, amountInr: true } },
      },
    });

    // Privacy-safe: never exposes email, mobile, or bank details
    return {
      visibility: exam.leaderboardVisibility,
      entries: results.map((r) => ({
        rank: r.rank,
        displayName: r.student.userProfile?.fullName ?? 'Participant',
        score: Number(r.finalScore),
        totalMarks: Number(r.totalMarks),
        percentage: Number(r.percentage),
        prizeInr: r.winner ? Number(r.winner.amountInr) : 0,
        isWinner: Boolean(r.winner),
      })),
    };
  }

  // ---------------------------------------------------------------------------
  // Admin Monitoring, Violations, Excel Report Export
  // ---------------------------------------------------------------------------

  async getExamParticipantsAndAttempts(examId: string) {
    const [registrations, attempts, violations, results, winners] =
      await Promise.all([
        this.prisma.scholarshipExamRegistration.findMany({
          where: { examId },
          orderBy: { registeredAt: 'desc' },
          include: {
            student: {
              select: {
                id: true,
                email: true,
                mobileNumber: true,
                userProfile: { select: { fullName: true } },
              },
            },
          },
        }),
        this.prisma.scholarshipExamAttempt.findMany({
          where: { examId },
          orderBy: { startedAt: 'desc' },
          include: {
            student: {
              select: { id: true, userProfile: { select: { fullName: true } } },
            },
            answers: {
              where: { isEvaluated: false },
              include: {
                question: {
                  select: {
                    questionText: true,
                    marks: true,
                    questionType: true,
                  },
                },
              },
            },
          },
        }),
        this.prisma.scholarshipExamViolation.findMany({
          where: { attempt: { examId } },
          orderBy: { occurredAt: 'desc' },
          include: {
            attempt: {
              include: {
                student: {
                  select: { userProfile: { select: { fullName: true } } },
                },
              },
            },
          },
        }),
        this.prisma.scholarshipExamResult.findMany({
          where: { examId },
          orderBy: [{ rank: 'asc' }, { finalScore: 'desc' }],
          include: {
            student: {
              select: { userProfile: { select: { fullName: true } } },
            },
          },
        }),
        this.prisma.scholarshipWinner.findMany({
          where: { examId },
          orderBy: { rankNumber: 'asc' },
          include: {
            student: {
              select: {
                id: true,
                email: true,
                userProfile: { select: { fullName: true } },
              },
            },
            claim: true,
          },
        }),
      ]);

    return { registrations, attempts, violations, results, winners };
  }

  async reviewViolation(
    violationId: string,
    dto: ReviewViolationDto,
    actorUserId: string,
  ) {
    const v = await this.prisma.scholarshipExamViolation.update({
      where: { id: violationId },
      data: {
        reviewDecision: dto.decision,
        reviewNote: dto.note?.trim() || null,
        reviewedById: actorUserId,
        reviewedAt: new Date(),
      },
      include: { attempt: true },
    });

    if (dto.decision === 'DISQUALIFY') {
      await this.prisma.scholarshipExamAttempt.update({
        where: { id: v.attemptId },
        data: {
          status: 'DISQUALIFIED',
          isDisqualified: true,
          disqualificationReason:
            dto.note?.trim() || 'Confirmed integrity violation',
        },
      });
    }

    await this.logAudit({
      examId: v.attempt.examId,
      actorUserId,
      action: `VIOLATION_${dto.decision}`,
      targetEntity: 'ScholarshipExamViolation',
      targetRecordId: violationId,
    });
    return v;
  }

  async approveWinners(examId: string, actorUserId: string) {
    await this.prisma.scholarshipWinner.updateMany({
      where: { examId, isDisqualified: false },
      data: {
        isApproved: true,
        approvedByUserId: actorUserId,
        approvedAt: new Date(),
      },
    });
    await this.logAudit({
      examId,
      actorUserId,
      action: 'WINNERS_APPROVED',
      targetEntity: 'ScholarshipExam',
      targetRecordId: examId,
    });
    return { approved: true };
  }

  async exportExamReportExcel(examId: string): Promise<Buffer> {
    const data = await this.getExamParticipantsAndAttempts(examId);
    const rows = data.results.map((r) => ({
      Rank: r.rank ?? 'Pending',
      StudentName: r.student.userProfile?.fullName ?? 'Student',
      Attempted: r.attemptedQuestions,
      Correct: r.correctCount,
      Incorrect: r.incorrectCount,
      Unanswered: r.unansweredCount,
      PositiveMarks: Number(r.positiveMarks),
      NegativeMarks: Number(r.negativeMarks),
      FinalScore: Number(r.finalScore),
      TotalMarks: Number(r.totalMarks),
      Percentage: Number(r.percentage),
      Accuracy: Number(r.accuracy),
      CompletionTimeSec: r.completionTimeSeconds,
      Passed: r.passed ? 'PASS' : 'FAIL',
      TieFlagged: r.isTieFlagged ? 'YES' : 'NO',
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Results');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }
}
