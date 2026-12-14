import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import {
  MAIL_QUEUE_NAME,
  MAIL_SEND_JOB_NAME,
} from '../../common/constants/app.constants';
import type {
  EmailDeliveryResult,
  EmailDispatchPayload,
} from './mail.interface';
import { MailService } from './mail.service';

@Processor(MAIL_QUEUE_NAME)
export class MailProcessor extends WorkerHost {
  private readonly logger = new Logger(MailProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(
    job: Job<EmailDispatchPayload, EmailDeliveryResult>,
  ): Promise<EmailDeliveryResult> {
    if (job.name !== MAIL_SEND_JOB_NAME) {
      throw new Error(`Unsupported mail job: ${job.name}`);
    }

    return this.mailService.deliverNow(job.data);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error): void {
    this.logger.error(
      `Mail job ${job?.id ?? 'unknown'} failed: ${error.message}`,
    );
  }

  @OnWorkerEvent('error')
  onError(error: Error & { code?: string }): void {
    const detail = error.message || error.code || 'Unknown mail worker error';
    this.logger.error(`BullMQ mail worker error: ${detail}`);
  }
}
