import { InjectQueue } from '@nestjs/bullmq';
import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { Queue } from 'bullmq';
import * as nodemailer from 'nodemailer';
import {
  MAIL_QUEUE_NAME,
  MAIL_SEND_JOB_NAME,
} from '../../common/constants/app.constants';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { appConfig } from '../../config/app.config';
import { authConfig } from '../../config/auth.config';
import type {
  EmailDeliveryResult,
  EmailDispatchPayload,
  EmailTemplateKind,
} from './mail.interface';

export interface CapturedTestEmail {
  to: string;
  subject: string;
  template: EmailTemplateKind;
  testToken?: string;
  sentAt: Date;
}

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private readonly testOutbox = new Map<string, CapturedTestEmail>();

  constructor(
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
    @InjectQueue(MAIL_QUEUE_NAME)
    private readonly mailQueue: Queue<
      EmailDispatchPayload,
      EmailDeliveryResult
    >,
  ) {}

  onModuleInit(): void {
    this.mailQueue.on('error', (error: Error & { code?: string }) => {
      const detail = error.message || error.code || 'Unknown mail queue error';
      this.logger.error(`BullMQ mail queue error: ${detail}`);
    });
  }

  async enqueueEmail(
    payload: EmailDispatchPayload,
    dedupeKey: string,
  ): Promise<{ jobId: string }> {
    if (this.authCfg.emailProvider === 'disabled') {
      throw new AppException('Email delivery service is currently disabled', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }

    if (
      this.authCfg.emailProvider === 'test' &&
      this.appCfg.nodeEnv === 'production'
    ) {
      throw new AppException(
        'Test email provider is forbidden in production environment',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    // In test mode, capture synchronously as well as queuing so test assertions are race-free
    if (this.authCfg.emailProvider === 'test') {
      this.captureTestEmail(payload);
    }

    const safeJobId = dedupeKey.replace(/:/g, '-');
    const job = await this.mailQueue.add(MAIL_SEND_JOB_NAME, payload, {
      jobId: safeJobId,
    });

    return { jobId: job.id ?? safeJobId };
  }

  async deliverNow(
    payload: EmailDispatchPayload,
  ): Promise<EmailDeliveryResult> {
    const provider = this.authCfg.emailProvider;

    if (provider === 'test') {
      if (this.appCfg.nodeEnv === 'production') {
        throw new AppException(
          'Test email provider is forbidden in production environment',
          {
            statusCode: HttpStatus.SERVICE_UNAVAILABLE,
            code: ErrorCode.PROVIDER_UNAVAILABLE,
          },
        );
      }

      this.captureTestEmail(payload);
      this.logger.log(
        `[TEST EMAIL PROVIDER] Captured ${payload.template} dispatch for ${payload.to}`,
      );

      return {
        provider: 'test',
        delivered: true,
        messageId: `test-mail-${Date.now()}`,
      };
    }

    if (provider === 'disabled') {
      throw new AppException('Email delivery service is currently disabled', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }

    if (
      !this.authCfg.smtpHost ||
      !this.authCfg.smtpUser ||
      !this.authCfg.smtpPassword
    ) {
      this.logger.error(
        'SMTP provider configured without complete credentials',
      );
      throw new AppException('SMTP email provider is not configured', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.PROVIDER_UNAVAILABLE,
      });
    }

    const transporter = nodemailer.createTransport({
      host: this.authCfg.smtpHost,
      port: this.authCfg.smtpPort,
      secure: this.authCfg.smtpPort === 465,
      auth: {
        user: this.authCfg.smtpUser,
        pass: this.authCfg.smtpPassword,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    });

    const info = await transporter.sendMail({
      from: this.authCfg.smtpFrom,
      to: payload.to,
      subject: payload.subject,
      text: payload.textBody,
      html: payload.htmlBody,
    });

    this.logger.log(
      `Dispatched ${payload.template} email via SMTP (messageId=${info.messageId})`,
    );

    return {
      provider: 'smtp',
      delivered: true,
      messageId: info.messageId,
    };
  }

  private captureTestEmail(payload: EmailDispatchPayload): void {
    this.testOutbox.set(`${payload.template}:${payload.to}`, {
      to: payload.to,
      subject: payload.subject,
      template: payload.template,
      testToken: payload.testToken,
      sentAt: new Date(),
    });
  }

  getLastTestEmail(
    to: string,
    template: EmailTemplateKind,
  ): CapturedTestEmail | undefined {
    if (this.appCfg.nodeEnv === 'production') {
      throw new AppException('Not permitted in production', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }
    return this.testOutbox.get(`${template}:${to.toLowerCase()}`);
  }

  clearTestOutbox(): void {
    this.testOutbox.clear();
  }
}
