import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import type { ApiSuccessResponse } from '../src/common';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { SystemQueueService } from '../src/infrastructure/queues/system-queue.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import type { ReadinessResponseDto } from '../src/modules/health/dto/health-response.dto';

describe('EducareUs Infrastructure Integration (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let redis: RedisService;
  let queueService: SystemQueueService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app, { enableLogger: false, exportOpenApiSpec: false });
    await app.init();

    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    queueService = app.get(SystemQueueService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('verifies PostgreSQL connectivity and transactions via PrismaService', async () => {
    const health = await prisma.checkHealth();
    expect(health.status).toBe('up');

    const testKey = `e2e.test.${Date.now()}`;
    const created = await prisma.runInTransaction(async (tx) => {
      const record = await tx.systemSetting.create({
        data: {
          key: testKey,
          value: { verified: true },
          description: 'Temporary E2E verification record',
          isPublic: false,
        },
      });
      await tx.systemSetting.delete({ where: { id: record.id } });
      return record;
    });

    expect(created.key).toBe(testKey);
  });

  it('verifies Redis connectivity and namespaced key operations', async () => {
    const health = await redis.checkHealth();
    expect(health.status).toBe('up');

    await redis.set('e2e', 'probe', 'ok', 30);
    const value = await redis.get('e2e', 'probe');
    expect(value).toBe('ok');
    await redis.del('e2e', 'probe');
  });

  it('verifies /api/v1/health/ready returns 200 with live PostgreSQL and Redis', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(200);

    const body = res.body as ApiSuccessResponse<ReadinessResponseDto>;
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.dependencies.database.status).toBe('up');
    expect(body.data.dependencies.redis.status).toBe('up');
  });

  it('enqueues and processes a BullMQ system.ping job end-to-end', async () => {
    const enqueued = await queueService.enqueueSystemPing({
      source: 'e2e-test',
      correlationId: 'e2e-bullmq-check',
    });

    expect(enqueued.jobId).toBeTruthy();

    let finalState = 'waiting';
    let returnValue: unknown = null;

    for (let i = 0; i < 30; i += 1) {
      const status = await queueService.getJobStatus(enqueued.jobId);
      if (status) {
        finalState = status.state;
        returnValue = status.returnValue;
        if (finalState === 'completed' || finalState === 'failed') {
          break;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    expect(finalState).toBe('completed');
    expect(returnValue).toMatchObject({
      processed: true,
      source: 'e2e-test',
      correlationId: 'e2e-bullmq-check',
    });
  });
});
