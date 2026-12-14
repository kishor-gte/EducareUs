import { VersioningType } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { createGlobalValidationPipe } from './common/pipes/global-validation.pipe';
import { appConfig } from './config/app.config';
import { setupSwagger } from './config/swagger.config';
import { CorsIoAdapter } from './infrastructure/realtime/cors-io.adapter';
import {
  buildCorsOptions,
  buildHelmetOptions,
} from './infrastructure/security/security.config';

export interface ConfigureAppOptions {
  enableLogger?: boolean;
  exportOpenApiSpec?: boolean;
}

export function configureApp(
  app: NestExpressApplication,
  options: ConfigureAppOptions = {},
): ConfigType<typeof appConfig> {
  if (options.enableLogger !== false) {
    app.useLogger(app.get(Logger));
  }

  const cfg = app.get<ConfigType<typeof appConfig>>(appConfig.KEY);
  process.env.TZ = cfg.timezone;

  if (cfg.trustProxy) {
    app.set('trust proxy', 1);
  }

  const isSwaggerAllowed = cfg.swaggerEnabled && cfg.nodeEnv !== 'production';

  app.use(helmet(buildHelmetOptions(isSwaggerAllowed)));
  app.use(cookieParser());
  app.enableCors(buildCorsOptions(cfg.corsOrigins));

  app.useBodyParser('json', { limit: '1mb' });
  app.useBodyParser('urlencoded', { extended: true, limit: '1mb' });

  app.setGlobalPrefix(cfg.apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: cfg.apiVersion,
  });

  app.useGlobalPipes(createGlobalValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalInterceptors(
    new ResponseTransformInterceptor(app.get(Reflector)),
  );
  app.useWebSocketAdapter(new CorsIoAdapter(app, cfg.corsOrigins));
  app.enableShutdownHooks();

  if (isSwaggerAllowed) {
    setupSwagger(app, {
      appName: cfg.appName,
      apiPrefix: cfg.apiPrefix,
      apiVersion: cfg.apiVersion,
      exportSpec: options.exportOpenApiSpec ?? false,
    });
  }

  return cfg;
}
