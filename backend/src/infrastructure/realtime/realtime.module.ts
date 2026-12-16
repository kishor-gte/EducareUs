import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { CallLifecycleProcessor } from './call-lifecycle.processor';
import { CallStateService } from './call-state.service';
import { CallsController } from './calls.controller';
import { AdminCounselorMessagingService } from './admin-counselor-messaging.service';
import { CommunicationQuotaService } from './communication-quota.service';
import { CounselorMessagingService } from './counselor-messaging.service';
import { MessagesGateway } from './messages.gateway';
import { PresenceService } from './presence.service';
import { CALL_LIFECYCLE_QUEUE } from './realtime.constants';
import { SubscriptionsController } from './subscriptions.controller';

@Global()
@Module({
  imports: [
    BullModule.registerQueue({
      name: CALL_LIFECYCLE_QUEUE,
    }),
  ],
  controllers: [CallsController, SubscriptionsController],
  providers: [
    PresenceService,
    CallStateService,
    CommunicationQuotaService,
    CounselorMessagingService,
    AdminCounselorMessagingService,
    CallLifecycleProcessor,
    MessagesGateway,
  ],
  exports: [
    PresenceService,
    CallStateService,
    CommunicationQuotaService,
    CounselorMessagingService,
    AdminCounselorMessagingService,
    MessagesGateway,
  ],
})
export class RealtimeModule {}
