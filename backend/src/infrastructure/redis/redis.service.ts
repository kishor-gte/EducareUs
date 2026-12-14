import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import Redis from 'ioredis';
import { redisConfig } from '../../config/redis.config';

export interface RedisHealthResult {
  status: 'up' | 'down';
  latencyMs?: number;
  error?: string;
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;
  private readonly keyPrefix: string;

  constructor(
    @Inject(redisConfig.KEY)
    config: ConfigType<typeof redisConfig>,
  ) {
    this.keyPrefix = config.keyPrefix;
    this.client = new Redis(config.url, {
      keyPrefix: config.keyPrefix,
      maxRetriesPerRequest: config.maxRetriesPerRequest,
      connectTimeout: config.connectTimeoutMs,
      lazyConnect: true,
      enableReadyCheck: true,
      retryStrategy: (times: number) => {
        const delay = Math.min(times * 250, 5000);
        return delay;
      },
    });

    this.client.on('connect', () => {
      this.logger.log('Redis TCP connection initiated');
    });

    this.client.on('ready', () => {
      this.logger.log('Redis client ready');
    });

    this.client.on('error', (error: Error & { code?: string }) => {
      const detail = error.message || error.code || 'Unknown Redis error';
      this.logger.error(`Redis connection error: ${detail}`);
    });

    this.client.on('close', () => {
      this.logger.warn('Redis connection closed');
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();
      await this.client.ping();
      this.logger.log('Redis connectivity verified');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown Redis error';
      this.logger.error(
        `Initial Redis connection failed: ${message}. Readiness checks will report Redis as down until connectivity is restored.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      if (this.client.status !== 'end') {
        await this.client.quit();
      }
      this.logger.log('Redis client closed gracefully');
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'Unknown Redis disconnect error';
      this.logger.warn(`Redis quit failed (${message}); forcing disconnect`);
      this.client.disconnect();
    }
  }

  getClient(): Redis {
    return this.client;
  }

  buildKey(namespace: string, key: string): string {
    return `${namespace}:${key}`;
  }

  getKeyPrefix(): string {
    return this.keyPrefix;
  }

  async get(namespace: string, key: string): Promise<string | null> {
    return this.client.get(this.buildKey(namespace, key));
  }

  async set(
    namespace: string,
    key: string,
    value: string,
    ttlSeconds?: number,
  ): Promise<'OK'> {
    const namespacedKey = this.buildKey(namespace, key);
    if (ttlSeconds && ttlSeconds > 0) {
      return this.client.set(namespacedKey, value, 'EX', ttlSeconds);
    }
    return this.client.set(namespacedKey, value);
  }

  async del(namespace: string, key: string): Promise<number> {
    return this.client.del(this.buildKey(namespace, key));
  }

  async exists(namespace: string, key: string): Promise<boolean> {
    const count = await this.client.exists(this.buildKey(namespace, key));
    return count > 0;
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  async checkHealth(): Promise<RedisHealthResult> {
    const start = Date.now();
    try {
      if (this.client.status === 'wait') {
        await this.client.connect();
      }
      const pong: string = await this.client.ping();
      if (pong !== 'PONG') {
        return {
          status: 'down',
          error: `Unexpected Redis PING response: ${pong}`,
        };
      }
      return {
        status: 'up',
        latencyMs: Date.now() - start,
      };
    } catch (error: unknown) {
      return {
        status: 'down',
        error:
          error instanceof Error
            ? error.message
            : 'Redis connectivity check failed',
      };
    }
  }
}
