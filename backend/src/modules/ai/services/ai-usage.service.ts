import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';

export interface RecordAiUsageInput {
  operation: string;
  model: string;
  importBatchId?: string | null;
  status: 'SUCCESS' | 'FAILED';
  inputTokens?: number;
  outputTokens?: number;
  totalTokens?: number;
  latencyMs?: number;
  errorCode?: string | null;
  errorMessage?: string | null;
  createdBy?: string | null;
}

@Injectable()
export class AiUsageService {
  private readonly logger = new Logger(AiUsageService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordUsage(input: RecordAiUsageInput): Promise<void> {
    try {
      await this.prisma.aiUsageLog.create({
        data: {
          operation: input.operation,
          model: input.model,
          importBatchId: input.importBatchId ?? null,
          status: input.status,
          inputTokens: input.inputTokens ?? 0,
          outputTokens: input.outputTokens ?? 0,
          totalTokens: input.totalTokens ?? 0,
          latencyMs: input.latencyMs ?? 0,
          errorCode: input.errorCode ?? null,
          errorMessage: input.errorMessage ?? null,
          createdBy: input.createdBy ?? null,
        },
      });
    } catch (error) {
      this.logger.warn(
        `Failed to persist AiUsageLog: ${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async getUsageSummary() {
    const [totalCalls, failedCalls, aggregates, lastSuccess, recentLogs] =
      await Promise.all([
        this.prisma.aiUsageLog.count(),
        this.prisma.aiUsageLog.count({ where: { status: 'FAILED' } }),
        this.prisma.aiUsageLog.aggregate({
          _sum: {
            inputTokens: true,
            outputTokens: true,
            totalTokens: true,
          },
          _avg: {
            latencyMs: true,
          },
        }),
        this.prisma.aiUsageLog.findFirst({
          where: { status: 'SUCCESS' },
          orderBy: { createdAt: 'desc' },
          select: { createdAt: true, model: true, operation: true },
        }),
        this.prisma.aiUsageLog.findMany({
          take: 20,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            operation: true,
            model: true,
            status: true,
            inputTokens: true,
            outputTokens: true,
            totalTokens: true,
            latencyMs: true,
            errorCode: true,
            createdAt: true,
          },
        }),
      ]);

    return {
      totalRequests: totalCalls,
      failedRequests: failedCalls,
      successfulRequests: totalCalls - failedCalls,
      inputTokens: aggregates._sum.inputTokens ?? 0,
      outputTokens: aggregates._sum.outputTokens ?? 0,
      totalTokens: aggregates._sum.totalTokens ?? 0,
      averageLatencyMs: Math.round(aggregates._avg.latencyMs ?? 0),
      lastSuccessfulRequest: lastSuccess,
      recentLogs,
    };
  }
}
