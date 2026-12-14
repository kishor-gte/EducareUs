import {
  Body,
  Controller,
  Get,
  Global,
  HttpCode,
  HttpStatus,
  type MiddlewareConsumer,
  Module,
  type NestModule,
  Post,
  Query,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { IsInt, IsString, Min } from 'class-validator';
import request from 'supertest';
import { configureApp } from '../src/app.setup';
import {
  type ApiErrorResponse,
  type ApiPaginatedResponse,
  type ApiSuccessResponse,
  AppException,
  CorrelationIdMiddleware,
  createPaginatedResult,
  ErrorCode,
  PaginationQueryDto,
} from '../src/common';
import { appConfig } from '../src/config/app.config';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import type { LivenessResponseDto } from '../src/modules/health/dto/health-response.dto';
import { HealthModule } from '../src/modules/health/health.module';

class PipelineTestDto {
  @IsString()
  title!: string;

  @IsInt()
  @Min(1)
  count!: number;
}

@Controller({ path: 'pipeline-probe', version: '1' })
class PipelineProbeController {
  @Post('validate')
  validateBody(@Body() dto: PipelineTestDto): PipelineTestDto {
    return dto;
  }

  @Get('paginated')
  getPaginated(@Query() query: PaginationQueryDto) {
    return createPaginatedResult([{ id: 1 }], 1, query.page, query.limit);
  }

  @Get('no-content')
  @HttpCode(HttpStatus.NO_CONTENT)
  getNoContent(): void {
    return;
  }

  @Get('boom')
  triggerError(): never {
    throw new Error('Internal failure should not leak');
  }

  @Get('app-error')
  triggerAppError(): never {
    throw new AppException('Resource conflict detected', {
      statusCode: HttpStatus.CONFLICT,
      code: ErrorCode.CONFLICT,
    });
  }

  @Get('throttled')
  getThrottled(): { ok: boolean } {
    return { ok: true };
  }
}

const redisHealthCheckMock = jest
  .fn()
  .mockResolvedValue({ status: 'up', latencyMs: 1 });

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      load: [
        () => ({
          NODE_ENV: 'test',
          APP_NAME: 'EducareUs',
          PORT: '4000',
          API_PREFIX: 'api',
          API_VERSION: '1',
          FRONTEND_URL: 'http://localhost:3000',
          CORS_ORIGINS: 'http://localhost:3000',
          THROTTLE_TTL: '60000',
          THROTTLE_LIMIT: '3',
          SWAGGER_ENABLED: 'false',
          LOG_LEVEL: 'silent',
          APP_TIMEZONE: 'Asia/Kolkata',
        }),
        appConfig,
      ],
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60000, limit: 3 }],
    }),
    HealthModule,
  ],
  controllers: [PipelineProbeController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: PrismaService,
      useValue: {
        checkHealth: jest
          .fn()
          .mockResolvedValue({ status: 'up', latencyMs: 1 }),
      },
    },
    {
      provide: RedisService,
      useValue: {
        checkHealth: redisHealthCheckMock,
      },
    },
  ],
  exports: [PrismaService, RedisService],
})
class HttpPipelineTestModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('{*path}');
  }
}

describe('HTTP Foundation Pipeline (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [HttpPipelineTestModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app, { enableLogger: false, exportOpenApiSpec: false });
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('GET /api/v1/health/live returns standard success envelope and security headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .expect(200);

    const body = res.body as ApiSuccessResponse<LivenessResponseDto>;
    expect(res.headers['x-correlation-id']).toBeDefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(body.success).toBe(true);
    expect(body.message).toBe('Request completed successfully');
    expect(body.data.status).toBe('ok');
    expect(body.data.service).toBe('EducareUs');
  });

  it('propagates valid x-correlation-id header', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .set('x-correlation-id', 'test-corr-id-42')
      .expect(200);

    expect(res.headers['x-correlation-id']).toBe('test-corr-id-42');
  });

  it('GET /api/v1/health/ready returns 200 when healthy and 503 when dependency is down', async () => {
    await request(app.getHttpServer()).get('/api/v1/health/ready').expect(200);

    redisHealthCheckMock.mockResolvedValueOnce({
      status: 'down',
      error: 'Connection refused',
    });

    const failRes = await request(app.getHttpServer())
      .get('/api/v1/health/ready')
      .expect(503);

    const failBody = failRes.body as ApiErrorResponse;
    expect(failBody.success).toBe(false);
    expect(failBody.statusCode).toBe(503);
    expect(failBody.code).toBe('SERVICE_UNAVAILABLE');
    expect(failBody.correlationId).toBeDefined();
  });

  it('rejects unknown DTO fields and returns VALIDATION_ERROR envelope', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/pipeline-probe/validate')
      .send({ title: 'Test', count: 1, unexpectedField: 'hack' })
      .expect(400);

    const body = res.body as ApiErrorResponse;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(400);
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(body.correlationId).toBeDefined();
    expect(Array.isArray(body.errors)).toBe(true);
  });

  it('formats paginated responses without double-wrapping', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/paginated?page=1&limit=10')
      .expect(200);

    const body = res.body as ApiPaginatedResponse<{ id: number }>;
    expect(body).toEqual({
      success: true,
      data: [{ id: 1 }],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
  });

  it('does not wrap HTTP 204 responses in JSON', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/no-content')
      .expect(204);

    expect(res.text).toBe('');
  });

  it('handles unexpected errors safely via GlobalExceptionFilter', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/boom')
      .expect(500);

    const body = res.body as ApiErrorResponse;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(500);
    expect(body.code).toBe('INTERNAL_SERVER_ERROR');
    expect(body.message).toBe('An unexpected error occurred');
    expect(JSON.stringify(body)).not.toContain('should not leak');
  });

  it('enforces rate limiting and returns 429 RATE_LIMIT_EXCEEDED', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/throttled')
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/throttled')
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/throttled')
      .expect(200);

    const limitedRes = await request(app.getHttpServer())
      .get('/api/v1/pipeline-probe/throttled')
      .expect(429);

    const body = limitedRes.body as ApiErrorResponse;
    expect(body.success).toBe(false);
    expect(body.statusCode).toBe(429);
    expect(body.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
