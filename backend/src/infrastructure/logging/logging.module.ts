import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import type { Request, Response } from 'express';
import { LoggerModule } from 'nestjs-pino';
import { appConfig } from '../../config/app.config';

export const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'res.headers["set-cookie"]',
  '*.password',
  '*.token',
  '*.accessToken',
  '*.refreshToken',
  '*.secret',
  '*.jwtAccessSecret',
  '*.jwtRefreshSecret',
  '*.databaseUrl',
  '*.DATABASE_URL',
  '*.REDIS_URL',
  '*.otp',
  '*.aadhaar',
  '*.pan',
];

@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [appConfig.KEY],
      useFactory: (cfg: ConfigType<typeof appConfig>) => {
        const isDevelopment = cfg.nodeEnv === 'development';

        return {
          pinoHttp: {
            level: cfg.logLevel,
            redact: {
              paths: REDACT_PATHS,
              censor: '[REDACTED]',
            },
            genReqId: (req: Request) => req.correlationId ?? randomUUID(),
            customProps: (req: Request) => ({
              correlationId: req.correlationId,
              service: cfg.appName,
              env: cfg.nodeEnv,
            }),
            customLogLevel: (_req: Request, res: Response, err?: Error) => {
              if (res.statusCode >= 500 || err) {
                return 'error';
              }
              if (res.statusCode >= 400) {
                return 'warn';
              }
              return 'info';
            },
            customSuccessMessage: (req: Request, res: Response) =>
              `${req.method} ${req.url} -> ${res.statusCode}`,
            customErrorMessage: (req: Request, res: Response, err: Error) =>
              `${req.method} ${req.url} -> ${res.statusCode} (${err.message})`,
            transport: isDevelopment
              ? {
                  target: 'pino-pretty',
                  options: {
                    colorize: true,
                    singleLine: true,
                    translateTime: 'SYS:yyyy-mm-dd HH:MM:ss.l o',
                    ignore: 'pid,hostname',
                  },
                }
              : undefined,
          },
        };
      },
    }),
  ],
  exports: [LoggerModule],
})
export class LoggingModule {}
