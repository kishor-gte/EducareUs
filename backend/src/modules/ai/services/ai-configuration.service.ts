import { InjectQueue } from '@nestjs/bullmq';
import { Inject, Injectable } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { Queue } from 'bullmq';
import { aiConfig } from '../../../config/ai.config';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { GeminiProvider } from '../providers/gemini.provider';
import { AiUsageService } from './ai-usage.service';

export const AI_IMPORT_QUEUE_NAME = 'ai-import-jobs';

@Injectable()
export class AiConfigurationService {
  constructor(
    @Inject(aiConfig.KEY)
    private readonly cfg: ConfigType<typeof aiConfig>,
    private readonly geminiProvider: GeminiProvider,
    private readonly usageService: AiUsageService,
    private readonly prisma: PrismaService,
    @InjectQueue(AI_IMPORT_QUEUE_NAME)
    private readonly aiImportQueue: Queue,
  ) {}

  async getStatus() {
    const [usage, runningJobs, queuedJobs, failedJobs, lastImport] =
      await Promise.all([
        this.usageService.getUsageSummary(),
        this.prisma.aiImportJob.count({ where: { status: 'PROCESSING' } }),
        this.prisma.aiImportJob.count({ where: { status: 'QUEUED' } }),
        this.prisma.aiImportJob.count({ where: { status: 'FAILED' } }),
        this.prisma.importBatch.findFirst({
          where: { publishedAt: { not: null } },
          orderBy: { publishedAt: 'desc' },
          select: { batchCode: true, publishedAt: true, importType: true },
        }),
      ]);

    let queueCounts: Record<string, number> = {};
    let queueConnected = true;
    try {
      queueCounts = await this.aiImportQueue.getJobCounts(
        'waiting',
        'active',
        'completed',
        'failed',
        'delayed',
      );
    } catch {
      queueConnected = false;
    }

    return {
      geminiEnabled: this.cfg.geminiEnabled,
      aiImportEnabled: this.cfg.aiImportEnabled,
      apiKeyConfigured: Boolean(this.cfg.geminiApiKey?.trim()),
      discoveryModel: this.cfg.discoveryModel,
      extractionModel: this.cfg.extractionModel,
      requireAdminApproval: this.cfg.requireAdminApproval,
      limits: {
        maxConcurrentJobs: this.cfg.maxConcurrentJobs,
        maxRetries: this.cfg.maxRetries,
        requestTimeoutMs: this.cfg.requestTimeoutMs,
        maxDocumentSizeMb: this.cfg.maxDocumentSizeMb,
      },
      jobs: {
        queued: queuedJobs,
        running: runningJobs,
        failed: failedJobs,
      },
      queue: {
        connected: queueConnected,
        counts: queueCounts,
      },
      lastSuccessfulImport: lastImport,
      usage,
    };
  }

  async testConnection(actorId: string) {
    try {
      const result = await this.geminiProvider.testConnection();
      await this.usageService.recordUsage({
        operation: 'TEST_CONNECTION',
        model: result.model,
        status: 'SUCCESS',
        latencyMs: result.latencyMs,
        createdBy: actorId,
      });
      return result;
    } catch (error) {
      await this.usageService.recordUsage({
        operation: 'TEST_CONNECTION',
        model: this.cfg.discoveryModel,
        status: 'FAILED',
        errorCode: 'CONNECTION_TEST_FAILED',
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
        createdBy: actorId,
      });
      throw error;
    }
  }
}
