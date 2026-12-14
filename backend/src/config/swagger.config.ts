import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  type OpenAPIObject,
  SwaggerModule,
} from '@nestjs/swagger';

export interface SwaggerSetupOptions {
  appName: string;
  apiPrefix: string;
  apiVersion: string;
  exportSpec?: boolean;
  exportPath?: string;
}

export function createSwaggerDocument(
  app: INestApplication,
  options: SwaggerSetupOptions,
): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle(`${options.appName} API`)
    .setDescription(
      'EducareUs Enterprise Backend API — Nationwide Indian Education Discovery, Career Guidance, Entrance Examinations & Admission Counselling Platform',
    )
    .setVersion(`v${options.apiVersion}`)
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description:
          'Enter JWT access token obtained from login or registration',
        in: 'header',
      },
      'JWT-auth',
    )
    .addCookieAuth('educareus_refresh_token', {
      type: 'apiKey',
      in: 'cookie',
      description:
        'HttpOnly refresh credential cookie used on /auth/refresh and /auth/logout',
    })
    .addTag(
      'Health',
      'Service liveness, readiness, and dependency health probes',
    )
    .addTag(
      'Authentication & Sessions',
      'Student & admin authentication, OTP verification, MFA, email verification, password reset, and session lifecycle',
    )
    .addTag(
      'Students',
      'Student self-service profile, academic history, educational preferences, examinations, completion, and settings',
    )
    .addTag(
      'Administrator',
      'Protected administrative profile, student governance, RBAC visibility, audit logs, security events, and dynamic statistics',
    )
    .addTag(
      'Consent & Privacy',
      'Policy versions, consent tracking, withdrawal, and account deletion requests',
    )
    .build();

  return SwaggerModule.createDocument(app, config);
}

export function setupSwagger(
  app: INestApplication,
  options: SwaggerSetupOptions,
): OpenAPIObject {
  const document = createSwaggerDocument(app, options);
  const docsPath = `${options.apiPrefix}/docs`;

  SwaggerModule.setup(docsPath, app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      displayRequestDuration: true,
    },
    customSiteTitle: `${options.appName} API Documentation`,
  });

  if (options.exportSpec) {
    const outputPath = resolve(
      process.cwd(),
      options.exportPath ?? 'documentation/openapi.json',
    );
    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, JSON.stringify(document, null, 2) + '\n', 'utf8');
  }

  return document;
}
