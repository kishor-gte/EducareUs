import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { databaseConfig } from '../../config/database.config';
import { PrismaClient, type Prisma } from '../../generated/prisma/client';

export interface DatabaseHealthResult {
  status: 'up' | 'down';
  latencyMs?: number;
  error?: string;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;

  constructor(
    @Inject(databaseConfig.KEY)
    dbConfig: ConfigType<typeof databaseConfig>,
  ) {
    const pool = new Pool({
      connectionString: dbConfig.url,
      max: dbConfig.poolMax,
      idleTimeoutMillis: dbConfig.idleTimeoutMs,
      connectionTimeoutMillis: dbConfig.connectionTimeoutMs,
    });

    pool.on('error', (error: Error) => {
      this.logger.error(`Unexpected PostgreSQL pool error: ${error.message}`);
    });

    const adapter = new PrismaPg(pool);
    super({ adapter });
    this.pool = pool;
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      await this.$queryRaw`SELECT 1`;
      this.logger.log('PostgreSQL database connection established');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown connection error';
      this.logger.error(
        `Initial PostgreSQL connection failed: ${message}. Readiness checks will report database as down until connectivity is restored.`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.$disconnect();
      await this.pool.end();
      this.logger.log('PostgreSQL connection pool closed gracefully');
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown disconnect error';
      this.logger.error(`Error during PostgreSQL shutdown: ${message}`);
    }
  }

  async checkHealth(): Promise<DatabaseHealthResult> {
    const start = Date.now();
    try {
      await this.$queryRaw`SELECT 1`;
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
            : 'Database connectivity check failed',
      };
    }
  }

  async runInTransaction<T>(
    fn: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(fn);
  }
}
