import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { CallLifecycleProcessor } from './call-lifecycle.processor';
import { CallStateService } from './call-state.service';
import { CallsController } from './calls.controller';
import { CommunicationQuotaService } from './communication-quota.service';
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
    CallLifecycleProcessor,
    MessagesGateway,
  ],
  exports: [
    PresenceService,
    CallStateService,
    CommunicationQuotaService,
    MessagesGateway,
  ],
})
export class RealtimeModule {}
