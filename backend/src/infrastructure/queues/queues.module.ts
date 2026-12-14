import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { SYSTEM_QUEUE_NAME } from '../../common/constants/app.constants';
import { redisConfig } from '../../config/redis.config';
import { SystemQueueProcessor } from './system-queue.processor';
import { SystemQueueService } from './system-queue.service';

export function buildBullConnectionOptions(redisUrl: string) {
  const parsed = new URL(redisUrl);
  const dbIndex =
    parsed.pathname && parsed.pathname.length > 1
      ? Number(parsed.pathname.slice(1))
      : 0;

  return {
    host: parsed.hostname,
    port: Number(parsed.port || 6379),
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: Number.isNaN(dbIndex) ? 0 : dbIndex,
    tls: parsed.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (times: number) => Math.min(times * 500, 5000),
  };
}

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [redisConfig.KEY],
      useFactory: (rConfig: ConfigType<typeof redisConfig>) => ({
        connection: buildBullConnectionOptions(rConfig.url),
        prefix: `${rConfig.keyPrefix.replace(/:+$/, '')}:bull`,
        defaultJobOptions: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: {
            count: 100,
            age: 3600,
          },
          removeOnFail: {
            count: 500,
            age: 86400,
          },
        },
      }),
    }),
    BullModule.registerQueue({
      name: SYSTEM_QUEUE_NAME,
    }),
  ],
  providers: [SystemQueueProcessor, SystemQueueService],
  exports: [BullModule, SystemQueueService],
})
export class QueuesModule {}
