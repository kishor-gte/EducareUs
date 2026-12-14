import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { AI_IMPORT_QUEUE_NAME } from '../services/ai-configuration.service';
import { ImportOrchestrationService } from '../services/import-orchestration.service';

export interface AiImportJobPayload {
  importBatchId: string;
  aiImportJobId: string;
  actorId?: string;
}

@Processor(AI_IMPORT_QUEUE_NAME)
export class AiImportWorker extends WorkerHost {
  private readonly logger = new Logger(AiImportWorker.name);

  constructor(
    private readonly orchestrationService: ImportOrchestrationService,
  ) {
    super();
  }

  async process(job: Job<AiImportJobPayload>): Promise<void> {
    this.logger.log(
      `Processing AI import job ${job.id} for batch ${job.data.importBatchId}`,
    );
    await this.orchestrationService.processBatchExecution({
      importBatchId: job.data.importBatchId,
      aiImportJobId: job.data.aiImportJobId,
      actorId: job.data.actorId,
    });
  }
}
