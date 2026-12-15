import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Type, type Schema } from '@google/genai';
import { AuditOutcome } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma.service.js';
import { AuditLogsService } from '../../audit-logs/audit-logs.service.js';
import { GeminiProvider } from '../providers/gemini.provider.js';
import {
  DiscoverExaminationDto,
  BulkDiscoverExaminationsDto,
} from '../dto/examination-ai.dto.js';
import {
  EXAMINATION_DISCOVERY_PROMPT,
  EXAMINATION_BULK_DISCOVERY_PROMPT,
} from '../prompts/examination.prompts.js';

@Injectable()
export class ExaminationIntelligenceService {
  private readonly logger = new Logger(ExaminationIntelligenceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiProvider,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getDashboardStats() {
    const [
      totalExaminations,
      activeExaminations,
      publishedExaminations,
      sessionsCount,
      schedulesCount,
      missingWebsiteCount,
      unverifiedCount,
    ] = await Promise.all([
      this.prisma.examination.count(),
      this.prisma.examination.count({ where: { isActive: true } }),
      this.prisma.examination.count({
        where: { isActive: true, publicationStatus: 'PUBLISHED' },
      }),
      this.prisma.examinationSession.count(),
      this.prisma.examinationSchedule.count(),
      this.prisma.examination.count({
        where: { isActive: true, officialUrl: null },
      }),
      this.prisma.examination.count({
        where: { isActive: true, verificationStatus: 'UNVERIFIED' },
      }),
    ]);

    return {
      totalExaminations,
      activeExaminations,
      publishedExaminations,
      sessionsCount,
      schedulesCount,
      missingWebsiteCount,
      unverifiedCount,
    };
  }

  async discoverSingleExamination(
    dto: DiscoverExaminationDto,
    adminUserId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.examination.findMany({
      where: {
        OR: [
          { name: { contains: dto.examinationName, mode: 'insensitive' } },
          { shortName: { contains: dto.examinationName, mode: 'insensitive' } },
        ],
      },
      take: 5,
    });

    let aiProposal: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const response = await this.gemini.extractStructured<
        Record<string, unknown>
      >({
        prompt: `${EXAMINATION_DISCOVERY_PROMPT}\nExamination: ${dto.examinationName}\nCountry: ${dto.country}\nState: ${dto.state ?? 'N/A'}\nAcademic Year: ${dto.academicYear ?? 'N/A'}\nOfficial URL: ${dto.officialUrl ?? 'Not provided'}`,
        schema: { type: Type.OBJECT } as Schema,
      });
      aiProposal = response.data;
    } catch (err) {
      providerStatus = 'PROVIDER_UNAVAILABLE';
      providerMessage =
        err instanceof Error
          ? err.message
          : 'Gemini AI provider is currently unavailable.';
      this.logger.warn(
        `AI single examination discovery fallback: ${providerMessage}`,
      );
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'EXAMINATION_AI_DISCOVER',
      targetEntity: 'Examination',
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
    });

