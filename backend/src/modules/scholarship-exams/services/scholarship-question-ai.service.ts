import { Type, type Schema } from '@google/genai';
import { HttpStatus, Injectable } from '@nestjs/common';
import * as XLSX from 'xlsx';
import { AppException, ErrorCode } from '../../../common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { GeminiProvider } from '../../ai/providers/gemini.provider';
import {
  ScholarshipDifficultyLevel,
  ScholarshipQuestionType,
} from '../../../generated/prisma/client';
import type { GenerateAiQuestionsDto } from '../dto/scholarship-exams.dto';
import { computeQuestionHash } from '../scholarship-exams.constants';

interface GeneratedQuestionItem {
  questionText: string;
  options: Array<{ label: string; optionText: string; isCorrect: boolean }>;
  explanation: string;
  numericAnswer?: number;
}

const GENERATED_QUESTIONS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          questionText: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                optionText: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
              },
              required: ['label', 'optionText', 'isCorrect'],
            },
          },
          explanation: { type: Type.STRING },
          numericAnswer: { type: Type.NUMBER },
        },
        required: ['questionText', 'explanation'],
      },
    },
  },
  required: ['questions'],
};

@Injectable()
export class ScholarshipQuestionAiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly geminiProvider: GeminiProvider,
  ) {}

  async generateQuestionsForExam(
    examId: string,
    dto: GenerateAiQuestionsDto,
    actorUserId: string,
  ) {
    if (!this.geminiProvider.isConfigured()) {
      throw new AppException(
        'Gemini AI is not configured on this server. Add questions manually or via Excel import.',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    const qType = dto.questionType ?? ScholarshipQuestionType.MCQ_SINGLE;
    const prompt = [
      `Generate exactly ${dto.count} high-quality, original scholarship examination questions.`,
      `Category: ${dto.categoryName}`,
      dto.subjectName ? `Subject: ${dto.subjectName}` : '',
      dto.topicName ? `Topic: ${dto.topicName}` : '',
      `Difficulty: ${dto.difficultyLevel}`,
      `Question Type: ${qType}`,
      qType === 'TRUE_FALSE'
        ? 'Each question must have exactly 2 options: A=True, B=False, with exactly one marked isCorrect=true.'
        : qType === 'MCQ_SINGLE'
          ? 'Each question must have exactly 4 options (A, B, C, D) with exactly one marked isCorrect=true.'
          : qType === 'MCQ_MULTI'
            ? 'Each question must have 4 options (A, B, C, D) with at least 2 marked isCorrect=true.'
            : qType === 'NUMERICAL'
              ? 'Provide numericAnswer for each question and leave options empty.'
              : 'Provide a clear model explanation and leave options empty.',
      'Include a concise, accurate explanation for every question. Strictly stay on the requested topic and difficulty.',
    ]
      .filter(Boolean)
      .join('\n');

    const res = await this.geminiProvider.extractStructured<{
      questions: GeneratedQuestionItem[];
    }>({
      prompt,
      schema: GENERATED_QUESTIONS_SCHEMA,
      temperature: 0.4,
    });

    const items = Array.isArray(res.data?.questions) ? res.data.questions : [];
    const createdIds: string[] = [];

    const maxSort = await this.prisma.scholarshipExamQuestion.aggregate({
      where: { examId },
      _max: { sortOrder: true },
    });
    let nextOrder = (maxSort._max.sortOrder ?? -1) + 1;

    for (const item of items.slice(0, dto.count)) {
      const text = item.questionText?.trim();
      if (!text) continue;
      const hash = computeQuestionHash(text, qType);
      const duplicate = await this.prisma.scholarshipExamQuestion.findFirst({
        where: { examId, contentHash: hash },
        select: { id: true },
      });
      if (duplicate) continue;

      const created = await this.prisma.scholarshipExamQuestion.create({
        data: {
          examId,
          categoryName: dto.categoryName,
          subjectName: dto.subjectName ?? null,
          topicName: dto.topicName ?? null,
          questionType: qType,
          questionText: text,
          correctAnswerJson:
            qType === 'NUMERICAL' && item.numericAnswer !== undefined
              ? { value: item.numericAnswer, tolerance: 0.01 }
              : undefined,
          explanation: item.explanation?.trim() || null,
          marks: dto.marks ?? 1,
          negativeMarks: dto.negativeMarks ?? 0,
          difficultyLevel: dto.difficultyLevel,
          isAiGenerated: true,
          aiApproved: false, // Admin must review & approve before publishing
          contentHash: hash,
          sortOrder: nextOrder++,
          createdByUserId: actorUserId,
          options: {
            create: (item.options ?? []).map((opt, idx) => ({
              label: opt.label || String.fromCharCode(65 + idx),
              optionText: opt.optionText,
              isCorrect: Boolean(opt.isCorrect),
              sortOrder: idx,
            })),
          },
        },
        include: { options: true },
      });
      createdIds.push(created.id);
    }

    // Recalculate exam totals so student/public cards always show real question count & marks
    const agg = await this.prisma.scholarshipExamQuestion.aggregate({
      where: { examId },
      _count: { id: true },
      _sum: { marks: true },
    });
    await this.prisma.scholarshipExam.update({
      where: { id: examId },
      data: {
        totalQuestions: agg._count.id,
        totalMarks: agg._sum.marks ?? 0,
      },
    });

    await this.prisma.scholarshipExamAuditLog.create({
      data: {
        examId,
        actorUserId,
        action: 'AI_QUESTIONS_GENERATED',
        targetEntity: 'ScholarshipExamQuestion',
        metadataJson: {
          requested: dto.count,
          created: createdIds.length,
          model: res.model,
          category: dto.categoryName,
          difficulty: dto.difficultyLevel,
        },
      },
    });

    return {
      createdCount: createdIds.length,
      questionIds: createdIds,
      model: res.model,
      requiresApproval: true,
    };
  }

  buildExcelTemplateBuffer(): Buffer {
    const sampleRows = [
      {
        questionType: 'MCQ_SINGLE',
        questionText: 'What is the value of 15% of 200?',
        optionA: '20',
        optionB: '25',
        optionC: '30',
        optionD: '35',
        correctOption: 'C',
        numericAnswer: '',
        explanation: '15% of 200 = (15 / 100) × 200 = 30.',
        marks: 2,
        negativeMarks: 0.5,
        difficultyLevel: 'EASY',
        subjectName: 'Quantitative Aptitude',
        topicName: 'Percentages',
      },
      {
        questionType: 'TRUE_FALSE',
        questionText:
          'The Constitution of India came into effect on 26 January 1950.',
        optionA: 'True',
        optionB: 'False',
        optionC: '',
        optionD: '',
        correctOption: 'A',
        numericAnswer: '',
        explanation: 'It came into effect on 26 January 1950 (Republic Day).',
        marks: 1,
        negativeMarks: 0,
        difficultyLevel: 'EASY',
        subjectName: 'General Knowledge',
        topicName: 'Indian Polity',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sampleRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }

  parseExcelQuestionsBuffer(buffer: Buffer) {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) {
      throw new AppException('Uploaded Excel file has no sheets.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      wb.Sheets[firstSheet],
      { defval: '' },
    );

    const parsed: Array<{
      rowNumber: number;
      valid: boolean;
      error?: string;
      question?: {
        questionType: ScholarshipQuestionType;
        questionText: string;
        explanation: string;
        marks: number;
        negativeMarks: number;
        difficultyLevel: ScholarshipDifficultyLevel;
        subjectName: string;
        topicName: string;
        correctAnswerJson?: { value: number; tolerance: number };
        options: Array<{
          label: string;
          optionText: string;
          isCorrect: boolean;
        }>;
      };
    }> = [];

    const cellToString = (value: unknown, fallback = ''): string => {
      if (value === null || value === undefined) return fallback;
      if (
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        return String(value).trim();
      }
      return fallback;
    };

    rawRows.forEach((row, idx) => {
      const rowNumber = idx + 2;
      const qText = cellToString(row.questionText);
      const qTypeRaw = cellToString(
        row.questionType,
        'MCQ_SINGLE',
      ).toUpperCase();
      const diffRaw = cellToString(row.difficultyLevel, 'MEDIUM').toUpperCase();

      if (!qText || qText.length < 3) {
        parsed.push({
          rowNumber,
          valid: false,
          error: 'questionText is required (min 3 chars).',
        });
        return;
      }

      const validTypes = Object.values(ScholarshipQuestionType) as string[];
      const questionType = validTypes.includes(qTypeRaw)
        ? (qTypeRaw as ScholarshipQuestionType)
        : ScholarshipQuestionType.MCQ_SINGLE;

      const validDiffs = Object.values(ScholarshipDifficultyLevel) as string[];
      const difficultyLevel = validDiffs.includes(diffRaw)
        ? (diffRaw as ScholarshipDifficultyLevel)
        : ScholarshipDifficultyLevel.MEDIUM;

      const correctLabels = cellToString(row.correctOption)
        .toUpperCase()
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const options: Array<{
        label: string;
        optionText: string;
        isCorrect: boolean;
      }> = [];
      for (const label of ['A', 'B', 'C', 'D']) {
        const val = cellToString(row[`option${label}`]);
        if (val) {
          options.push({
            label,
            optionText: val,
            isCorrect: correctLabels.includes(label),
          });
        }
      }

      const numRaw = cellToString(row.numericAnswer);
      const numericVal = numRaw !== '' ? Number(numRaw) : NaN;

      parsed.push({
        rowNumber,
        valid: true,
        question: {
          questionType,
          questionText: qText,
          explanation: cellToString(row.explanation),
          marks: Math.max(0.25, Number(row.marks) || 1),
          negativeMarks: Math.max(0, Number(row.negativeMarks) || 0),
          difficultyLevel,
          subjectName: cellToString(row.subjectName),
          topicName: cellToString(row.topicName),
          correctAnswerJson: Number.isFinite(numericVal)
            ? { value: numericVal, tolerance: 0.01 }
            : undefined,
          options,
        },
      });
    });

    return {
      totalRows: parsed.length,
      validCount: parsed.filter((r) => r.valid).length,
      invalidCount: parsed.filter((r) => !r.valid).length,
      rows: parsed,
    };
  }
}
