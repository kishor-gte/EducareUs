import { HttpStatus, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import { hashIdentifier } from '../../common/utils/normalization.util';
import { ConsentType, type Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { PasswordService } from '../../infrastructure/security/password.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import type {
  RequestAccountDeletionDto,
  UpdateConsentDto,
} from './dto/consent.dto';

export interface ConsentClientMetadata {
  ipAddress?: string;
  userAgent?: string;
  correlationId?: string;
}

@Injectable()
export class ConsentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly sessionsService: SessionsService,
    private readonly usersService: UsersService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async listActivePolicies() {
    return this.prisma.consentPolicyVersion.findMany({
      where: { isActive: true },
      orderBy: [{ isMandatory: 'desc' }, { consentType: 'asc' }],
      select: {
        id: true,
        consentType: true,
        version: true,
        title: true,
        summary: true,
        documentUrl: true,
        isMandatory: true,
        effectiveFrom: true,
      },
    });
  }

  async recordRegistrationConsents(
    tx: Prisma.TransactionClient,
    userId: string,
    options: {
      termsAccepted: boolean;
      privacyAccepted: boolean;
      marketingOptIn: boolean;
    },
    meta: ConsentClientMetadata,
  ): Promise<void> {
    if (!options.termsAccepted || !options.privacyAccepted) {
      throw new AppException(
        'Terms of service and privacy policy acceptance are mandatory',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.CONSENT_REQUIRED,
        },
      );
    }

    const activePolicies = await tx.consentPolicyVersion.findMany({
      where: { isActive: true },
    });

    const ipHash = meta.ipAddress ? hashIdentifier(meta.ipAddress) : null;
    const ua = meta.userAgent?.slice(0, 512) ?? null;

    for (const policy of activePolicies) {
      let granted = false;
      if (
        policy.consentType === ConsentType.TERMS_OF_SERVICE ||
        policy.consentType === ConsentType.PRIVACY_POLICY ||
        policy.consentType === ConsentType.DATA_PROCESSING
      ) {
        granted = true;
      } else if (policy.consentType === ConsentType.MARKETING_COMMUNICATION) {
        // Optional marketing consent is never preselected
        granted = options.marketingOptIn === true;
      }

      if (granted) {
        await tx.userConsent.upsert({
          where: {
            userId_policyVersionId: {
              userId,
              policyVersionId: policy.id,
            },
          },
          update: {
            isGranted: true,
            acceptedAt: new Date(),
            withdrawnAt: null,
            ipAddressHash: ipHash,
            userAgent: ua,
          },
          create: {
            userId,
            policyVersionId: policy.id,
            isGranted: true,
            ipAddressHash: ipHash,
            userAgent: ua,
          },
        });
      }
    }
  }

  async getUserConsentHistory(userId: string) {
    const consents = await this.prisma.userConsent.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        policyVersion: {
          select: {
            consentType: true,
            version: true,
            title: true,
            isMandatory: true,
            effectiveFrom: true,
          },
        },
      },
    });

    return consents.map((c) => ({
      id: c.id,
      consentType: c.policyVersion.consentType,
      version: c.policyVersion.version,
      title: c.policyVersion.title,
      isMandatory: c.policyVersion.isMandatory,
      isGranted: c.isGranted,
      acceptedAt: c.acceptedAt,
      withdrawnAt: c.withdrawnAt,
      updatedAt: c.updatedAt,
    }));
  }

  async updateOptionalConsent(
    userId: string,
    role: string,
    dto: UpdateConsentDto,
    meta: ConsentClientMetadata,
  ) {
    const policy = await this.prisma.consentPolicyVersion.findFirst({
      where: { consentType: dto.consentType, isActive: true },
      orderBy: { effectiveFrom: 'desc' },
    });

    if (!policy) {
      throw new AppException('Consent policy version not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (policy.isMandatory && !dto.isGranted) {
      throw new AppException(
        'Mandatory service consent cannot be withdrawn while account remains active. Submit an account deletion request instead.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.CONSENT_REQUIRED,
        },
      );
    }

    const now = new Date();
    const record = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.userConsent.upsert({
        where: {
          userId_policyVersionId: {
            userId,
            policyVersionId: policy.id,
          },
        },
        update: {
          isGranted: dto.isGranted,
          acceptedAt: dto.isGranted ? now : undefined,
          withdrawnAt: dto.isGranted ? null : now,
          ipAddressHash: meta.ipAddress ? hashIdentifier(meta.ipAddress) : null,
          userAgent: meta.userAgent?.slice(0, 512) ?? null,
        },
        create: {
          userId,
          policyVersionId: policy.id,
          isGranted: dto.isGranted,
          acceptedAt: now,
          withdrawnAt: dto.isGranted ? null : now,
          ipAddressHash: meta.ipAddress ? hashIdentifier(meta.ipAddress) : null,
          userAgent: meta.userAgent?.slice(0, 512) ?? null,
        },
      });

      if (dto.consentType === ConsentType.MARKETING_COMMUNICATION) {
        await tx.userPreference.updateMany({
          where: { userId },
          data: { marketingOptIn: dto.isGranted },
        });
      }

      return saved;
    });

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: role,
      action: dto.isGranted ? 'CONSENT_GRANTED' : 'CONSENT_WITHDRAWN',
      targetEntity: 'UserConsent',
      targetRecordId: record.id,
      correlationId: meta.correlationId,
      metadata: {
        consentType: dto.consentType,
        version: policy.version,
      },
    });

    return {
      id: record.id,
      consentType: policy.consentType,
      version: policy.version,
      isGranted: record.isGranted,
      acceptedAt: record.acceptedAt,
      withdrawnAt: record.withdrawnAt,
    };
  }

  async requestAccountDeletion(
    userId: string,
    dto: RequestAccountDeletionDto,
    meta: ConsentClientMetadata,
  ) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!user) {
      throw new AppException('User account not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (user.role.code === 'ADMIN') {
      const remainingAdmins =
        await this.usersService.countActiveAdminsExcluding(user.id);
      if (remainingAdmins === 0) {
        throw new AppException(
          'Cannot delete or deactivate the final active administrator account',
          {
            statusCode: HttpStatus.FORBIDDEN,
            code: ErrorCode.LAST_ADMIN_PROTECTED,
          },
        );
      }
    }

    if (user.passwordHash) {
      if (!dto.password) {
        throw new AppException(
          'Current password is required to confirm account deletion',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
      const validPassword = await this.passwordService.verify(
        user.passwordHash,
        dto.password,
      );
      if (!validPassword) {
        throw new AppException('Invalid password confirmation', {
          statusCode: HttpStatus.UNAUTHORIZED,
          code: ErrorCode.INVALID_CREDENTIALS,
        });
      }
    }

    const now = new Date();
    const retentionUntil = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const requestRecord = await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: {
          accountStatus: 'DELETION_PENDING',
          deletionRequestedAt: now,
        },
      });

      return tx.accountDeletionRequest.create({
        data: {
          userId: user.id,
          status: 'PENDING',
          reason: dto.reason?.trim() ?? null,
          identityVerifiedAt: now,
          retentionUntil,
        },
      });
    });

    await this.sessionsService.revokeAllUserSessions({
      userId: user.id,
      actorId: user.id,
      actorRole: user.role.code,
      reason: 'Account deletion requested',
      correlationId: meta.correlationId,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: user.id,
      eventType: 'ACCOUNT_DELETION_REQUESTED',
      severity: 'HIGH',
      description: 'User submitted verified account deletion request.',
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      correlationId: meta.correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId: user.id,
      actorRole: user.role.code,
      action: 'ACCOUNT_DELETION_REQUESTED',
      targetEntity: 'AccountDeletionRequest',
      targetRecordId: requestRecord.id,
      statusBefore: user.accountStatus,
      statusAfter: 'DELETION_PENDING',
      correlationId: meta.correlationId,
    });

    return {
      id: requestRecord.id,
      status: requestRecord.status,
      requestedAt: requestRecord.requestedAt,
      retentionUntil: requestRecord.retentionUntil,
    };
  }
}
