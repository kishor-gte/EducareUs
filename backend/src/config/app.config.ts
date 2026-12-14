import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => {
  const corsOriginsRaw = process.env.CORS_ORIGINS ?? 'http://localhost:3000';
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    appName: process.env.APP_NAME ?? 'EducareUs',
    port: Number(process.env.PORT ?? 4000),
    apiPrefix: process.env.API_PREFIX ?? 'api',
    apiVersion: process.env.API_VERSION ?? '1',
    frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    corsOrigins,
    throttleTtl: Number(process.env.THROTTLE_TTL ?? 60000),
    throttleLimit: Number(process.env.THROTTLE_LIMIT ?? 100),
    swaggerEnabled:
      (process.env.SWAGGER_ENABLED ?? 'false').toLowerCase() === 'true',
    logLevel: process.env.LOG_LEVEL ?? 'info',
    timezone: process.env.APP_TIMEZONE ?? 'Asia/Kolkata',
    trustProxy: (process.env.TRUST_PROXY ?? 'false').toLowerCase() === 'true',
  };
});
