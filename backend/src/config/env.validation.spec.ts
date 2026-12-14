import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  const validEnv = {
    NODE_ENV: 'test',
    APP_NAME: 'EducareUs',
    PORT: '4000',
    API_PREFIX: 'api',
    API_VERSION: '1',
    FRONTEND_URL: 'http://localhost:3000',
    DATABASE_URL: 'postgresql://educareus:pass@localhost:5432/educareus_test',
    REDIS_URL: 'redis://localhost:6379',
    JWT_ACCESS_SECRET: 'a'.repeat(32),
    JWT_REFRESH_SECRET: 'b'.repeat(32),
    JWT_ACCESS_EXPIRY: '15m',
    JWT_REFRESH_EXPIRY: '7d',
    OTP_HASH_SECRET: 'c'.repeat(32),
    MFA_ENCRYPTION_KEY: 'd'.repeat(32),
    OTP_PROVIDER: 'test',
    SMS_PROVIDER: 'test',
    EMAIL_PROVIDER: 'test',
    AUTH_COOKIE_SECURE: 'false',
    CORS_ORIGINS: 'http://localhost:3000',
    THROTTLE_TTL: '60000',
    THROTTLE_LIMIT: '100',
    SWAGGER_ENABLED: 'false',
    LOG_LEVEL: 'silent',
    APP_TIMEZONE: 'Asia/Kolkata',
  };

  it('validates a complete valid environment configuration', () => {
    const result = validateEnv(validEnv);
    expect(result.PORT).toBe(4000);
    expect(result.SWAGGER_ENABLED).toBe(false);
    expect(result.APP_NAME).toBe('EducareUs');
  });

  it('fails clearly when mandatory secrets are missing without leaking values', () => {
    const invalid = {
      ...validEnv,
      JWT_ACCESS_SECRET: 'too-short-secret-value',
    };

    expect(() => validateEnv(invalid)).toThrow(
      /Environment configuration validation failed/,
    );
    try {
      validateEnv(invalid);
    } catch (error) {
      expect((error as Error).message).toContain('JWT_ACCESS_SECRET');
      expect((error as Error).message).not.toContain('too-short-secret-value');
    }
  });

  it('fails when JWT_REFRESH_SECRET equals JWT_ACCESS_SECRET', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        JWT_REFRESH_SECRET: validEnv.JWT_ACCESS_SECRET,
      }),
    ).toThrow(/JWT_REFRESH_SECRET: must differ from JWT_ACCESS_SECRET/);
  });

  it('fails in production when test providers, insecure cookies, or Swagger are enabled', () => {
    try {
      validateEnv({
        ...validEnv,
        NODE_ENV: 'production',
        SWAGGER_ENABLED: 'true',
      });
      throw new Error('Expected validateEnv to throw');
    } catch (error) {
      const msg = (error as Error).message;
      expect(msg).toContain('OTP_PROVIDER');
      expect(msg).toContain('SMS_PROVIDER');
      expect(msg).toContain('EMAIL_PROVIDER');
      expect(msg).toContain('AUTH_COOKIE_SECURE');
      expect(msg).toContain('SWAGGER_ENABLED');
    }
  });

  it('accepts hardened production configuration', () => {
    const prod = validateEnv({
      ...validEnv,
      NODE_ENV: 'production',
      OTP_PROVIDER: 'msg91',
      SMS_PROVIDER: 'msg91',
      EMAIL_PROVIDER: 'smtp',
      AUTH_COOKIE_SECURE: 'true',
      SWAGGER_ENABLED: 'false',
    });
    expect(prod.NODE_ENV).toBe('production');
    expect(prod.AUTH_COOKIE_SECURE).toBe(true);
  });

  it('fails when DATABASE_URL is not a PostgreSQL URI', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_URL: 'mysql://localhost:3306/db',
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it('fails when REDIS_URL is invalid', () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        REDIS_URL: 'http://localhost:6379',
      }),
    ).toThrow(/REDIS_URL/);
  });
});
