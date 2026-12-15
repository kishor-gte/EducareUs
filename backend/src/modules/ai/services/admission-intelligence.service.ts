import { Injectable, Logger } from '@nestjs/common';
import { Type, type Schema } from '@google/genai';
import { AuditOutcome } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma.service.js';
import { AuditLogsService } from '../../audit-logs/audit-logs.service.js';
import { GeminiProvider } from '../providers/gemini.provider.js';
import {
  DiscoverAdmissionDto,
  AnalyzeAdmissionTrendsDto,
} from '../dto/admission-ai.dto.js';
import {
  ADMISSION_DISCOVERY_PROMPT,
  ADMISSION_ANALYTICS_SUMMARY_PROMPT,
} from '../prompts/admission.prompts.js';

@Injectable()
export class AdmissionIntelligenceService {
  private readonly logger = new Logger(AdmissionIntelligenceService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiProvider,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getDashboardStats() {
    const [
      totalCutoffs,
      totalSeatMatrices,
      admissionAuthorities,
      activeCycles,
      counsellingRounds,
      feeStructures,
      pendingReviewRows,
    ] = await Promise.all([
      this.prisma.historicalCutoff.count(),
      this.prisma.seatMatrix.count(),
      this.prisma.admissionAuthority.count({ where: { isActive: true } }),
      this.prisma.admissionCycle.count({ where: { isActive: true } }),
      this.prisma.counsellingRound.count(),
      this.prisma.feeStructure.count(),
      this.prisma.importRow.count(),
    ]);

    return {
      totalCutoffs,
      totalSeatMatrices,
      admissionAuthorities,
      activeCycles,
      counsellingRounds,
      feeStructures,
      pendingReviewRows,
    };
  }

  async discoverAdmissionData(
    dto: DiscoverAdmissionDto,
    adminUserId: string,
    correlationId?: string,
  ) {
    let aiProposal: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const response = await this.gemini.extractStructured<
        Record<string, unknown>
      >({
        prompt: `${ADMISSION_DISCOVERY_PROMPT}\nExamination: ${dto.examinationName}\nAcademic Year: ${dto.academicYear}\nImport Type: ${dto.importType ?? 'Historical Cutoffs'}\nCountry: ${dto.country ?? 'India'}\nState: ${dto.state ?? 'All India'}\nOfficial URL: ${dto.officialUrl ?? 'Not provided'}`,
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
        `AI admission discovery fallback: ${providerMessage}`,
      );
    }

    await this.auditLogsService.recordAudit({
      actorId: adminUserId,
      actorRole: 'ADMIN',
      action: 'ADMISSION_AI_DISCOVER',
      targetEntity: 'HistoricalCutoff',
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
    });

    return {
      query: dto,
      providerStatus,
      providerMessage,
      aiProposal,
    };
  }

  async getCutoffTrends(dto: AnalyzeAdmissionTrendsDto) {
    const cutoffs = await this.prisma.historicalCutoff.findMany({
      where: {
        ...(dto.examinationId ? { examinationId: dto.examinationId } : {}),
        ...(dto.academicSessionId
          ? { academicSessionId: dto.academicSessionId }
          : {}),
      },
      select: {
        id: true,
        openingRank: true,
        closingRank: true,
        academicSessionId: true,
        examinationId: true,
      },
      take: 200,
    });

    const closingRanks = cutoffs
      .map((c) => c.closingRank)
      .filter((r): r is number => typeof r === 'number' && r > 0);

    const minClosingRank =
      closingRanks.length > 0 ? Math.min(...closingRanks) : null;
    const maxClosingRank =
      closingRanks.length > 0 ? Math.max(...closingRanks) : null;

    const sorted = [...closingRanks].sort((a, b) => a - b);
    const medianClosingRank =
      sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : null;

    return {
      observations: cutoffs.length,
      minClosingRank,
      maxClosingRank,
      medianClosingRank,
    };
  }

  async getDataCoverage() {
    const [cutoffsCount, seatMatricesCount, feeStructuresCount] =
      await Promise.all([
        this.prisma.historicalCutoff.count(),
        this.prisma.seatMatrix.count(),
        this.prisma.feeStructure.count(),
      ]);

    return {
      cutoffsCount,
      seatMatricesCount,
      feeStructuresCount,
    };
  }

  async getDataQuality() {
    const [missingSourceCutoffs, zeroSeatMatrices] = await Promise.all([
      this.prisma.historicalCutoff.count({
        where: { sourceUrl: null },
      }),
      this.prisma.seatMatrix.count({
        where: { totalApprovedSeats: { lte: 0 } },
      }),
    ]);

    return {
      missingSourceCutoffs,
      zeroSeatMatrices,
      totalIssues: missingSourceCutoffs + zeroSeatMatrices,
    };
  }

  async summarizeAnalyticsWithAi(
    dto: AnalyzeAdmissionTrendsDto,
    adminUserId: string,
    correlationId?: string,
  ) {
    const trends = await this.getCutoffTrends(dto);
    let summary: Record<string, unknown> | null = null;
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;

    try {
      const response = await this.gemini.extractStructured<
        Record<string, unknown>
      >({
        prompt: `${ADMISSION_ANALYTICS_SUMMARY_PROMPT}\nStats: ${JSON.stringify(trends)}`,
        schema: { type: Type.OBJECT } as Schema,
      });
      summary = response.data;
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
      action: 'ADMISSION_AI_ANALYTICS_SUMMARY',
      targetEntity: 'HistoricalCutoff',
      outcome:
        providerStatus === 'OK' ? AuditOutcome.SUCCESS : AuditOutcome.FAILURE,
      correlationId,
    });

    return {
      trends,
      providerStatus,
      providerMessage,
      summary,
    };
  }
}
