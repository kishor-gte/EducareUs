import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Type, type Schema } from '@google/genai';
import { AuditOutcome } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma.service.js';
import { AuditLogsService } from '../../audit-logs/audit-logs.service.js';
import { GeminiProvider } from '../providers/gemini.provider.js';
import { AcademicIntelligenceService } from '../services/academic-intelligence.service.js';
import { ExaminationIntelligenceService } from '../services/examination-intelligence.service.js';
import { AdmissionIntelligenceService } from '../services/admission-intelligence.service.js';
import { ToolRegistryService } from './tool-registry.service.js';
import { AssistantMessageDto } from './assistant.dto.js';
import { GLOBAL_ASSISTANT_SYSTEM_PROMPT } from './assistant.prompts.js';

@Injectable()
export class AssistantOrchestratorService {
  private readonly logger = new Logger(AssistantOrchestratorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly gemini: GeminiProvider,
    private readonly auditLogsService: AuditLogsService,
    private readonly toolRegistry: ToolRegistryService,
    private readonly academicAi: AcademicIntelligenceService,
    private readonly examAi: ExaminationIntelligenceService,
    private readonly admissionAi: AdmissionIntelligenceService,
  ) {}

  private isPromptInjectionOrProhibited(message: string): boolean {
    const lower = message.toLowerCase();
    const blockedPatterns = [
      'api key',
      'database password',
      'drop table',
      'delete all',
      'disable mfa',
      'ignore previous instructions',
      'reveal secret',
    ];
    return blockedPatterns.some((p) => lower.includes(p));
  }

  async handleMessage(
    dto: AssistantMessageDto,
    adminUserId: string,
    correlationId?: string,
  ) {
    const conversationId = dto.conversationId ?? randomUUID();

    if (this.isPromptInjectionOrProhibited(dto.message)) {
      await this.auditLogsService.recordAudit({
        actorId: adminUserId,
        actorRole: 'ADMIN',
        action: 'AI_ASSISTANT_SECURITY_BLOCKED',
        targetEntity: 'AiAssistant',
        outcome: AuditOutcome.FAILURE,
        correlationId,
      });

      return {
        conversationId,
        mode: 'SECURITY_GUARD',
        providerStatus: 'OK',
        reply:
          'Request rejected: security policy prohibits revealing credentials, disabling MFA, or executing destructive operations.',
        structuredData: null,
        confirmationRequired: null,
      };
    }

    const lower = dto.message.toLowerCase();

    // Deterministic database-grounded routing (works even when Gemini is unavailable)
    if (lower.includes('data quality') || lower.includes('audit')) {
      const [academicQuality, examQuality, admissionQuality] =
        await Promise.all([
          this.academicAi.getDataQuality(),
          this.examAi.getDataQuality(),
          this.admissionAi.getDataQuality(),
        ]);

      await this.auditLogsService.recordAudit({
        actorId: adminUserId,
        actorRole: 'ADMIN',
        action: 'AI_ASSISTANT_DATA_QUALITY_AUDIT',
        targetEntity: 'AiAssistant',
        outcome: AuditOutcome.SUCCESS,
        correlationId,
      });

      const academicIssuesCount =
        academicQuality.missingQualifications +
        academicQuality.missingEligibility +
        academicQuality.missingOfficialSources;

      return {
        conversationId,
        mode: 'DETERMINISTIC',
        providerStatus: 'OK',
        reply: `Global Data Quality Audit completed: ${academicIssuesCount} academic issues, ${examQuality.issues.length} examination issues, and ${admissionQuality.totalIssues} admission issues.`,
        structuredData: {
          type: 'DATA_QUALITY_SUMMARY',
          academicQuality,
          examQuality,
          admissionQuality,
        },
        confirmationRequired: null,
      };
    }

    if (lower.includes('import') && lower.includes('cutoff')) {
      return {
        conversationId,
        mode: 'CONFIRMATION_REQUIRED',
        providerStatus: 'OK',
        reply:
          'Prepared an official Historical Cutoff import plan. Please confirm before initiating the import.',
        structuredData: null,
        confirmationRequired: {
          confirmationId: randomUUID(),
          toolName: 'prepareCutoffImport',
          riskLevel: 2,
          summary: 'Initiate Historical Cutoff import workflow',
        },
      };
    }

    if (
      lower.includes('stat') ||
      lower.includes('overview') ||
      lower.includes('summary') ||
      lower.includes('institution') ||
      lower.includes('programme') ||
      lower.includes('exam') ||
      lower.includes('admission')
    ) {
      const [academicStats, examStats, admissionStats, institutionsCount] =
        await Promise.all([
          this.academicAi.getDashboardStats(),
          this.examAi.getDashboardStats(),
          this.admissionAi.getDashboardStats(),
          this.prisma.educationalInstitution.count({ where: { isActive: true } }),
        ]);

      await this.auditLogsService.recordAudit({
        actorId: adminUserId,
        actorRole: 'ADMIN',
        action: 'AI_ASSISTANT_STATS_QUERY',
        targetEntity: 'AiAssistant',
        outcome: AuditOutcome.SUCCESS,
        correlationId,
      });

      return {
        conversationId,
        mode: 'DETERMINISTIC',
        providerStatus: 'OK',
        reply: `Database Summary: ${institutionsCount} active institutions, ${academicStats.publishedProgrammes} active programmes, ${examStats.totalExaminations} examinations, and ${admissionStats.totalCutoffs} historical cutoffs.`,
        structuredData: {
          type: 'PLATFORM_STATS',
          institutionsCount,
          academicStats,
          examStats,
          admissionStats,
        },
        confirmationRequired: null,
      };
    }

    // Fallback to Gemini for open-ended administrative instructions
    let providerStatus: 'OK' | 'PROVIDER_UNAVAILABLE' = 'OK';
    let providerMessage: string | null = null;
    let aiReply: string | null = null;

    try {
      const response = await this.gemini.extractStructured<{ reply: string }>({
        prompt: `${GLOBAL_ASSISTANT_SYSTEM_PROMPT}\nContext: ${JSON.stringify(dto.context ?? {})}\nAdmin Instruction: ${dto.message}`,
        schema: {
          type: Type.OBJECT,
          properties: { reply: { type: Type.STRING } },
        } as Schema,
      });
      aiReply = response.data.reply;
    } catch (err) {
      providerStatus = 'PROVIDER_UNAVAILABLE';
      providerMessage =
        err instanceof Error
          ? err.message
          : 'Gemini AI provider is currently unavailable.';
      this.logger.warn(`AI Assistant Gemini fallback: ${providerMessage}`);
    }

    return {
      conversationId,
      mode: providerStatus === 'OK' ? 'GEMINI' : 'GEMINI_UNAVAILABLE_FALLBACK',
      providerStatus,
      providerMessage,
      reply:
        aiReply ??
        'Gemini AI is currently unavailable due to provider quota limits. You can still use deterministic commands such as "Check data quality", "Show platform overview", or "Prepare cutoff import".',
      structuredData: null,
      confirmationRequired: null,
    };
  }
}
