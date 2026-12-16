import { Logger as NestLogger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { redisConfig } from './config';
import { CorsIoAdapter } from './infrastructure/realtime';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  const cfg = configureApp(app, {
    enableLogger: true,
    exportOpenApiSpec: true,
  });

  const rCfg = app.get<ConfigType<typeof redisConfig>>(redisConfig.KEY);
  const ioAdapter = new CorsIoAdapter(app, cfg.corsOrigins);
  await ioAdapter.connectToRedis(rCfg.url);
  app.useWebSocketAdapter(ioAdapter);

  await app.listen(cfg.port);

  const logger = new NestLogger('Bootstrap');
  logger.log(
    `${cfg.appName} API listening on http://localhost:${cfg.port}/${cfg.apiPrefix}/v${cfg.apiVersion} (env=${cfg.nodeEnv})`,
  );

  if (cfg.swaggerEnabled && cfg.nodeEnv !== 'production') {
    logger.log(
      `Swagger documentation available at http://localhost:${cfg.port}/${cfg.apiPrefix}/docs`,
    );
  }
}

void bootstrap();
