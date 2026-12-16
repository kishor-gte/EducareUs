import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { ErrorCode, OtpPurpose } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import {
  hashIdentifier,
  maskMobileNumber,
  normalizeEmail,
  normalizeIndianMobile,
  parseDurationToMs,
  validatePasswordPolicy,
} from '../../common/utils/normalization.util';
import { appConfig } from '../../config/app.config';
import { authConfig } from '../../config/auth.config';
import { Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { MailService } from '../../infrastructure/mail/mail.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CryptoService } from '../../infrastructure/security/crypto.service';
import { PasswordService } from '../../infrastructure/security/password.service';
import { TotpService } from '../../infrastructure/security/totp.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ConsentService } from '../consent/consent.service';
import { RolesService } from '../roles/roles.service';
import {
  type IssuedSessionTokens,
  type SessionClientContext,
  SessionsService,
} from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import { OtpService } from '../verification/otp.service';
import type {
  AdminLoginDto,
  AdminMfaVerifyDto,
  ChangePasswordDto,
  CounselorLoginDto,
  ForgotPasswordDto,
  RegisterStudentDto,
  ResetPasswordDto,
  SendOtpDto,
  StudentLoginDto,
  StudentOtpLoginDto,
  VerifyEmailDto,
  VerifyOtpDto,
} from './dto/auth.dto';

const LOGIN_RATE_LIMIT_MAX_FAILURES = 10;
const LOGIN_RATE_LIMIT_WINDOW_SECONDS = 900;
const MFA_CHALLENGE_TTL_SECONDS = 300;
const MFA_ENROL_TTL_SECONDS = 600;
const TOTP_REPLAY_WINDOW_SECONDS = 90;

interface MfaChallengePayload {
  userId: string;
  role: 'ADMIN';
  createdAt: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(appConfig.KEY)
    private readonly appCfg: ConfigType<typeof appConfig>,
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly passwordService: PasswordService,
    private readonly cryptoService: CryptoService,
    private readonly totpService: TotpService,
    private readonly otpService: OtpService,
    private readonly mailService: MailService,
    private readonly sessionsService: SessionsService,
    private readonly rolesService: RolesService,
    private readonly usersService: UsersService,
    private readonly consentService: ConsentService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async checkLoginRateLimit(identifier: string): Promise<void> {
    try {
      const key = `auth:ratelimit:login:${hashIdentifier(identifier.toLowerCase())}`;
      const raw = await this.redisService.getClient().get(key);
      if (raw && Number(raw) >= LOGIN_RATE_LIMIT_MAX_FAILURES) {
        throw new AppException(
          'Too many failed login attempts. Please try again later.',
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            code: ErrorCode.RATE_LIMIT_EXCEEDED,
          },
        );
      }
    } catch (error) {
      if (error instanceof AppException) {
        throw error;
      }
      throw new AppException(
        'Authentication security service is temporarily unavailable',
        {
          statusCode: HttpStatus.SERVICE_UNAVAILABLE,
          code: ErrorCode.SERVICE_UNAVAILABLE,
        },
      );
    }
  }

  private async recordFailedLogin(identifier: string): Promise<void> {
    try {
      const client = this.redisService.getClient();
      const key = `auth:ratelimit:login:${hashIdentifier(identifier.toLowerCase())}`;
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, LOGIN_RATE_LIMIT_WINDOW_SECONDS);
      }
    } catch {
      // Do not mask primary auth failure
    }
  }

  private async clearLoginRateLimit(identifier: string): Promise<void> {
    try {
      const key = `auth:ratelimit:login:${hashIdentifier(identifier.toLowerCase())}`;
      await this.redisService.getClient().del(key);
    } catch {
      // Ignore cleanup failures
    }
  }

  private assertActiveAccountStatus(status: string): void {
    switch (status) {
      case 'ACTIVE':
        return;
      case 'PENDING_VERIFICATION':
        throw new AppException(
          'Account verification is required before signing in',
          {
            statusCode: HttpStatus.FORBIDDEN,
            code: ErrorCode.ACCOUNT_UNVERIFIED,
          },
        );
      case 'SUSPENDED':
        throw new AppException('This account has been suspended', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_SUSPENDED,
        });
      case 'DEACTIVATED':
        throw new AppException('This account has been deactivated', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_DEACTIVATED,
        });
      case 'DELETION_PENDING':
        throw new AppException('This account is pending deletion', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_DELETION_PENDING,
        });
      default:
        throw new AppException('Account is not eligible for login', {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        });
    }
  }

  async registerStudent(
    dto: RegisterStudentDto,
    context: SessionClientContext,
  ) {
    if (dto.password !== dto.confirmPassword) {
      throw new AppException(
        'Password and confirmation password do not match',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          errors: [
            {
              field: 'confirmPassword',
              messages: ['confirmPassword must match password'],
            },
          ],
        },
      );
    }

    if (!dto.termsAccepted || !dto.privacyAccepted) {
      throw new AppException(
        'Terms of service and privacy policy acceptance are mandatory',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.CONSENT_REQUIRED,
        },
      );
    }

    const mobileNumber = normalizeIndianMobile(dto.mobileNumber);
    const normalizedEmail = dto.email ? normalizeEmail(dto.email) : null;
    const fullName = dto.fullName.trim();
    const passwordHash = await this.passwordService.hash(dto.password);
    const studentRole = await this.rolesService.findByCodeOrThrow('STUDENT');

    let userId: string;
    let isRecovery = false;

    try {
      const existingByMobile = await this.prisma.user.findUnique({
        where: { mobileNumber },
        include: { role: true },
      });

      if (normalizedEmail) {
        const existingByEmail = await this.prisma.user.findUnique({
          where: { email: normalizedEmail },
        });
        if (
          existingByEmail &&
          (!existingByMobile || existingByEmail.id !== existingByMobile.id)
        ) {
          throw new AppException(
            'An account with these details already exists',
            {
              statusCode: HttpStatus.CONFLICT,
              code: ErrorCode.CONFLICT,
            },
          );
        }
      }

      if (existingByMobile) {
        if (
          existingByMobile.accountStatus !== 'PENDING_VERIFICATION' ||
          existingByMobile.mobileVerifiedAt !== null ||
          existingByMobile.role.code !== 'STUDENT'
        ) {
          throw new AppException(
            'An account with this mobile number already exists',
            {
              statusCode: HttpStatus.CONFLICT,
              code: ErrorCode.CONFLICT,
            },
          );
        }

        // Incomplete registration recovery for unverified PENDING_VERIFICATION student
        isRecovery = true;
        userId = existingByMobile.id;

        await this.prisma.$transaction(async (tx) => {
          await tx.user.update({
            where: { id: existingByMobile.id },
            data: {
              email: normalizedEmail ?? undefined,
              passwordHash,
              passwordChangedAt: new Date(),
            },
          });
          await tx.userProfile.upsert({
            where: { userId: existingByMobile.id },
            update: { fullName },
            create: { userId: existingByMobile.id, fullName },
          });
          await this.consentService.recordRegistrationConsents(
            tx,
            existingByMobile.id,
            {
              termsAccepted: dto.termsAccepted,
              privacyAccepted: dto.privacyAccepted,
              marketingOptIn: Boolean(dto.marketingOptIn),
            },
            context,
          );
        });
      } else {
        const created = await this.prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              mobileNumber,
              email: normalizedEmail ?? undefined,
              passwordHash,
              roleId: studentRole.id,
              accountStatus: 'PENDING_VERIFICATION',
              passwordChangedAt: new Date(),
            },
          });

          await tx.userProfile.create({
            data: {
              userId: user.id,
              fullName,
            },
          });

          await tx.studentProfile.create({
            data: {
              userId: user.id,
              completionStatus: 'INCOMPLETE',
              completionPercentage: 0,
              pendingSections: [
                'account_verification',
                'basic_info',
                'location',
                'current_education',
                'academic_history',
                'education_preferences',
              ],
            },
          });

          await tx.userPreference.create({
            data: {
              userId: user.id,
              marketingOptIn: Boolean(dto.marketingOptIn),
            },
          });

          await this.consentService.recordRegistrationConsents(
            tx,
            user.id,
            {
              termsAccepted: dto.termsAccepted,
              privacyAccepted: dto.privacyAccepted,
              marketingOptIn: Boolean(dto.marketingOptIn),
            },
            context,
          );

          return user;
        });

        userId = created.id;
      }
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new AppException('An account with these details already exists', {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        });
      }
      throw error;
    }

    const otpDispatch = await this.otpService.sendOtp({
      identifier: mobileNumber,
      purpose: OtpPurpose.REGISTRATION,
      userId,
      email: normalizedEmail ?? undefined,
      ipAddress: context.ipAddress,
    });

    if (normalizedEmail) {
      await this.dispatchEmailVerificationToken(userId, normalizedEmail).catch(
        (err: unknown) => {
          const msg =
            err instanceof Error ? err.message : 'Mail dispatch error';
          this.logger.warn(
            `Email verification dispatch deferred for user ${userId}: ${msg}`,
          );
        },
      );
    }

    await this.auditLogsService.recordSecurityEvent({
      userId,
      eventType: isRecovery
        ? 'STUDENT_REGISTRATION_RESUMED'
        : 'STUDENT_REGISTERED',
      severity: 'INFO',
      description: 'Pending student account created/resumed; mobile OTP sent.',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'STUDENT',
      action: isRecovery
        ? 'STUDENT_REGISTRATION_RESUMED'
        : 'STUDENT_REGISTERED',
      targetEntity: 'User',
      targetRecordId: userId,
      statusAfter: 'PENDING_VERIFICATION',
      correlationId: context.correlationId,
    });

    return {
      userId,
      accountStatus: 'PENDING_VERIFICATION',
      verificationRequired: true,
      maskedMobileNumber: maskMobileNumber(mobileNumber),
      otpExpiresInSeconds: otpDispatch.expiresInSeconds,
      resendCooldownSeconds: otpDispatch.cooldownSeconds,
    };
  }

  async sendOtp(dto: SendOtpDto, context: SessionClientContext) {
    const mobileNumber = normalizeIndianMobile(dto.mobileNumber);

    if (dto.purpose === OtpPurpose.LOGIN) {
      const user = await this.prisma.user.findUnique({
        where: { mobileNumber },
        include: { role: true },
      });

      if (!user || user.role.code !== 'STUDENT') {
        // Enumeration-safe response for unknown/non-student mobile numbers
        return {
          dispatched: true,
          expiresInSeconds: this.authCfg.otpExpirySeconds,
          cooldownSeconds: this.authCfg.otpResendCooldownSeconds,
        };
      }

      this.assertActiveAccountStatus(user.accountStatus);
      const result = await this.otpService.sendOtp({
        identifier: mobileNumber,
        purpose: OtpPurpose.LOGIN,
        userId: user.id,
        email: user.email ?? undefined,
        ipAddress: context.ipAddress,
      });

      return { dispatched: true, ...result };
    }

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber },
      include: { role: true },
    });

    if (!user || user.role.code !== 'STUDENT') {
      return {
        dispatched: true,
        expiresInSeconds: this.authCfg.otpExpirySeconds,
        cooldownSeconds: this.authCfg.otpResendCooldownSeconds,
      };
    }

    const result = await this.otpService.sendOtp({
      identifier: mobileNumber,
      purpose: dto.purpose,
      userId: user.id,
      email: user.email ?? undefined,
      ipAddress: context.ipAddress,
    });

    return { dispatched: true, ...result };
  }

  async verifyOtpAndActivate(
    dto: VerifyOtpDto,
    context: SessionClientContext,
  ): Promise<{
    tokens: IssuedSessionTokens;
    user: Awaited<ReturnType<UsersService['findSanitizedAccountSummary']>>;
  }> {
    if (dto.purpose === OtpPurpose.LOGIN) {
      throw new AppException('Use /auth/student/login/otp for OTP login', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const mobileNumber = normalizeIndianMobile(dto.mobileNumber);

    let verification: { verified: boolean; userId?: string };
    try {
      verification = await this.otpService.verifyOtp({
        identifier: mobileNumber,
        purpose: dto.purpose,
        otp: dto.otp,
      });
    } catch (error) {
      const existing = await this.prisma.user.findUnique({
        where: { mobileNumber },
        select: { id: true },
      });
      if (existing) {
        await this.auditLogsService.recordSecurityEvent({
          userId: existing.id,
          eventType: 'OTP_VERIFICATION_FAILED',
          severity: 'LOW',
          description: `OTP verification failed for purpose=${dto.purpose}`,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          correlationId: context.correlationId,
        });
      }
      throw error;
    }

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber },
      include: { role: true },
    });

    if (
      !user ||
      user.role.code !== 'STUDENT' ||
      (verification.userId && verification.userId !== user.id)
    ) {
      throw new AppException('Invalid verification request', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.OTP_INVALID,
      });
    }

    if (
      user.accountStatus === 'SUSPENDED' ||
      user.accountStatus === 'DEACTIVATED' ||
      user.accountStatus === 'DELETION_PENDING'
    ) {
      this.assertActiveAccountStatus(user.accountStatus);
    }

    const now = new Date();
    const prevStatus = user.accountStatus;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        mobileVerifiedAt: user.mobileVerifiedAt ?? now,
        accountStatus: 'ACTIVE',
        lastLoginAt: now,
      },
    });

    if (prevStatus === 'PENDING_VERIFICATION' && user.email) {
      await this.mailService
        .enqueueEmail(
          {
            to: user.email,
            subject: 'Thank you for registering with EducareUs',
            template: 'REGISTRATION_WELCOME',
            textBody:
              'Thank you for registering with EducareUs! Your student account is now active. You can sign in anytime to explore colleges, courses, entrance examinations, and career pathways across India.',
          },
          `welcome-${user.id}`,
        )
        .catch((err: unknown) => {
          const msg =
            err instanceof Error ? err.message : 'Mail dispatch error';
          this.logger.warn(
            `Welcome email dispatch deferred for user ${user.id}: ${msg}`,
          );
        });
    }

    const tokens = await this.sessionsService.createSession({
      userId: user.id,
      role: 'STUDENT',
      mfaVerified: false,
      context: { ...context, deviceName: dto.deviceName },
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: user.id,
      eventType: 'MOBILE_VERIFIED',
      severity: 'INFO',
      description: 'Student mobile number verified and account activated.',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'STUDENT',
      action: 'ACCOUNT_VERIFIED',
      targetEntity: 'User',
      targetRecordId: user.id,
      statusBefore: prevStatus,
      statusAfter: 'ACTIVE',
      correlationId: context.correlationId,
    });

    const summary = await this.usersService.findSanitizedAccountSummary(
      user.id,
    );
    return { tokens, user: summary };
  }

  async loginStudentWithPassword(
    dto: StudentLoginDto,
    context: SessionClientContext,
  ): Promise<{
    tokens: IssuedSessionTokens;
    user: Awaited<ReturnType<UsersService['findSanitizedAccountSummary']>>;
  }> {
    if (!dto.email && !dto.mobileNumber) {
      throw new AppException('Either email or mobileNumber must be provided', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const normalizedEmail = dto.email ? normalizeEmail(dto.email) : undefined;
    const normalizedMobile = dto.mobileNumber
      ? normalizeIndianMobile(dto.mobileNumber)
      : undefined;
    const rateKey = normalizedEmail ?? normalizedMobile!;

    await this.checkLoginRateLimit(rateKey);

    const user = await this.prisma.user.findFirst({
      where: normalizedEmail
        ? { email: normalizedEmail }
        : { mobileNumber: normalizedMobile },
      include: { role: true },
    });

    // Reject unknown users, passwordless users, AND ADMIN accounts on student login endpoint
    if (!user || !user.passwordHash || user.role.code !== 'STUDENT') {
      await this.recordFailedLogin(rateKey);
      await this.auditLogsService.recordLoginAttempt({
        userId: user?.id ?? null,
        identifier: rateKey,
        channel: normalizedEmail
          ? 'STUDENT_EMAIL_PASSWORD'
          : 'STUDENT_MOBILE_PASSWORD',
        isSuccess: false,
        failureReason:
          user && user.role.code !== 'STUDENT'
            ? 'ROLE_MISMATCH'
            : 'INVALID_CREDENTIALS',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    const passwordValid = await this.passwordService.verify(
      user.passwordHash,
      dto.password,
    );

    if (!passwordValid) {
      await this.recordFailedLogin(rateKey);
      await this.auditLogsService.recordLoginAttempt({
        userId: user.id,
        identifier: rateKey,
        channel: normalizedEmail
          ? 'STUDENT_EMAIL_PASSWORD'
          : 'STUDENT_MOBILE_PASSWORD',
        isSuccess: false,
        failureReason: 'WRONG_PASSWORD',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      await this.auditLogsService.recordSecurityEvent({
        userId: user.id,
        eventType: 'LOGIN_FAILED',
        severity: 'LOW',
        description: 'Student login failed due to invalid password.',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    this.assertActiveAccountStatus(user.accountStatus);

    if (user.mobileNumber && !user.mobileVerifiedAt) {
      throw new AppException(
        'Mobile verification is required before signing in',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCOUNT_UNVERIFIED,
        },
      );
    }

    await this.clearLoginRateLimit(rateKey);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.sessionsService.createSession({
      userId: user.id,
      role: 'STUDENT',
      mfaVerified: false,
      context: { ...context, deviceName: dto.deviceName },
    });

    await this.auditLogsService.recordLoginAttempt({
      userId: user.id,
      identifier: rateKey,
      channel: normalizedEmail
        ? 'STUDENT_EMAIL_PASSWORD'
        : 'STUDENT_MOBILE_PASSWORD',
      isSuccess: true,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });
    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'STUDENT',
      action: 'STUDENT_LOGIN',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId: context.correlationId,
    });

    const summary = await this.usersService.findSanitizedAccountSummary(
      user.id,
    );
    return { tokens, user: summary };
  }

  async loginCounselorWithPassword(
    dto: CounselorLoginDto,
    context: SessionClientContext,
  ): Promise<{
    tokens: IssuedSessionTokens;
    user: Awaited<ReturnType<UsersService['findSanitizedAccountSummary']>>;
  }> {
    const email = normalizeEmail(dto.email);
    await this.checkLoginRateLimit(`counselor:${email}`);

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (
      !user ||
      !user.passwordHash ||
      user.role.code !== 'COUNSELOR' ||
      user.deletedAt
    ) {
      await this.recordFailedLogin(`counselor:${email}`);
      await this.auditLogsService.recordLoginAttempt({
        userId: user?.id ?? null,
        identifier: email,
        channel: 'COUNSELOR_EMAIL_PASSWORD',
        isSuccess: false,
        failureReason:
          user && user.role.code !== 'COUNSELOR'
            ? 'ROLE_MISMATCH'
            : 'INVALID_CREDENTIALS',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    const passwordValid = await this.passwordService.verify(
      user.passwordHash,
      dto.password,
    );

    if (!passwordValid) {
      await this.recordFailedLogin(`counselor:${email}`);
      await this.auditLogsService.recordLoginAttempt({
        userId: user.id,
        identifier: email,
        channel: 'COUNSELOR_EMAIL_PASSWORD',
        isSuccess: false,
        failureReason: 'WRONG_PASSWORD',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      await this.auditLogsService.recordSecurityEvent({
        userId: user.id,
        eventType: 'LOGIN_FAILED',
        severity: 'LOW',
        description: 'Counselor login failed due to invalid password.',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    this.assertActiveAccountStatus(user.accountStatus);

    await this.clearLoginRateLimit(`counselor:${email}`);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.sessionsService.createSession({
      userId: user.id,
      role: 'COUNSELOR',
      mfaVerified: false,
      context: { ...context, deviceName: dto.deviceName },
    });

    await this.auditLogsService.recordLoginAttempt({
      userId: user.id,
      identifier: email,
      channel: 'COUNSELOR_EMAIL_PASSWORD',
      isSuccess: true,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });
    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'COUNSELOR',
      action: 'COUNSELOR_LOGIN',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId: context.correlationId,
    });

    const summary = await this.usersService.findSanitizedAccountSummary(
      user.id,
    );
    return { tokens, user: summary };
  }

  async loginStudentWithOtp(
    dto: StudentOtpLoginDto,
    context: SessionClientContext,
  ): Promise<{
    tokens: IssuedSessionTokens;
    user: Awaited<ReturnType<UsersService['findSanitizedAccountSummary']>>;
  }> {
    const mobileNumber = normalizeIndianMobile(dto.mobileNumber);
    await this.checkLoginRateLimit(mobileNumber);

    const user = await this.prisma.user.findUnique({
      where: { mobileNumber },
      include: { role: true },
    });

    if (!user || user.role.code !== 'STUDENT') {
      await this.recordFailedLogin(mobileNumber);
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    this.assertActiveAccountStatus(user.accountStatus);

    try {
      await this.otpService.verifyOtp({
        identifier: mobileNumber,
        purpose: OtpPurpose.LOGIN,
        otp: dto.otp,
      });
    } catch (error) {
      await this.recordFailedLogin(mobileNumber);
      await this.auditLogsService.recordLoginAttempt({
        userId: user.id,
        identifier: mobileNumber,
        channel: 'STUDENT_MOBILE_OTP',
        isSuccess: false,
        failureReason: 'OTP_INVALID',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw error;
    }

    await this.clearLoginRateLimit(mobileNumber);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.sessionsService.createSession({
      userId: user.id,
      role: 'STUDENT',
      mfaVerified: false,
      context: { ...context, deviceName: dto.deviceName },
    });

    await this.auditLogsService.recordLoginAttempt({
      userId: user.id,
      identifier: mobileNumber,
      channel: 'STUDENT_MOBILE_OTP',
      isSuccess: true,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });
    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'STUDENT',
      action: 'STUDENT_OTP_LOGIN',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId: context.correlationId,
    });

    const summary = await this.usersService.findSanitizedAccountSummary(
      user.id,
    );
    return { tokens, user: summary };
  }

  async loginAdmin(
    dto: AdminLoginDto,
    context: SessionClientContext,
  ): Promise<
    | {
        mfaRequired: true;
        challengeToken: string;
        expiresInSeconds: number;
      }
    | {
        mfaRequired: false;
        mfaEnrolmentRequired: boolean;
        tokens: IssuedSessionTokens;
        user: Awaited<ReturnType<UsersService['findSanitizedAccountSummary']>>;
      }
  > {
    const email = normalizeEmail(dto.email);
    await this.checkLoginRateLimit(`admin:${email}`);

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || !user.passwordHash || user.role.code !== 'ADMIN') {
      await this.recordFailedLogin(`admin:${email}`);
      await this.auditLogsService.recordLoginAttempt({
        userId: user?.id ?? null,
        identifier: email,
        channel: 'ADMIN_LOGIN',
        isSuccess: false,
        failureReason:
          user && user.role.code !== 'ADMIN'
            ? 'ROLE_MISMATCH'
            : 'INVALID_CREDENTIALS',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    const passwordValid = await this.passwordService.verify(
      user.passwordHash,
      dto.password,
    );
    if (!passwordValid) {
      await this.recordFailedLogin(`admin:${email}`);
      await this.auditLogsService.recordLoginAttempt({
        userId: user.id,
        identifier: email,
        channel: 'ADMIN_LOGIN',
        isSuccess: false,
        failureReason: 'WRONG_PASSWORD',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      await this.auditLogsService.recordSecurityEvent({
        userId: user.id,
        eventType: 'ADMIN_LOGIN_FAILED',
        severity: 'MEDIUM',
        description: 'Administrator login failed due to invalid password.',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
      throw new AppException('Invalid credentials', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    this.assertActiveAccountStatus(user.accountStatus);
    await this.clearLoginRateLimit(`admin:${email}`);

    if (user.mfaEnabled) {
      const challengeToken = this.cryptoService.generateSecureToken(32);
      const challengeHash = this.cryptoService.sha256(challengeToken);
      const challengePayload: MfaChallengePayload = {
        userId: user.id,
        role: 'ADMIN',
        createdAt: new Date().toISOString(),
      };

      await this.redisService
        .getClient()
        .set(
          `auth:mfa:challenge:${challengeHash}`,
          JSON.stringify(challengePayload),
          'EX',
          MFA_CHALLENGE_TTL_SECONDS,
        );

      return {
        mfaRequired: true,
        challengeToken,
        expiresInSeconds: MFA_CHALLENGE_TTL_SECONDS,
      };
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.sessionsService.createSession({
      userId: user.id,
      role: 'ADMIN',
      mfaVerified: false,
      context: { ...context, deviceName: dto.deviceName },
    });

    await this.auditLogsService.recordLoginAttempt({
      userId: user.id,
      identifier: email,
      channel: 'ADMIN_LOGIN',
      isSuccess: true,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });
    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'ADMIN',
      action: 'ADMIN_LOGIN_MFA_PENDING_ENROLMENT',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId: context.correlationId,
    });

    const summary = await this.usersService.findSanitizedAccountSummary(
      user.id,
    );
    return {
      mfaRequired: false,
      mfaEnrolmentRequired: true,
      tokens,
      user: summary,
    };
  }

  async enrollAdminMfa(userId: string, correlationId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user || user.role.code !== 'ADMIN') {
      throw new AppException('Administrator account not found', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.ACCESS_DENIED,
      });
    }

    if (user.mfaEnabled) {
      throw new AppException('MFA is already enabled on this account', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.MFA_ALREADY_ENABLED,
      });
    }

    const secret = this.totpService.generateSecret();
    const encryptedSecret = this.cryptoService.encryptAesGcm(
      secret,
      this.authCfg.mfaEncryptionKey,
    );

    await this.redisService
      .getClient()
      .set(
        `auth:mfa:enroll:${user.id}`,
        encryptedSecret,
        'EX',
        MFA_ENROL_TTL_SECONDS,
      );

    const otpauthUri = this.totpService.buildOtpAuthUri(
      user.email ?? user.id,
      secret,
      this.appCfg.appName,
    );

    await this.auditLogsService.recordSecurityEvent({
      userId: user.id,
      eventType: 'ADMIN_MFA_ENROLMENT_INITIATED',
      severity: 'INFO',
      description: 'Administrator initiated TOTP MFA enrolment.',
      correlationId,
    });

    return {
      method: 'TOTP',
      otpauthUri,
      manualEntryKey: secret,
      expiresInSeconds: MFA_ENROL_TTL_SECONDS,
    };
  }

  async confirmAdminMfa(
    userId: string,
    sessionId: string,
    totpCode: string,
    correlationId?: string,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user || user.role.code !== 'ADMIN') {
      throw new AppException('Administrator account not found', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.ACCESS_DENIED,
      });
    }

    if (user.mfaEnabled) {
      throw new AppException('MFA is already enabled on this account', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.MFA_ALREADY_ENABLED,
      });
    }

    const client = this.redisService.getClient();
    const encryptedSecret = await client.get(`auth:mfa:enroll:${user.id}`);
    if (!encryptedSecret) {
      throw new AppException(
        'MFA enrolment session has expired. Start enrolment again.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.MFA_INVALID,
        },
      );
    }

    const secret = this.cryptoService.decryptAesGcm(
      encryptedSecret,
      this.authCfg.mfaEncryptionKey,
    );
    const verification = this.totpService.verifyToken(secret, totpCode);

    if (!verification.valid || verification.matchedCounter === undefined) {
      throw new AppException('Invalid TOTP verification code', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.MFA_INVALID,
      });
    }

    const recoveryCodes = this.totpService.generateRecoveryCodes(8);
    const recoveryHashes = recoveryCodes.map((code) =>
      this.cryptoService.hmacSha256(code, this.authCfg.otpHashSecret),
    );

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        mfaEnabled: true,
        mfaEnrolledAt: new Date(),
        mfaSecretEncrypted: encryptedSecret,
        mfaRecoveryCodeHashes: recoveryHashes,
      },
    });

    await client.del(`auth:mfa:enroll:${user.id}`);
    await client.set(
      `auth:mfa:used:${user.id}:${verification.matchedCounter}`,
      '1',
      'EX',
      TOTP_REPLAY_WINDOW_SECONDS,
    );

    const upgradedAccessToken = await this.sessionsService.signAccessToken({
      sub: user.id,
      sid: sessionId,
      role: 'ADMIN',
      mfaVerified: true,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: user.id,
      eventType: 'ADMIN_MFA_ENABLED',
      severity: 'INFO',
      description: 'Administrator TOTP MFA enabled successfully.',
      correlationId,
    });
    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'ADMIN',
      action: 'ADMIN_MFA_ENABLED',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId,
    });

    return {
      mfaEnabled: true,
      recoveryCodes,
      accessToken: upgradedAccessToken,
    };
  }

  async verifyAdminMfa(
    dto: AdminMfaVerifyDto,
    context: SessionClientContext,
  ): Promise<{
    tokens: IssuedSessionTokens;
    user: Awaited<ReturnType<UsersService['findSanitizedAccountSummary']>>;
  }> {
    if (!dto.totpCode && !dto.recoveryCode) {
      throw new AppException('Either totpCode or recoveryCode is required', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const client = this.redisService.getClient();
    const challengeHash = this.cryptoService.sha256(dto.challengeToken);
    const challengeKey = `auth:mfa:challenge:${challengeHash}`;
    const rawChallenge = await client.get(challengeKey);

    if (!rawChallenge) {
      throw new AppException('MFA challenge is invalid or expired', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.MFA_INVALID,
      });
    }

    const challenge = JSON.parse(rawChallenge) as MfaChallengePayload;
    const user = await this.prisma.user.findUnique({
      where: { id: challenge.userId },
      include: { role: true },
    });

    if (
      !user ||
      user.role.code !== 'ADMIN' ||
      !user.mfaEnabled ||
      !user.mfaSecretEncrypted
    ) {
      throw new AppException('Invalid MFA state', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.MFA_INVALID,
      });
    }

    this.assertActiveAccountStatus(user.accountStatus);

    if (dto.totpCode) {
      const secret = this.cryptoService.decryptAesGcm(
        user.mfaSecretEncrypted,
        this.authCfg.mfaEncryptionKey,
      );
      const verification = this.totpService.verifyToken(secret, dto.totpCode);
      if (!verification.valid || verification.matchedCounter === undefined) {
        await this.auditLogsService.recordSecurityEvent({
          userId: user.id,
          eventType: 'ADMIN_MFA_FAILED',
          severity: 'MEDIUM',
          description: 'Invalid TOTP verification code during admin login.',
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          correlationId: context.correlationId,
        });
        throw new AppException('Invalid MFA code', {
          statusCode: HttpStatus.UNAUTHORIZED,
          code: ErrorCode.MFA_INVALID,
        });
      }

      // Replay prevention within TOTP validity window
      const replayKey = `auth:mfa:used:${user.id}:${verification.matchedCounter}`;
      const claimed = await client.set(
        replayKey,
        '1',
        'EX',
        TOTP_REPLAY_WINDOW_SECONDS,
        'NX',
      );
      if (claimed !== 'OK') {
        await this.auditLogsService.recordSecurityEvent({
          userId: user.id,
          eventType: 'ADMIN_MFA_REPLAY_BLOCKED',
          severity: 'HIGH',
          description: 'Blocked replay attempt of previously used TOTP code.',
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          correlationId: context.correlationId,
        });
        throw new AppException(
          'TOTP code has already been used. Wait for the next code.',
          {
            statusCode: HttpStatus.UNAUTHORIZED,
            code: ErrorCode.MFA_INVALID,
          },
        );
      }
    } else if (dto.recoveryCode) {
      const candidateHash = this.cryptoService.hmacSha256(
        dto.recoveryCode.trim().toUpperCase(),
        this.authCfg.otpHashSecret,
      );
      const matchedIndex = user.mfaRecoveryCodeHashes.findIndex((h) =>
        this.cryptoService.timingSafeEqualHex(h, candidateHash),
      );
      if (matchedIndex === -1) {
        throw new AppException('Invalid MFA recovery code', {
          statusCode: HttpStatus.UNAUTHORIZED,
          code: ErrorCode.MFA_INVALID,
        });
      }
      const remaining = user.mfaRecoveryCodeHashes.filter(
        (_, idx) => idx !== matchedIndex,
      );
      await this.prisma.user.update({
        where: { id: user.id },
        data: { mfaRecoveryCodeHashes: remaining },
      });
    }

    await client.del(challengeKey);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.sessionsService.createSession({
      userId: user.id,
      role: 'ADMIN',
      mfaVerified: true,
      context: { ...context, deviceName: dto.deviceName },
    });

    await this.auditLogsService.recordLoginAttempt({
      userId: user.id,
      identifier: user.email ?? user.id,
      channel: 'ADMIN_LOGIN_MFA',
      isSuccess: true,
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });
    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: 'ADMIN',
      action: 'ADMIN_LOGIN',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId: context.correlationId,
    });

    const summary = await this.usersService.findSanitizedAccountSummary(
      user.id,
    );
    return { tokens, user: summary };
  }

  async sendEmailVerification(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, emailVerifiedAt: true },
    });

    if (!user || !user.email) {
      throw new AppException(
        'No email address is registered for this account',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    if (user.emailVerifiedAt) {
      return { alreadyVerified: true };
    }

    await this.dispatchEmailVerificationToken(user.id, user.email);
    return { sent: true };
  }

  private async dispatchEmailVerificationToken(
    userId: string,
    email: string,
  ): Promise<void> {
    const rawToken = this.cryptoService.generateSecureToken(32);
    const tokenHash = this.cryptoService.sha256(rawToken);
    const ttlMs = parseDurationToMs(
      this.authCfg.emailVerificationExpiry,
      24 * 60 * 60 * 1000,
    );
    const expiresAt = new Date(Date.now() + ttlMs);

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerification.updateMany({
        where: { userId, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      await tx.emailVerification.create({
        data: {
          userId,
          email,
          tokenHash,
          expiresAt,
        },
      });
    });

    await this.mailService.enqueueEmail(
      {
        to: email,
        subject: 'Verify your EducareUs email address',
        template: 'EMAIL_VERIFICATION',
        textBody: `Use the following verification token to verify your EducareUs email address: ${rawToken}`,
        testToken: this.appCfg.nodeEnv === 'production' ? undefined : rawToken,
      },
      `email-verify-${tokenHash.slice(0, 24)}`,
    );
  }

  async verifyEmail(dto: VerifyEmailDto, correlationId?: string) {
    const tokenHash = this.cryptoService.sha256(dto.token);
    const now = new Date();

    const record = await this.prisma.emailVerification.findUnique({
      where: { tokenHash },
      include: { user: { include: { role: true } } },
    });

    if (!record || record.consumedAt || record.expiresAt <= now) {
      throw new AppException(
        'Email verification token is invalid or has expired',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.TOKEN_INVALID,
        },
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.emailVerification.update({
        where: { id: record.id },
        data: { consumedAt: now },
      });
      await tx.user.update({
        where: { id: record.userId },
        data: { emailVerifiedAt: now },
      });
    });

    await this.auditLogsService.recordAudit({
      actorId: record.userId,
      actorRole: record.user.role.code,
      action: 'EMAIL_VERIFIED',
      targetEntity: 'User',
      targetRecordId: record.userId,
      correlationId,
    });

    return { emailVerified: true };
  }

  async forgotPassword(dto: ForgotPasswordDto, context: SessionClientContext) {
    const email = normalizeEmail(dto.email);
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, accountStatus: true },
    });

    if (user && user.email && user.accountStatus === 'ACTIVE') {
      const rawToken = this.cryptoService.generateSecureToken(32);
      const tokenHash = this.cryptoService.sha256(rawToken);
      const ttlMs = parseDurationToMs(
        this.authCfg.passwordResetExpiry,
        30 * 60 * 1000,
      );
      const expiresAt = new Date(Date.now() + ttlMs);

      await this.prisma.$transaction(async (tx) => {
        await tx.passwordResetRequest.updateMany({
          where: { userId: user.id, consumedAt: null },
          data: { consumedAt: new Date() },
        });
        await tx.passwordResetRequest.create({
          data: {
            userId: user.id,
            tokenHash,
            expiresAt,
            requestedIpHash: context.ipAddress
              ? hashIdentifier(context.ipAddress)
              : null,
          },
        });
      });

      await this.mailService.enqueueEmail(
        {
          to: user.email,
          subject: 'EducareUs Password Reset Request',
          template: 'PASSWORD_RESET',
          textBody: `Use the following token to reset your EducareUs password: ${rawToken}`,
          testToken:
            this.appCfg.nodeEnv === 'production' ? undefined : rawToken,
        },
        `pw-reset-${tokenHash.slice(0, 24)}`,
      );

      await this.auditLogsService.recordSecurityEvent({
        userId: user.id,
        eventType: 'PASSWORD_RESET_REQUESTED',
        severity: 'INFO',
        description: 'Password reset token issued.',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
      });
    }

    // Enumeration-safe identical response
    return {
      accepted: true,
      message:
        'If an eligible account matches that email, password reset instructions have been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto, context: SessionClientContext) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new AppException(
        'New password and confirmation password do not match',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    validatePasswordPolicy(dto.newPassword, 'newPassword');
    const tokenHash = this.cryptoService.sha256(dto.token);
    const now = new Date();

    const resetRequest = await this.prisma.passwordResetRequest.findUnique({
      where: { tokenHash },
      include: { user: { include: { role: true } } },
    });

    if (
      !resetRequest ||
      resetRequest.consumedAt ||
      resetRequest.expiresAt <= now
    ) {
      throw new AppException('Password reset token is invalid or has expired', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    const newPasswordHash = await this.passwordService.hash(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.passwordResetRequest.update({
        where: { id: resetRequest.id },
        data: { consumedAt: now },
      });
      await tx.user.update({
        where: { id: resetRequest.userId },
        data: {
          passwordHash: newPasswordHash,
          passwordChangedAt: now,
        },
      });
    });

    await this.sessionsService.revokeAllUserSessions({
      userId: resetRequest.userId,
      actorId: resetRequest.userId,
      actorRole: resetRequest.user.role.code,
      reason: 'Password reset completed',
      correlationId: context.correlationId,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: resetRequest.userId,
      eventType: 'PASSWORD_RESET_COMPLETED',
      severity: 'MEDIUM',
      description: 'Password reset completed and active sessions revoked.',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId: resetRequest.userId,
      actorRole: resetRequest.user.role.code,
      action: 'PASSWORD_RESET',
      targetEntity: 'User',
      targetRecordId: resetRequest.userId,
      correlationId: context.correlationId,
    });

    return { reset: true };
  }

  async changePassword(
    userId: string,
    currentSessionId: string,
    dto: ChangePasswordDto,
    context: SessionClientContext,
  ) {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new AppException(
        'New password and confirmation password do not match',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    validatePasswordPolicy(dto.newPassword, 'newPassword');

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user || !user.passwordHash) {
      throw new AppException(
        'Password authentication is not configured for this account',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const valid = await this.passwordService.verify(
      user.passwordHash,
      dto.currentPassword,
    );
    if (!valid) {
      throw new AppException('Current password is incorrect', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.INVALID_CREDENTIALS,
      });
    }

    const newHash = await this.passwordService.hash(dto.newPassword);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        passwordChangedAt: new Date(),
      },
    });

    await this.sessionsService.revokeAllUserSessions({
      userId: user.id,
      actorId: user.id,
      actorRole: user.role.code,
      reason: 'Password changed by user',
      exceptSessionId: currentSessionId,
      correlationId: context.correlationId,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: user.id,
      eventType: 'PASSWORD_CHANGED',
      severity: 'MEDIUM',
      description:
        'User changed password and other active sessions were revoked.',
      ipAddress: context.ipAddress,
      userAgent: context.userAgent,
      correlationId: context.correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: user.role.code,
      action: 'PASSWORD_CHANGED',
      targetEntity: 'User',
      targetRecordId: user.id,
      correlationId: context.correlationId,
    });

    return { changed: true };
  }

  getCookieConfig() {
    return {
      secure: this.authCfg.authCookieSecure,
      sameSite: this.authCfg.authCookieSameSite,
    };
  }
}
