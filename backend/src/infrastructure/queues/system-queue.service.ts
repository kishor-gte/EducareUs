import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  SYSTEM_PING_JOB_NAME,
  SYSTEM_QUEUE_NAME,
} from '../../common/constants/app.constants';
import type {
  SystemPingJobPayload,
  SystemPingJobResult,
} from './system-queue.processor';

export interface QueueJobStatus {
  id: string;
  name: string;
  state: string;
  attemptsMade: number;
  returnValue: unknown;
  failedReason?: string;
}

@Injectable()
export class SystemQueueService implements OnModuleInit {
  private readonly logger = new Logger(SystemQueueService.name);

  constructor(
    @InjectQueue(SYSTEM_QUEUE_NAME)
    private readonly systemQueue: Queue<
      SystemPingJobPayload,
      SystemPingJobResult
    >,
  ) {}

  onModuleInit(): void {
    this.systemQueue.on('error', (error: Error & { code?: string }) => {
      const detail = error.message || error.code || 'Unknown queue error';
      this.logger.error(`BullMQ queue error (${SYSTEM_QUEUE_NAME}): ${detail}`);
    });
  }

  async enqueueSystemPing(
    payload: Omit<SystemPingJobPayload, 'requestedAt'>,
  ): Promise<{ jobId: string; queue: string; jobName: string }> {
    const job = await this.systemQueue.add(SYSTEM_PING_JOB_NAME, {
      ...payload,
      requestedAt: new Date().toISOString(),
    });

    this.logger.log(
      `Enqueued job ${SYSTEM_PING_JOB_NAME} (id=${job.id ?? 'unknown'})`,
    );

    return {
      jobId: job.id ?? '',
      queue: SYSTEM_QUEUE_NAME,
      jobName: SYSTEM_PING_JOB_NAME,
    };
  }

  async getJobStatus(jobId: string): Promise<QueueJobStatus | null> {
    const job = await this.systemQueue.getJob(jobId);
    if (!job) {
      return null;
    }

    const state = await job.getState();
    let effectiveJob = job;
    if (
      (state === 'completed' && effectiveJob.returnvalue == null) ||
      (state === 'failed' && !effectiveJob.failedReason)
    ) {
      effectiveJob = (await this.systemQueue.getJob(jobId)) ?? job;
    }

    return {
      id: effectiveJob.id ?? jobId,
      name: effectiveJob.name,
      state,
      attemptsMade: effectiveJob.attemptsMade,
      returnValue: effectiveJob.returnvalue,
      failedReason: effectiveJob.failedReason,
    };
  }

  async getJobCounts(): Promise<Record<string, number>> {
    return this.systemQueue.getJobCounts(
      'waiting',
      'active',
      'completed',
      'failed',
      'delayed',
    );
  }
}
