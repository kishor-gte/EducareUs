import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { appConfig } from '../../config/app.config';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import type {
  LivenessResponseDto,
  ReadinessResponseDto,
} from './dto/health-response.dto';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);
  private readonly appVersion = process.env.npm_package_version ?? '0.0.1';

  constructor(
    @Inject(appConfig.KEY)
    private readonly cfg: ConfigType<typeof appConfig>,
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  getLiveness(): LivenessResponseDto {
    return {
      status: 'ok',
      service: this.cfg.appName,
      version: this.appVersion,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
    };
  }

  async getOverview(): Promise<ReadinessResponseDto> {
    return this.buildReadinessReport();
  }

  async getReadiness(): Promise<ReadinessResponseDto> {
    const report = await this.buildReadinessReport();

    if (report.status !== 'ok') {
      throw new AppException(
        'One or more critical dependencies are unavailable',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.SERVICE_UNAVAILABLE,
          errors: [
            {
              database: report.dependencies.database.status,
              redis: report.dependencies.redis.status,
            },
          ],
        },
      );
    }

    return report;
  }

  private async buildReadinessReport(): Promise<ReadinessResponseDto> {
    const [dbHealth, redisHealth] = await Promise.all([
      this.prismaService.checkHealth(),
      this.redisService.checkHealth(),
    ]);

    if (dbHealth.status === 'down') {
      this.logger.error(`Database readiness check failed: ${dbHealth.error}`);
    }
    if (redisHealth.status === 'down') {
      this.logger.error(`Redis readiness check failed: ${redisHealth.error}`);
    }

    const isHealthy = dbHealth.status === 'up' && redisHealth.status === 'up';

    return {
      status: isHealthy ? 'ok' : 'degraded',
      service: this.cfg.appName,
      version: this.appVersion,
      uptimeSeconds: Number(process.uptime().toFixed(2)),
      timestamp: new Date().toISOString(),
      dependencies: {
        database: {
          status: dbHealth.status,
          ...(dbHealth.latencyMs !== undefined
            ? { latencyMs: dbHealth.latencyMs }
            : {}),
        },
        redis: {
          status: redisHealth.status,
          ...(redisHealth.latencyMs !== undefined
            ? { latencyMs: redisHealth.latencyMs }
            : {}),
        },
      },
    };
  }
}
