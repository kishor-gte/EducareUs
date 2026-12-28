import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ErrorCode, type OtpPurpose } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { appConfig } from '../../config/app.config';
import { authConfig } from '../../config/auth.config';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CryptoService } from '../../infrastructure/security/crypto.service';
import { MailService } from '../../infrastructure/mail/mail.service';
import { SmsService } from '../../infrastructure/sms/sms.service';

interface StoredOtpRecord {
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  userId?: string;
  issuedAt: string;
}

const ATOMIC_VERIFY_OTP_LUA = `
local raw = redis.call('GET', KEYS[1])
if not raw then
  return 'EXPIRED'
end
local data = cjson.decode(raw)
if data.attempts >= data.maxAttempts then
  redis.call('DEL', KEYS[1])
  return 'ATTEMPTS_EXCEEDED'
end
if data.otpHash == ARGV[1] then
  redis.call('DEL', KEYS[1])
  return 'OK:' .. (data.userId or '')
end
data.attempts = data.attempts + 1
if data.attempts >= data.maxAttempts then
  redis.call('DEL', KEYS[1])
  return 'ATTEMPTS_EXCEEDED'
end
local ttl = redis.call('TTL', KEYS[1])
if ttl > 0 then
  redis.call('SET', KEYS[1], cjson.encode(data), 'EX', ttl)
else
  redis.call('DEL', KEYS[1])
  return 'EXPIRED'
end
return 'INVALID:' .. tostring(data.maxAttempts - data.attempts)
`;

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
    private readonly smsService: SmsService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  private ensureProviderAllowed(): void {
    if (this.authCfg.otpProvider === 'disabled') {
      throw new AppException('OTP verification service is disabled', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }
    if (
      this.appCfg.nodeEnv === 'production' &&
      this.authCfg.otpProvider === 'test'
    ) {
      throw new AppException(
        'Test OTP provider is forbidden in production environment',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }
  }

  private async ensureRedisReady(): Promise<void> {
    const health = await this.redisService.checkHealth();
    if (health.status !== 'up') {
      throw new AppException(
        'Verification service is temporarily unavailable',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.SERVICE_UNAVAILABLE,
        },
      );
    }
  }

  private buildSubjectDigest(purpose: OtpPurpose, identifier: string): string {
    return this.cryptoService.hmacSha256(
      `${purpose}:${identifier}`,
      this.authCfg.otpHashSecret,
    );
  }

  private hashOtp(
    purpose: OtpPurpose,
    identifier: string,
    otp: string,
  ): string {
    return this.cryptoService.hmacSha256(
      `${purpose}:${identifier}:${otp}`,
      this.authCfg.otpHashSecret,
    );
  }

  async sendOtp(params: {
    identifier: string;
    purpose: OtpPurpose;
    userId?: string;
    email?: string;
    ipAddress?: string;
    ignoreCooldown?: boolean;
  }): Promise<{ expiresInSeconds: number; cooldownSeconds: number }> {
    this.ensureProviderAllowed();
    await this.ensureRedisReady();

    const digest = this.buildSubjectDigest(params.purpose, params.identifier);
    const client = this.redisService.getClient();

    if (!params.ignoreCooldown) {
      const cooldownExists = await client.exists(`auth:otp:cooldown:${digest}`);
      if (cooldownExists > 0) {
        const remaining = await client.ttl(`auth:otp:cooldown:${digest}`);
        throw new AppException(
          `Please wait ${Math.max(1, remaining)} seconds before requesting another OTP`,
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: ErrorCode.OTP_COOLDOWN_ACTIVE,
          },
        );
      }
    }

    const sendWindowKey = `auth:otp:sendcount:${digest}`;
    const sendCount = await client.incr(sendWindowKey);
    if (sendCount === 1) {
      await client.expire(sendWindowKey, this.authCfg.otpSendWindowSeconds);
    }
    if (sendCount > this.authCfg.otpMaxSendsPerWindow) {
      throw new AppException(
        'Maximum OTP send limit reached for this mobile number. Try again later.',
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: ErrorCode.OTP_RATE_LIMITED,
        },
      );
    }

    if (params.ipAddress) {
      const ipHash = this.cryptoService.sha256(params.ipAddress);
      const ipKey = `auth:ratelimit:otp-ip:${ipHash}`;
      const ipCount = await client.incr(ipKey);
      if (ipCount === 1) {
        await client.expire(ipKey, 3600);
      }
      if (ipCount > 30) {
        throw new AppException(
          'Too many OTP requests from this network address',
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: ErrorCode.RATE_LIMIT_EXCEEDED,
          },
        );
      }
    }

    const otp = this.cryptoService.generateNumericOtp(6);
    const otpHash = this.hashOtp(params.purpose, params.identifier, otp);

    const record: StoredOtpRecord = {
      otpHash,
      attempts: 0,
      maxAttempts: this.authCfg.otpMaxAttempts,
      userId: params.userId,
      issuedAt: new Date().toISOString(),
    };

    const otpKey = `auth:otp:${params.purpose}:${digest}`;
    const cooldownKey = `auth:otp:cooldown:${digest}`;

    // Overwrites any previous OTP for this purpose+identifier, invalidating prior codes atomically
    await client.set(
      otpKey,
      JSON.stringify(record),
      'EX',
      this.authCfg.otpExpirySeconds,
    );
    await client.set(
      cooldownKey,
      '1',
      'EX',
      this.authCfg.otpResendCooldownSeconds,
    );

    try {
      await this.smsService.sendOtp({
        mobileNumber: params.identifier,
        otp,
        purpose: params.purpose,
        expirySeconds: this.authCfg.otpExpirySeconds,
      });
    } catch (error) {
      // Roll back OTP state if SMS dispatch failed so user isn't locked out by cooldown
      await client.del(otpKey, cooldownKey);
      throw error;
    }

    if (params.email && this.mailService) {
      const expiryMinutes = Math.max(
        1,
        Math.round(this.authCfg.otpExpirySeconds / 60),
      );
      await this.mailService
        .enqueueEmail(
          {
            to: params.email,
            subject: 'Your EducarrUs Verification OTP',
            template: 'REGISTRATION_OTP',
            textBody: `Your EducarrUs verification OTP is ${otp}. It is valid for ${expiryMinutes} minute(s). Do not share this code with anyone.`,
            testToken: this.authCfg.emailProvider === 'test' ? otp : undefined,
          },
          `otp-email-${params.purpose}-${digest}-${Date.now()}`,
        )
        .catch((err: unknown) => {
          const msg =
            err instanceof Error ? err.message : 'Mail dispatch error';
          this.logger.warn(`OTP email dispatch deferred: ${msg}`);
        });
    }

    return {
      expiresInSeconds: this.authCfg.otpExpirySeconds,
      cooldownSeconds: this.authCfg.otpResendCooldownSeconds,
    };
  }

  async verifyOtp(params: {
    identifier: string;
    purpose: OtpPurpose;
    otp: string;
  }): Promise<{ verified: boolean; userId?: string }> {
    this.ensureProviderAllowed();
    await this.ensureRedisReady();

    if (!/^\d{6}$/.test(params.otp)) {
      throw new AppException('Invalid OTP format', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.OTP_INVALID,
      });
    }

    const digest = this.buildSubjectDigest(params.purpose, params.identifier);
    const otpKey = `auth:otp:${params.purpose}:${digest}`;
    const candidateHash = this.hashOtp(
      params.purpose,
      params.identifier,
      params.otp,
    );

    const client = this.redisService.getClient();
    const rawResult = (await client.eval(
      ATOMIC_VERIFY_OTP_LUA,
      1,
      otpKey,
      candidateHash,
    )) as string;

    if (rawResult.startsWith('OK:')) {
      const userId = rawResult.slice(3) || undefined;
      return { verified: true, userId };
    }

    if (rawResult === 'EXPIRED') {
      throw new AppException('OTP has expired or was not requested', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.OTP_EXPIRED,
      });
    }

    if (rawResult === 'ATTEMPTS_EXCEEDED') {
      throw new AppException(
        'Maximum OTP verification attempts exceeded. Please request a new OTP.',
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          code: ErrorCode.OTP_ATTEMPTS_EXCEEDED,
        },
      );
    }

    const remainingAttempts = rawResult.startsWith('INVALID:')
      ? Number(rawResult.slice(8))
      : undefined;

    this.logger.warn(
      `OTP verification failed (purpose=${params.purpose}, remainingAttempts=${remainingAttempts ?? 0})`,
    );

    throw new AppException('Invalid OTP provided', {
      statusCode: HttpStatus.BAD_REQUEST,
      code: ErrorCode.OTP_INVALID,
      errors: remainingAttempts !== undefined ? [{ remainingAttempts }] : [],
    });
  }
}
