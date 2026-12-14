import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ErrorCode, type OtpPurpose } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { maskMobileNumber } from '../../common/utils/normalization.util';
import { appConfig } from '../../config/app.config';
import { authConfig } from '../../config/auth.config';
import type {
  ISmsProvider,
  SmsDeliveryResult,
  SmsOtpPayload,
} from './sms.interface';

export interface CapturedTestSms {
  mobileNumber: string;
  purpose: OtpPurpose;
  otp: string;
  sentAt: Date;
}

@Injectable()
export class SmsService implements ISmsProvider {
  private readonly logger = new Logger(SmsService.name);
  private readonly testInbox = new Map<string, CapturedTestSms>();

  constructor(
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
  ) {}

  async sendOtp(payload: SmsOtpPayload): Promise<SmsDeliveryResult> {
    const provider = this.authCfg.smsProvider;
    const maskedMobile = maskMobileNumber(payload.mobileNumber) ?? '****';

    if (provider === 'test') {
      if (this.appCfg.nodeEnv === 'production') {
        throw new AppException(
          'Test SMS provider is forbidden in production environment',
          {
            statusCode: HttpStatus.SERVICE_UNAVAILABLE,
            code: ErrorCode.PROVIDER_UNAVAILABLE,
          },
        );
      }

      const key = `${payload.purpose}:${payload.mobileNumber}`;
      this.testInbox.set(key, {
        mobileNumber: payload.mobileNumber,
        purpose: payload.purpose,
        otp: payload.otp,
        sentAt: new Date(),
      });

      this.logger.log(
        `[TEST SMS PROVIDER] Captured OTP dispatch for ${maskedMobile} (purpose=${payload.purpose})`,
      );

      return Promise.resolve({
        provider: 'test',
        delivered: true,
        messageId: `test-sms-${Date.now()}`,
      });
    }

    if (provider === 'disabled') {
      throw new AppException('SMS delivery service is currently disabled', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }

    if (
      !this.authCfg.smsApiKey ||
      !this.authCfg.smsSenderId ||
      !this.authCfg.smsTemplateId
    ) {
      this.logger.error(
        `SMS provider "${provider}" missing required credentials (SMS_API_KEY / SMS_SENDER_ID / SMS_TEMPLATE_ID)`,
      );
      throw new AppException(
        'SMS delivery provider is not configured with valid credentials',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    // Authorised gateway integration hook (MSG91 / Twilio) with explicit timeout
    if (provider === 'msg91') {
      return this.dispatchMsg91(payload, maskedMobile);
    }

    throw new AppException(`Unsupported SMS provider: ${provider}`, {
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      code: ErrorCode.PROVIDER_UNAVAILABLE,
    });
  }

  private async dispatchMsg91(
    payload: SmsOtpPayload,
    maskedMobile: string,
  ): Promise<SmsDeliveryResult> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch('https://control.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          authkey: this.authCfg.smsApiKey,
        },
        body: JSON.stringify({
          template_id: this.authCfg.smsTemplateId,
          mobile: payload.mobileNumber.replace('+', ''),
          sender: this.authCfg.smsSenderId,
          otp: payload.otp,
          otp_expiry: Math.ceil(payload.expirySeconds / 60),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      this.logger.log(
        `Dispatched OTP via MSG91 for ${maskedMobile} (purpose=${payload.purpose})`,
      );

      return {
        provider: 'msg91',
        delivered: true,
        messageId: `msg91-${Date.now()}`,
      };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown SMS error';
      this.logger.error(`MSG91 dispatch failed for ${maskedMobile}: ${msg}`);
      throw new AppException(
        'Failed to dispatch SMS OTP via configured provider',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Restricted test-only helper for automated integration verification.
   * Never exposed via HTTP endpoints and throws in production.
   */
  getLastTestOtp(
    mobileNumber: string,
    purpose: OtpPurpose,
  ): string | undefined {
    if (this.appCfg.nodeEnv === 'production') {
      throw new AppException('Not permitted in production', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }
    return this.testInbox.get(`${purpose}:${mobileNumber}`)?.otp;
  }

  clearTestInbox(): void {
    this.testInbox.clear();
  }
}
