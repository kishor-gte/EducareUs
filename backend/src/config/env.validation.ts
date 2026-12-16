import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export enum Environment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export enum LogLevel {
  Fatal = 'fatal',
  Error = 'error',
  Warn = 'warn',
  Info = 'info',
  Debug = 'debug',
  Trace = 'trace',
  Silent = 'silent',
}

export class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsString()
  @IsNotEmpty()
  APP_NAME: string = 'EducareUs';

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 4000;

  @IsString()
  @IsNotEmpty()
  API_PREFIX: string = 'api';

  @IsString()
  @IsNotEmpty()
  API_VERSION: string = '1';

  @IsUrl({ require_tld: false, require_protocol: true })
  FRONTEND_URL: string = 'http://localhost:3000';

  @IsString()
  @IsNotEmpty()
  @Matches(/^postgres(ql)?:\/\/.+/, {
    message: 'DATABASE_URL must be a valid PostgreSQL connection URI',
  })
  DATABASE_URL!: string;

  @IsOptional()
  @IsString()
  @Matches(/^postgres(ql)?:\/\/.+/, {
    message: 'TEST_DATABASE_URL must be a valid PostgreSQL connection URI',
  })
  TEST_DATABASE_URL?: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^rediss?:\/\/.+/, {
    message: 'REDIS_URL must be a valid Redis connection URI',
  })
  REDIS_URL!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(32, {
    message: 'JWT_ACCESS_SECRET must be at least 32 characters long',
  })
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(32, {
    message: 'JWT_REFRESH_SECRET must be at least 32 characters long',
  })
  JWT_REFRESH_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  JWT_ACCESS_EXPIRY: string = '15m';

  @IsString()
  @IsNotEmpty()
  JWT_REFRESH_EXPIRY: string = '7d';

  @IsString()
  @IsNotEmpty()
  JWT_ISSUER: string = 'educareus';

  @IsString()
  @IsNotEmpty()
  JWT_AUDIENCE: string = 'educareus-api';

  @IsIn(['test', 'msg91', 'twilio', 'disabled'])
  OTP_PROVIDER: string = 'test';

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(30)
  @Max(1800)
  OTP_EXPIRY_SECONDS: number = 300;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(10)
  @Max(600)
  OTP_RESEND_COOLDOWN_SECONDS: number = 60;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(10)
  OTP_MAX_ATTEMPTS: number = 5;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(20)
  OTP_MAX_SENDS_PER_WINDOW: number = 5;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(60)
  OTP_SEND_WINDOW_SECONDS: number = 3600;

  @IsString()
  @IsNotEmpty()
  @MinLength(32, {
    message: 'OTP_HASH_SECRET must be at least 32 characters long',
  })
  OTP_HASH_SECRET!: string;

  @IsIn(['test', 'msg91', 'twilio', 'disabled'])
  SMS_PROVIDER: string = 'test';

  @IsOptional()
  @IsString()
  SMS_API_KEY?: string;

  @IsOptional()
  @IsString()
  SMS_SENDER_ID?: string;

  @IsOptional()
  @IsString()
  SMS_TEMPLATE_ID?: string;

  @IsIn(['test', 'smtp', 'disabled'])
  EMAIL_PROVIDER: string = 'test';

  @IsOptional()
  @IsString()
  SMTP_HOST?: string;

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : undefined))
  @IsInt()
  @Min(1)
  @Max(65535)
  SMTP_PORT?: number;

  @IsOptional()
  @IsString()
  SMTP_USER?: string;

  @IsOptional()
  @IsString()
  SMTP_PASSWORD?: string;

  @IsOptional()
  @IsString()
  SMTP_FROM?: string;

  @IsString()
  @IsNotEmpty()
  EMAIL_VERIFICATION_EXPIRY: string = '24h';

  @IsString()
  @IsNotEmpty()
  PASSWORD_RESET_EXPIRY: string = '30m';

  @Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() === 'true';
    return false;
  })
  @IsBoolean()
  AUTH_COOKIE_SECURE: boolean = false;

  @IsIn(['lax', 'strict', 'none'])
  AUTH_COOKIE_SAME_SITE: string = 'lax';

  @IsString()
  @IsNotEmpty()
  @MinLength(32, {
    message: 'MFA_ENCRYPTION_KEY must be at least 32 characters long',
  })
  MFA_ENCRYPTION_KEY!: string;

  @IsString()
  @IsNotEmpty()
  CORS_ORIGINS: string = 'http://localhost:3000';

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1000)
  THROTTLE_TTL: number = 60000;

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT: number = 100;

  @Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() === 'true';
    return false;
  })
  @IsBoolean()
  SWAGGER_ENABLED: boolean = false;

  @IsEnum(LogLevel)
  LOG_LEVEL: LogLevel = LogLevel.Info;

  @IsString()
  @IsNotEmpty()
  APP_TIMEZONE: string = 'Asia/Kolkata';

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : undefined))
  @IsInt()
  @Min(1)
  @Max(100)
  DB_POOL_MAX?: number;

  @IsOptional()
  @IsString()
  REDIS_KEY_PREFIX?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() === 'true';
    return false;
  })
  @IsBoolean()
  TRUST_PROXY?: boolean;

  @IsOptional()
  @IsString()
  GEMINI_API_KEY?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() === 'true';
    return false;
  })
  @IsBoolean()
  GEMINI_ENABLED?: boolean;

  @IsOptional()
  @IsString()
  GEMINI_MODEL?: string;

  @IsOptional()
  @IsString()
  GEMINI_EXTRACTION_MODEL?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() !== 'false';
    return true;
  })
  @IsBoolean()
  AI_IMPORT_ENABLED?: boolean;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') return value.toLowerCase() !== 'false';
    return true;
  })
  @IsBoolean()
  AI_REQUIRE_ADMIN_APPROVAL?: boolean;

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : 3))
  @IsInt()
  @Min(1)
  @Max(20)
  AI_MAX_CONCURRENT_JOBS?: number;

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : 3))
  @IsInt()
  @Min(0)
  @Max(10)
  AI_MAX_RETRIES?: number;

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : 120000))
  @IsInt()
  @Min(5000)
  @Max(600000)
  AI_REQUEST_TIMEOUT_MS?: number;

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : 20))
  @IsInt()
  @Min(1)
  @Max(100)
  AI_MAX_DOCUMENT_SIZE_MB?: number;

  @IsOptional()
  @IsString()
  STUN_URLS?: string;

  @IsOptional()
  @IsString()
  TURN_URLS?: string;

  @IsOptional()
  @IsString()
  TURN_STATIC_SECRET?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(60)
  @Max(86400)
  TURN_CREDENTIAL_TTL_SECONDS?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(10)
  @Max(120)
  CALL_RING_TIMEOUT_SECONDS?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(5)
  @Max(120)
  CALL_MEDIA_CONNECT_TIMEOUT_SECONDS?: number;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt()
  @Min(5)
  @Max(60)
  CALL_RECONNECT_GRACE_SECONDS?: number;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validatedConfig = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
    whitelist: true,
  });

  const extraErrors: string[] = [];

  if (
    validatedConfig.JWT_ACCESS_SECRET === validatedConfig.JWT_REFRESH_SECRET
  ) {
    extraErrors.push(
      ' - JWT_REFRESH_SECRET: must differ from JWT_ACCESS_SECRET',
    );
  }

  if (validatedConfig.NODE_ENV === Environment.Production) {
    if (validatedConfig.OTP_PROVIDER === 'test') {
      extraErrors.push(
        ' - OTP_PROVIDER: test OTP provider is forbidden in production',
      );
    }
    if (validatedConfig.SMS_PROVIDER === 'test') {
      extraErrors.push(
        ' - SMS_PROVIDER: test SMS provider is forbidden in production',
      );
    }
    if (validatedConfig.EMAIL_PROVIDER === 'test') {
      extraErrors.push(
        ' - EMAIL_PROVIDER: test email provider is forbidden in production',
      );
    }
    if (!validatedConfig.AUTH_COOKIE_SECURE) {
      extraErrors.push(' - AUTH_COOKIE_SECURE: must be true in production');
    }
    if (validatedConfig.SWAGGER_ENABLED) {
      extraErrors.push(' - SWAGGER_ENABLED: must be false in production');
    }
  }

  if (errors.length > 0 || extraErrors.length > 0) {
    // Strip actual values from validation error output so secrets are never logged.
    const formattedErrors = [
      ...errors.map((error) => {
        const constraints = error.constraints
          ? Object.values(error.constraints).join('; ')
          : 'Invalid configuration value';
        return ` - ${error.property}: ${constraints}`;
      }),
      ...extraErrors,
    ].join('\n');

    throw new Error(
      `Environment configuration validation failed:\n${formattedErrors}`,
    );
  }

  return validatedConfig;
}
