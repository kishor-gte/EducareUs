import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module';
import { appConfig } from '../src/config/app.config';
import { setupSwagger } from '../src/config/swagger.config';
import { configureApp } from '../src/app.setup';

async function exportOpenApi(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: false,
  });

  const cfg = configureApp(app, {
    enableLogger: false,
    exportOpenApiSpec: false,
  });

  setupSwagger(app, {
    appName: cfg.appName,
    apiPrefix: cfg.apiPrefix,
    apiVersion: cfg.apiVersion,
    exportSpec: true,
    exportPath: 'documentation/openapi.json',
  });

  await app.close();
  console.log('Exported OpenAPI specification to documentation/openapi.json');
}

exportOpenApi().catch((error: unknown) => {
  console.error('Failed to export OpenAPI specification:', error);
  process.exit(1);
});
