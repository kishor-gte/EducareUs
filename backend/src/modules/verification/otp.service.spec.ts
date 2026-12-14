import { HttpStatus } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { OtpPurpose } from '../../common/enums/error-code.enum';
import type { appConfig } from '../../config/app.config';
import type { authConfig } from '../../config/auth.config';
import type { MailService } from '../../infrastructure/mail/mail.service';
import type { RedisService } from '../../infrastructure/redis/redis.service';
import { CryptoService } from '../../infrastructure/security/crypto.service';
import type { SmsService } from '../../infrastructure/sms/sms.service';
import { OtpService } from './otp.service';

describe('OtpService', () => {
  const cryptoService = new CryptoService();

  const mockAppCfg: ConfigType<typeof appConfig> = {
    nodeEnv: 'test',
    appName: 'EducareUs',
    port: 4000,
    apiPrefix: 'api',
    apiVersion: '1',
    frontendUrl: 'http://localhost:3000',
    corsOrigins: ['http://localhost:3000'],
    throttleTtl: 60000,
    throttleLimit: 100,
    swaggerEnabled: false,
    logLevel: 'silent',
    timezone: 'Asia/Kolkata',
    trustProxy: false,
  };

  const mockAuthCfg: ConfigType<typeof authConfig> = {
    jwtAccessSecret: 'a'.repeat(32),
    jwtRefreshSecret: 'b'.repeat(32),
    jwtAccessExpiry: '15m',
    jwtRefreshExpiry: '7d',
    jwtIssuer: 'educareus',
    jwtAudience: 'educareus-api',
    otpProvider: 'test',
    otpExpirySeconds: 300,
    otpResendCooldownSeconds: 60,
    otpMaxAttempts: 3,
    otpMaxSendsPerWindow: 3,
    otpSendWindowSeconds: 3600,
    otpHashSecret: 'c'.repeat(32),
    smsProvider: 'test',
    smsApiKey: '',
    smsSenderId: '',
    smsTemplateId: '',
    emailProvider: 'test',
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    smtpFrom: 'no-reply@educareus.local',
    emailVerificationExpiry: '24h',
    passwordResetExpiry: '30m',
    authCookieSecure: false,
    authCookieSameSite: 'lax',
    mfaEncryptionKey: 'd'.repeat(32),
  };

  function createService(overrides?: {
    redisHealthy?: boolean;
    smsShouldFail?: boolean;
  }) {
    const store = new Map<string, string>();
    const client = {
      exists: jest.fn((key: string) => Promise.resolve(store.has(key) ? 1 : 0)),
      ttl: jest.fn((key: string) => Promise.resolve(store.has(key) ? 45 : -2)),
      incr: jest.fn((key: string) => {
        const next = Number(store.get(key) ?? '0') + 1;
        store.set(key, String(next));
        return Promise.resolve(next);
      }),
      expire: jest.fn(() => Promise.resolve(1)),
      set: jest.fn((key: string, val: string) => {
        store.set(key, val);
        return Promise.resolve('OK');
      }),
      del: jest.fn((...keys: string[]) => {
        let count = 0;
        for (const k of keys) {
          if (store.delete(k)) count += 1;
        }
        return Promise.resolve(count);
      }),
      eval: jest.fn(
        (_lua: string, _numKeys: number, otpKey: string, hash: string) => {
          const raw = store.get(otpKey);
          if (!raw) return Promise.resolve('EXPIRED');
          const data = JSON.parse(raw) as {
            otpHash: string;
            attempts: number;
            maxAttempts: number;
            userId?: string;
          };
          if (data.attempts >= data.maxAttempts) {
            store.delete(otpKey);
            return Promise.resolve('ATTEMPTS_EXCEEDED');
          }
          if (data.otpHash === hash) {
            store.delete(otpKey);
            return Promise.resolve(`OK:${data.userId ?? ''}`);
          }
          data.attempts += 1;
          if (data.attempts >= data.maxAttempts) {
            store.delete(otpKey);
            return Promise.resolve('ATTEMPTS_EXCEEDED');
          }
          store.set(otpKey, JSON.stringify(data));
          return Promise.resolve(`INVALID:${data.maxAttempts - data.attempts}`);
        },
      ),
    };

    const redisService = {
      checkHealth: jest.fn(() =>
        Promise.resolve({
          status: overrides?.redisHealthy === false ? 'down' : 'up',
        }),
      ),
      getClient: () => client,
    } as unknown as RedisService;

    let lastOtp = '';
    const smsService = {
      sendOtp: jest.fn(({ otp }: { otp: string }) => {
        if (overrides?.smsShouldFail) {
          return Promise.reject(new Error('SMS gateway unavailable'));
        }
        lastOtp = otp;
        return Promise.resolve({ provider: 'test', delivered: true });
      }),
    } as unknown as SmsService;

    const service = new OtpService(
      mockAppCfg,
      mockAuthCfg,
      redisService,
      cryptoService,
      smsService,
    );

    return {
      service,
      store,
      client,
      redisService,
      smsService,
      getLastOtp: () => lastOtp,
    };
  }

  it('rejects OTP operations cleanly when Redis is unavailable', async () => {
    const { service } = createService({ redisHealthy: false });
    await expect(
      service.sendOtp({
        identifier: '+919876543210',
        purpose: OtpPurpose.LOGIN,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.SERVICE_UNAVAILABLE });
  });

  it('rolls back Redis OTP and cooldown state if SMS delivery fails', async () => {
    const { service, store } = createService({ smsShouldFail: true });
    await expect(
      service.sendOtp({
        identifier: '+919876543210',
        purpose: OtpPurpose.REGISTRATION,
      }),
    ).rejects.toThrow('SMS gateway unavailable');

    const otpKeys = [...store.keys()].filter((k) =>
      k.startsWith('auth:otp:registration:'),
    );
    const cooldownKeys = [...store.keys()].filter((k) =>
      k.startsWith('auth:otp:cooldown:'),
    );
    expect(otpKeys).toHaveLength(0);
    expect(cooldownKeys).toHaveLength(0);
  });

  it('enforces resend cooldown and atomic consumption with replay prevention', async () => {
    const { service, getLastOtp } = createService();
    await service.sendOtp({
      identifier: '+919876543210',
      purpose: OtpPurpose.REGISTRATION,
      userId: 'user-1',
    });

    await expect(
      service.sendOtp({
        identifier: '+919876543210',
        purpose: OtpPurpose.REGISTRATION,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });

    const otp = getLastOtp();
    const verified = await service.verifyOtp({
      identifier: '+919876543210',
      purpose: OtpPurpose.REGISTRATION,
      otp,
    });
    expect(verified).toEqual({ verified: true, userId: 'user-1' });

    await expect(
      service.verifyOtp({
        identifier: '+919876543210',
        purpose: OtpPurpose.REGISTRATION,
        otp,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });
  });

  it('locks out OTP after max failed verification attempts', async () => {
    const { service, getLastOtp } = createService();
    await service.sendOtp({
      identifier: '+919876543211',
      purpose: OtpPurpose.LOGIN,
    });

    const wrongOtp = getLastOtp() === '000000' ? '111111' : '000000';

    await expect(
      service.verifyOtp({
        identifier: '+919876543211',
        purpose: OtpPurpose.LOGIN,
        otp: wrongOtp,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });

    await expect(
      service.verifyOtp({
        identifier: '+919876543211',
        purpose: OtpPurpose.LOGIN,
        otp: wrongOtp,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.BAD_REQUEST });

    await expect(
      service.verifyOtp({
        identifier: '+919876543211',
        purpose: OtpPurpose.LOGIN,
        otp: wrongOtp,
      }),
    ).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
  });

  it('enqueues an OTP email with a BullMQ-safe jobId when email is provided', async () => {
    const enqueueEmail = jest.fn<
      Promise<{ jobId: string }>,
      [{ to: string; template: string; textBody: string }, string]
    >(() => Promise.resolve({ jobId: 'ok' }));
    const mailService = { enqueueEmail } as unknown as MailService;
    const { store, redisService, smsService } = createService();
    const service = new OtpService(
      mockAppCfg,
      mockAuthCfg,
      redisService,
      cryptoService,
      smsService,
      mailService,
    );

    await service.sendOtp({
      identifier: '+919876543212',
      purpose: OtpPurpose.REGISTRATION,
      userId: 'user-2',
      email: 'student@example.com',
    });

    expect(enqueueEmail).toHaveBeenCalledTimes(1);
    const [payload, dedupeKey] = enqueueEmail.mock.calls[0];
    expect(payload.to).toBe('student@example.com');
    expect(payload.template).toBe('REGISTRATION_OTP');
    expect(dedupeKey).not.toContain(':');
    expect(store.size).toBeGreaterThan(0);
  });
});
