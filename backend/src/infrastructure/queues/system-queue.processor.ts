import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import {
  SYSTEM_PING_JOB_NAME,
  SYSTEM_QUEUE_NAME,
} from '../../common/constants/app.constants';

export interface SystemPingJobPayload {
  source: string;
  correlationId?: string;
  requestedAt: string;
}

export interface SystemPingJobResult {
  processed: boolean;
  source: string;
  correlationId?: string;
  processedAt: string;
}

@Processor(SYSTEM_QUEUE_NAME)
export class SystemQueueProcessor extends WorkerHost {
  private readonly logger = new Logger(SystemQueueProcessor.name);

  process(
    job: Job<SystemPingJobPayload, SystemPingJobResult>,
  ): Promise<SystemPingJobResult> {
    this.logger.log(
      `Processing job ${job.name} (id=${job.id}, attempt=${job.attemptsMade + 1})`,
    );

    if (job.name === SYSTEM_PING_JOB_NAME) {
      return Promise.resolve({
        processed: true,
        source: job.data.source,
        correlationId: job.data.correlationId,
        processedAt: new Date().toISOString(),
      });
    }

    return Promise.reject(
      new Error(`Unsupported system queue job name: ${job.name}`),
    );
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<SystemPingJobPayload, SystemPingJobResult>): void {
    this.logger.log(`Completed job ${job.name} (id=${job.id})`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(
      `Failed job ${job?.name ?? 'unknown'} (id=${job?.id ?? 'unknown'}): ${error.message}`,
    );
  }

  @OnWorkerEvent('error')
  onError(error: Error & { code?: string }): void {
    const detail = error.message || error.code || 'Unknown worker error';
    this.logger.error(`BullMQ worker error (${SYSTEM_QUEUE_NAME}): ${detail}`);
  }
}
