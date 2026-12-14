import { Test } from '@nestjs/testing';
import { AppException } from '../../common/exceptions/app.exception';
import { appConfig } from '../../config/app.config';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

describe('HealthModule', () => {
  const mockAppCfg = {
    nodeEnv: 'test',
    appName: 'EducareUs',
    port: 4000,
    apiPrefix: 'api',
    apiVersion: '1',
    frontendUrl: 'http://localhost:3000',
    corsOrigins: ['http://localhost:3000'],
    throttleTtl: 60000,
    throttleLimit: 100,
    swaggerEnabled: false,
    logLevel: 'silent',
    timezone: 'Asia/Kolkata',
    trustProxy: false,
  };

  it('returns ok for live and ready when database and redis are up', async () => {
    const prismaMock = {
      checkHealth: jest.fn().mockResolvedValue({ status: 'up', latencyMs: 2 }),
    };
    const redisMock = {
      checkHealth: jest.fn().mockResolvedValue({ status: 'up', latencyMs: 1 }),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        { provide: appConfig.KEY, useValue: mockAppCfg },
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    const controller = moduleRef.get(HealthController);
    const live = controller.getLive();
    expect(live.status).toBe('ok');
    expect(live.service).toBe('EducareUs');

    const ready = await controller.getReady();
    expect(ready.status).toBe('ok');
    expect(ready.dependencies.database.status).toBe('up');
    expect(ready.dependencies.redis.status).toBe('up');
  });

  it('throws 503 SERVICE_UNAVAILABLE on /ready when Redis or DB is down without leaking credentials', async () => {
    const prismaMock = {
      checkHealth: jest.fn().mockResolvedValue({ status: 'up', latencyMs: 2 }),
    };
    const redisMock = {
      checkHealth: jest.fn().mockResolvedValue({
        status: 'down',
        error: 'ECONNREFUSED 127.0.0.1:6379',
      }),
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        HealthService,
        { provide: appConfig.KEY, useValue: mockAppCfg },
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    const controller = moduleRef.get(HealthController);

    await expect(controller.getReady()).rejects.toThrow(AppException);
    try {
      await controller.getReady();
    } catch (error) {
      const appErr = error as AppException;
      expect(appErr.getStatus()).toBe(503);
      expect(JSON.stringify(appErr.errors)).not.toContain('127.0.0.1');
    }

    const overview = await controller.getHealth();
    expect(overview.status).toBe('degraded');
    expect(overview.dependencies.redis.status).toBe('down');
  });
});