    return {
      query: dto,
      existingMatches: existing,
      providerStatus,
      providerMessage,
      aiProposal,
    };
  }

  async bulkDiscoverExaminations(
    dto: BulkDiscoverExaminationsDto,
    adminUserId: string,
    correlationId?: string,
  ) {
    let items: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const response = await this.gemini.extractStructured<
        Record<string, unknown>
      >({
        prompt: `${EXAMINATION_BULK_DISCOVERY_PROMPT}\nCountry: ${dto.country}\nState: ${dto.state ?? 'All'}\nCategory: ${dto.categoryName ?? 'All'}\nAcademic Year: ${dto.academicYear ?? 'Current'}\nMax: ${dto.maxCount ?? 10}`,
        schema: { type: Type.OBJECT } as Schema,
      });
      items = response.data;
    } catch (err) {
      providerStatus = 'PROVIDER_UNAVAILABLE';
      providerMessage =
        err instanceof Error
          ? err.message
          : 'Gemini AI provider is currently unavailable.';
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'EXAMINATION_AI_BULK_DISCOVER',
      targetEntity: 'Examination',
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
    });

    return {
      providerStatus,
      providerMessage,
      items,
    };
  }

  async getCalendarEvents(_examinationId?: string) {
    return this.prisma.examinationSchedule.findMany({
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
  }

  async getDataQuality() {
    const exams = await this.prisma.examination.findMany({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        officialUrl: true,
        description: true,
        verificationStatus: true,
      },
      take: 100,
    });

    const issues = exams
      .map((e) => {
        const missingFields: string[] = [];
        if (!e.officialUrl) missingFields.push('officialUrl');
        if (!e.description) missingFields.push('description');
        if (e.verificationStatus === 'UNVERIFIED') {
          missingFields.push('verificationStatus');
        }
        return {
          examinationId: e.id,
          code: e.code,
          name: e.name,
          missingFields,
        };
      })
      .filter((item) => item.missingFields.length > 0);

    return {
      totalChecked: exams.length,
      issues,
    };
  }

  async scanDuplicates() {
    const exams = await this.prisma.examination.findMany({
      where: { isActive: true },
      select: { id: true, code: true, name: true, shortName: true },
    });

    const groupsMap = new Map<
      string,
      Array<{ id: string; code: string; name: string }>
    >();

    for (const e of exams) {
      const normalized = e.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const list = groupsMap.get(normalized) ?? [];
      list.push({ id: e.id, code: e.code, name: e.name });
      groupsMap.set(normalized, list);
    }

    const groups = Array.from(groupsMap.entries())
      .filter(([, list]) => list.length > 1)
      .map(([normalizedName, examinations]) => ({
        normalizedName,
        examinations,
      }));

    return { groups };
  }

  async getExaminationDetail(id: string) {
    const exam = await this.prisma.examination.findUnique({
      where: { id },
      include: {
        category: true,
        authority: true,
        country: true,
        state: true,
        sessions: {
          include: { schedules: true },
          orderBy: { createdAt: 'desc' },
        },
        eligibilities: true,
        patterns: true,
        syllabi: true,
        programmeMappings: { include: { programme: true } },
        institutionMappings: { include: { institution: true } },
      },
    });
    if (!exam) {
      throw new NotFoundException('Examination not found');
    }
    return exam;
  }

  async runExaminationAiAction(
    id: string,
    actionType: 'ENRICH' | 'VERIFY' | 'FETCH_UPDATES' | 'SYLLABUS',
    adminUserId: string,
    correlationId?: string,
  ) {
    const exam = await this.prisma.examination.findUnique({ where: { id } });
    if (!exam) {
      throw new NotFoundException('Examination not found');
    }

    let result: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const res = await this.gemini.extractStructured<Record<string, unknown>>(
        {
          prompt: `${EXAMINATION_DISCOVERY_PROMPT}\nTask: ${actionType}\nExamination: ${exam.name} (${exam.code})`,
          schema: { type: Type.OBJECT } as Schema,
        },
      );
      result = res.data;
    } catch (err) {
      providerStatus = 'PROVIDER_UNAVAILABLE';
      providerMessage =
        err instanceof Error
          ? err.message
          : 'Gemini AI provider is currently unavailable.';
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: `EXAMINATION_AI_${actionType}`,
      targetEntity: 'Examination',
      targetRecordId: id,
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
    });

    return {
      examinationId: id,
      actionType,
      providerStatus,
      providerMessage,
      result,
    };
  }

  async updateExaminationPublication(
    id: string,
    publish: boolean,
    adminUserId: string,
    correlationId?: string,
  ) {
    const exam = await this.prisma.examination.findUnique({ where: { id } });
    if (!exam) {
      throw new NotFoundException('Examination not found');
    }
    const updated = await this.prisma.examination.update({
      where: { id },
      data: {
        publicationStatus: publish ? 'PUBLISHED' : 'DRAFT',
        verificationStatus: publish ? 'VERIFIED' : exam.verificationStatus,
        lastVerifiedAt: publish ? new Date() : exam.lastVerifiedAt,
      },
    });
    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: publish
        ? 'EXAMINATION_PUBLISHED'
        : 'EXAMINATION_UNPUBLISHED',
      targetEntity: 'Examination',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });
    return updated;
  }
}
