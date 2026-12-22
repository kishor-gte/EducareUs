import { HttpStatus, Injectable } from '@nestjs/common';
import {
  createPaginatedResult,
  ErrorCode,
  type PaginatedResult,
  SortOrder,
} from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import {
  normalizeEmail,
  normalizeIndianMobile,
  validatePasswordPolicy,
} from '../../common/utils/normalization.util';
import {
  AccountStatus,
  Prisma,
  SessionStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { PasswordService } from '../../infrastructure/security/password.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { SessionsService } from '../sessions/sessions.service';
import type {
  AdminListCounselorsQueryDto,
  CounselorActionReasonDto,
  CreateCounselorDto,
  ReassignCounselorStudentsDto,
  ResetCounselorPasswordDto,
  SuspendCounselorDto,
  UpdateCounselorDto,
} from './dto/admin-counselors.dto';

export interface AdminCounselorItem {
  userId: string;
  fullName: string | null;
  email: string | null;
  mobileNumber: string | null;
  accountStatus: AccountStatus;
  mobileVerified: boolean;
  emailVerified: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  suspendedAt: Date | null;
  suspensionReason: string | null;
  activeSessionsCount: number;
  assignedStudentsCount: number;
}

@Injectable()
export class AdminCounselorsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly sessionsService: SessionsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private async ensureCounselorRole() {
    return this.prisma.role.upsert({
      where: { code: 'COUNSELOR' },
      update: { isActive: true },
      create: {
        code: 'COUNSELOR',
        name: 'Counselor',
        description:
          'Platform counselor who guides students on academic pathways, admissions, and examinations',
        isSystemRole: true,
        isActive: true,
      },
    });
  }

  private async ensureTargetCounselor(counselorUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: counselorUserId },
      include: {
        role: true,
        userProfile: true,
        _count: {
          select: {
            sessions: {
              where: {
                status: SessionStatus.ACTIVE,
                revokedAt: null,
                expiresAt: { gt: new Date() },
              },
            },
          },
        },
      },
    });

    if (!user || user.role.code !== 'COUNSELOR' || user.deletedAt) {
      throw new AppException('Counselor account not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return user;
  }

  private mapCounselorItem(user: {
    id: string;
    email: string | null;
    mobileNumber: string | null;
    accountStatus: AccountStatus;
    mobileVerifiedAt: Date | null;
    emailVerifiedAt: Date | null;
    lastLoginAt: Date | null;
    createdAt: Date;
    suspendedAt: Date | null;
    suspensionReason: string | null;
    userProfile: { fullName: string } | null;
    _count?: { sessions: number; assignedStudents?: number };
  }): AdminCounselorItem {
    return {
      userId: user.id,
      fullName: user.userProfile?.fullName ?? null,
      email: user.email,
      mobileNumber: user.mobileNumber,
      accountStatus: user.accountStatus,
      mobileVerified: Boolean(user.mobileVerifiedAt),
      emailVerified: Boolean(user.emailVerifiedAt),
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
      suspendedAt: user.suspendedAt,
      suspensionReason: user.suspensionReason,
      activeSessionsCount: user._count?.sessions ?? 0,
      assignedStudentsCount: user._count?.assignedStudents ?? 0,
    };
  }

  async listCounselors(
    query: AdminListCounselorsQueryDto,
  ): Promise<PaginatedResult<AdminCounselorItem>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      role: { code: 'COUNSELOR' },
      deletedAt: null,
    };

    if (query.accountStatus) {
      where.accountStatus = query.accountStatus;
    }

    if (query.search) {
      const term = query.search.trim();
      where.OR = [
        { email: { contains: term, mode: 'insensitive' } },
        { mobileNumber: { contains: term, mode: 'insensitive' } },
        {
          userProfile: {
            fullName: { contains: term, mode: 'insensitive' },
          },
        },
      ];
    }

    const orderDirection = query.sortOrder === SortOrder.ASC ? 'asc' : 'desc';
    const orderBy: Prisma.UserOrderByWithRelationInput =
      query.sortBy === 'lastLoginAt'
        ? { lastLoginAt: orderDirection }
        : query.sortBy === 'accountStatus'
          ? { accountStatus: orderDirection }
          : { createdAt: orderDirection };

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          userProfile: { select: { fullName: true } },
          _count: {
            select: {
              assignedStudents: true,
              sessions: {
                where: {
                  status: SessionStatus.ACTIVE,
                  revokedAt: null,
                  expiresAt: { gt: new Date() },
                },
              },
            },
          },
        },
      }),
    ]);

    return createPaginatedResult(
      users.map((u) => this.mapCounselorItem(u)),
      total,
      page,
      limit,
    );
  }

  async createCounselor(
    dto: CreateCounselorDto,
    actorId: string,
    correlationId?: string,
  ): Promise<AdminCounselorItem> {
    const email = normalizeEmail(dto.email);
    const mobileNumber = normalizeIndianMobile(dto.mobileNumber);
    const fullName = dto.fullName.trim();
    validatePasswordPolicy(dto.password, 'password');

    const [existingEmail, existingMobile] = await Promise.all([
      this.prisma.user.findUnique({ where: { email }, select: { id: true } }),
      this.prisma.user.findUnique({
        where: { mobileNumber },
        select: { id: true },
      }),
    ]);

    if (existingEmail) {
      throw new AppException(
        'An account with this email address already exists',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
          errors: [
            { field: 'email', messages: ['Email address is already in use'] },
          ],
        },
      );
    }

    if (existingMobile) {
      throw new AppException(
        'An account with this phone number already exists',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
          errors: [
            {
              field: 'mobileNumber',
              messages: ['Phone number is already in use'],
            },
          ],
        },
      );
    }

    const counselorRole = await this.ensureCounselorRole();
    const passwordHash = await this.passwordService.hash(dto.password);
    const now = new Date();

    const created = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          mobileNumber,
          passwordHash,
          roleId: counselorRole.id,
          accountStatus: AccountStatus.ACTIVE,
          emailVerifiedAt: now,
          mobileVerifiedAt: now,
          passwordChangedAt: now,
          userProfile: {
            create: {
              fullName,
            },
          },
        },
        include: {
          userProfile: { select: { fullName: true } },
        },
      });
      return user;
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_COUNSELOR_CREATED',
      targetEntity: 'User',
      targetRecordId: created.id,
      statusAfter: created.accountStatus,
      correlationId,
      metadata: {
        email,
        mobileNumber,
        fullName,
      },
    });

    return this.mapCounselorItem({
      ...created,
      _count: { sessions: 0 },
    });
  }

  async updateCounselor(
    counselorUserId: string,
    dto: UpdateCounselorDto,
    actorId: string,
    correlationId?: string,
  ): Promise<AdminCounselorItem> {
    const existing = await this.ensureTargetCounselor(counselorUserId);

    const nextEmail =
      dto.email !== undefined ? normalizeEmail(dto.email) : existing.email;
    const nextMobile =
      dto.mobileNumber !== undefined
        ? normalizeIndianMobile(dto.mobileNumber)
        : existing.mobileNumber;
    const nextFullName =
      dto.fullName !== undefined
        ? dto.fullName.trim()
        : (existing.userProfile?.fullName ?? '');

    if (nextEmail && nextEmail !== existing.email) {
      const conflict = await this.prisma.user.findUnique({
        where: { email: nextEmail },
        select: { id: true },
      });
      if (conflict && conflict.id !== counselorUserId) {
        throw new AppException(
          'An account with this email address already exists',
          {
            statusCode: HttpStatus.CONFLICT,
            code: ErrorCode.CONFLICT,
            errors: [
              { field: 'email', messages: ['Email address is already in use'] },
            ],
          },
        );
      }
    }

    if (nextMobile && nextMobile !== existing.mobileNumber) {
      const conflict = await this.prisma.user.findUnique({
        where: { mobileNumber: nextMobile },
        select: { id: true },
      });
      if (conflict && conflict.id !== counselorUserId) {
        throw new AppException(
          'An account with this phone number already exists',
          {
            statusCode: HttpStatus.CONFLICT,
            code: ErrorCode.CONFLICT,
            errors: [
              {
                field: 'mobileNumber',
                messages: ['Phone number is already in use'],
              },
            ],
          },
        );
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: counselorUserId },
      data: {
        email: nextEmail,
        mobileNumber: nextMobile,
        userProfile: existing.userProfile
          ? { update: { fullName: nextFullName } }
          : { create: { fullName: nextFullName } },
      },
      include: {
        userProfile: { select: { fullName: true } },
        _count: {
          select: {
            sessions: {
              where: {
                status: SessionStatus.ACTIVE,
                revokedAt: null,
                expiresAt: { gt: new Date() },
              },
            },
          },
        },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_COUNSELOR_UPDATED',
      targetEntity: 'User',
      targetRecordId: counselorUserId,
      correlationId,
      metadata: {
        email: nextEmail,
        mobileNumber: nextMobile,
        fullName: nextFullName,
      },
    });

    return this.mapCounselorItem(updated);
  }

  async resetCounselorPassword(
    counselorUserId: string,
    dto: ResetCounselorPasswordDto,
    actorId: string,
    correlationId?: string,
  ) {
    await this.ensureTargetCounselor(counselorUserId);
    validatePasswordPolicy(dto.password, 'password');

    const passwordHash = await this.passwordService.hash(dto.password);
    await this.prisma.user.update({
      where: { id: counselorUserId },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
      },
    });

    let revokedSessions = 0;
    if (dto.revokeSessions !== false) {
      revokedSessions = await this.sessionsService.revokeAllUserSessions({
        userId: counselorUserId,
        actorId,
        actorRole: 'ADMIN',
        reason: 'Counselor password reset by administrator',
        correlationId,
      });
    }

    await Promise.all([
      this.auditLogsService.recordAudit({
        actorId,
        actorRole: 'ADMIN',
        action: 'ADMIN_COUNSELOR_PASSWORD_RESET',
        targetEntity: 'User',
        targetRecordId: counselorUserId,
        correlationId,
        metadata: { revokedSessions },
      }),
      this.auditLogsService.recordSecurityEvent({
        userId: counselorUserId,
        eventType: 'ADMIN_PASSWORD_RESET',
        severity: 'MEDIUM',
        description: 'Administrator reset counselor account password.',
        correlationId,
      }),
    ]);

    return { userId: counselorUserId, revokedSessions };
  }

  async suspendCounselor(
    counselorUserId: string,
    dto: SuspendCounselorDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.ensureTargetCounselor(counselorUserId);
    if (existing.accountStatus === AccountStatus.SUSPENDED) {
      throw new AppException('Counselor account is already suspended', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const updated = await this.prisma.user.update({
      where: { id: counselorUserId },
      data: {
        accountStatus: AccountStatus.SUSPENDED,
        suspendedAt: new Date(),
        suspensionReason: dto.reason.trim(),
      },
    });

    const revokedSessions = await this.sessionsService.revokeAllUserSessions({
      userId: counselorUserId,
      actorId,
      actorRole: 'ADMIN',
      reason: `Counselor suspended: ${dto.reason.trim()}`,
      correlationId,
    });

    await Promise.all([
      this.auditLogsService.recordAudit({
        actorId,
        actorRole: 'ADMIN',
        action: 'ADMIN_COUNSELOR_SUSPENDED',
        targetEntity: 'User',
        targetRecordId: counselorUserId,
        statusBefore: existing.accountStatus,
        statusAfter: updated.accountStatus,
        correlationId,
        metadata: { reason: dto.reason.trim(), revokedSessions },
      }),
      this.auditLogsService.recordSecurityEvent({
        userId: counselorUserId,
        eventType: 'ADMIN_ACCOUNT_SUSPENDED',
        severity: 'HIGH',
        description: `Counselor account suspended by administrator: ${dto.reason.trim()}`,
        correlationId,
      }),
    ]);

    return {
      userId: counselorUserId,
      accountStatus: updated.accountStatus,
      revokedSessions,
    };
  }

  async reactivateCounselor(
    counselorUserId: string,
    dto: CounselorActionReasonDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.ensureTargetCounselor(counselorUserId);
    if (
      existing.accountStatus !== AccountStatus.SUSPENDED &&
      existing.accountStatus !== AccountStatus.DEACTIVATED
    ) {
      throw new AppException(
        'Only suspended or deactivated counselor accounts can be reactivated',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const updated = await this.prisma.user.update({
      where: { id: counselorUserId },
      data: {
        accountStatus: AccountStatus.ACTIVE,
        suspendedAt: null,
        suspensionReason: null,
        deactivatedAt: null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_COUNSELOR_REACTIVATED',
      targetEntity: 'User',
      targetRecordId: counselorUserId,
      statusBefore: existing.accountStatus,
      statusAfter: updated.accountStatus,
      correlationId,
      metadata: {
        reason: dto.reason?.trim() ?? 'Reactivated by administrator',
      },
    });

    return {
      userId: counselorUserId,
      accountStatus: updated.accountStatus,
    };
  }

  async revokeCounselorSessions(
    counselorUserId: string,
    dto: CounselorActionReasonDto,
    actorId: string,
    correlationId?: string,
  ) {
    await this.ensureTargetCounselor(counselorUserId);

    const revokedSessions = await this.sessionsService.revokeAllUserSessions({
      userId: counselorUserId,
      actorId,
      actorRole: 'ADMIN',
      reason:
        dto.reason?.trim() ?? 'All sessions revoked by platform administrator',
      correlationId,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: counselorUserId,
      eventType: 'ADMIN_REVOKED_ALL_SESSIONS',
      severity: 'MEDIUM',
      description: `Administrator revoked ${revokedSessions} active counselor session(s).`,
      correlationId,
    });

    return {
      userId: counselorUserId,
      revokedSessions,
    };
  }

  async deactivateCounselor(
    counselorUserId: string,
    dto: CounselorActionReasonDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.ensureTargetCounselor(counselorUserId);

    const updated = await this.prisma.user.update({
      where: { id: counselorUserId },
      data: {
        accountStatus: AccountStatus.DEACTIVATED,
        deactivatedAt: new Date(),
      },
    });

    const revokedSessions = await this.sessionsService.revokeAllUserSessions({
      userId: counselorUserId,
      actorId,
      actorRole: 'ADMIN',
      reason:
        dto.reason?.trim() ??
        'Counselor account deactivated by platform administrator',
      correlationId,
    });

    await Promise.all([
      this.auditLogsService.recordAudit({
        actorId,
        actorRole: 'ADMIN',
        action: 'ADMIN_COUNSELOR_DEACTIVATED',
        targetEntity: 'User',
        targetRecordId: counselorUserId,
        statusBefore: existing.accountStatus,
        statusAfter: updated.accountStatus,
        correlationId,
        metadata: {
          reason:
            dto.reason?.trim() ?? 'Deactivated by platform administrator',
          revokedSessions,
        },
      }),
      this.auditLogsService.recordSecurityEvent({
        userId: counselorUserId,
        eventType: 'ADMIN_ACCOUNT_DEACTIVATED',
        severity: 'MEDIUM',
        description: `Counselor account deactivated by administrator while preserving student entitlements and history.`,
        correlationId,
      }),
    ]);

    return {
      userId: counselorUserId,
      accountStatus: updated.accountStatus,
      revokedSessions,
    };
  }

  async reassignStudents(
    sourceCounselorUserId: string,
    dto: ReassignCounselorStudentsDto,
    actorId: string,
    correlationId?: string,
  ) {
    if (sourceCounselorUserId === dto.targetCounselorUserId) {
      throw new AppException(
        'Target counselor must be different from the source counselor.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    await this.ensureTargetCounselor(sourceCounselorUserId);
    const target = await this.ensureTargetCounselor(dto.targetCounselorUserId);

    if (target.accountStatus !== AccountStatus.ACTIVE) {
      throw new AppException(
        'Target counselor must have an ACTIVE account to receive reassigned students.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const result = await this.prisma.counselorAssignment.updateMany({
      where: { counselorUserId: sourceCounselorUserId },
      data: { counselorUserId: dto.targetCounselorUserId },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_COUNSELOR_STUDENTS_REASSIGNED',
      targetEntity: 'CounselorAssignment',
      targetRecordId: sourceCounselorUserId,
      correlationId,
      metadata: {
        sourceCounselorUserId,
        targetCounselorUserId: dto.targetCounselorUserId,
        reassignedCount: result.count,
        reason: dto.reason?.trim() ?? null,
      },
    });

    return {
      sourceCounselorUserId,
      targetCounselorUserId: dto.targetCounselorUserId,
      reassignedCount: result.count,
    };
  }

  async deleteCounselor(
    counselorUserId: string,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.ensureTargetCounselor(counselorUserId);

    const [
      assignedStudentsCount,
      counselorMessagesCount,
      adminMessagesCount,
      callsAsCallerCount,
      callsAsReceiverCount,
    ] = await Promise.all([
      this.prisma.counselorAssignment.count({
        where: { counselorUserId },
      }),
      this.prisma.counselorMessage.count({
        where: { senderUserId: counselorUserId },
      }),
      this.prisma.adminCounselorMessage.count({
        where: {
          OR: [
            { counselorUserId },
            { senderUserId: counselorUserId },
          ],
        },
      }),
      this.prisma.callSession.count({
        where: { callerUserId: counselorUserId },
      }),
      this.prisma.callSession.count({
        where: { receiverUserId: counselorUserId },
      }),
    ]);

    const callHistoryCount = callsAsCallerCount + callsAsReceiverCount;
    const hasDependencies =
      assignedStudentsCount > 0 ||
      counselorMessagesCount > 0 ||
      adminMessagesCount > 0 ||
      callHistoryCount > 0;

    if (hasDependencies) {
      const reasons: string[] = [];
      if (assignedStudentsCount > 0) {
        reasons.push(`${assignedStudentsCount} assigned student(s)`);
      }
      if (counselorMessagesCount > 0) {
        reasons.push(`${counselorMessagesCount} student message(s)`);
      }
      if (adminMessagesCount > 0) {
        reasons.push(`${adminMessagesCount} admin message(s)`);
      }
      if (callHistoryCount > 0) {
        reasons.push(`${callHistoryCount} call record(s)`);
      }

      throw new AppException(
        `Cannot permanently delete this counselor because they have ${reasons.join(', ')}. Deactivate the counselor (and reassign assigned students if needed) to preserve student subscriptions, remaining quota, and communication history.`,
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    await this.sessionsService.revokeAllUserSessions({
      userId: counselorUserId,
      actorId,
      actorRole: 'ADMIN',
      reason: 'Counselor account permanently deleted by administrator',
      correlationId,
    });

    await this.prisma.user.delete({
      where: { id: counselorUserId },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_COUNSELOR_DELETED',
      targetEntity: 'User',
      targetRecordId: counselorUserId,
      statusBefore: existing.accountStatus,
      correlationId,
      metadata: {
        email: existing.email,
        mobileNumber: existing.mobileNumber,
      },
    });

    return {
      userId: counselorUserId,
      deleted: true,
    };
  }
}
