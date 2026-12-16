import { Processor, WorkerHost } from '@nestjs/bullmq';
import { forwardRef, Inject, Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { MessagesGateway } from './messages.gateway';

import {
  CALL_LIFECYCLE_QUEUE,
  type CallLifecycleJobName,
  type CallLifecycleJobPayload,
} from './realtime.constants';
export {
  CALL_LIFECYCLE_QUEUE,
  type CallLifecycleJobName,
  type CallLifecycleJobPayload,
} from './realtime.constants';

@Processor(CALL_LIFECYCLE_QUEUE)
export class CallLifecycleProcessor extends WorkerHost {
  private readonly logger = new Logger(CallLifecycleProcessor.name);

  constructor(
    @Inject(forwardRef(() => MessagesGateway))
    private readonly messagesGateway: MessagesGateway,
  ) {
    super();
  }

  async process(job: Job<CallLifecycleJobPayload>): Promise<void> {
    const { callId, userId } = job.data;
    this.logger.debug(`Processing ${job.name} for call=${callId}`);

    switch (job.name as CallLifecycleJobName) {
      case 'ring-timeout':
        await this.messagesGateway.handleRingTimeout(callId);
        break;
      case 'media-connect-timeout':
        await this.messagesGateway.handleMediaConnectTimeout(callId);
        break;
      case 'disconnect-grace':
        if (userId) {
          await this.messagesGateway.handleDisconnectGraceExpired(
            callId,
            userId,
          );
        }
        break;
      case 'quota-exhausted':
        await this.messagesGateway.handleQuotaExhausted(callId);
        break;
      default:
        this.logger.warn(`Unknown call lifecycle job: ${job.name}`);
    }
  }
}
