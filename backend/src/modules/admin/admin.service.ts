import { HttpStatus, Injectable } from '@nestjs/common';
import {
  createPaginatedResult,
  ErrorCode,
  type PaginatedResult,
  SortOrder,
} from '../../common';
import { AppException } from '../../common/exceptions/app.exception';
import { AccountStatus, Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { PermissionsService } from '../permissions/permissions.service';
import { RolesService } from '../roles/roles.service';
import { SessionsService } from '../sessions/sessions.service';
import { StudentsService } from '../students/students.service';
import { UsersService } from '../users/users.service';
import {
  type AdminAuditLogQueryDto,
  type AdminDeletionRequestsQueryDto,
  type AdminListStudentsQueryDto,
  type AdminSecurityEventQueryDto,
  DeletionReviewDecision,
  type ReactivateStudentDto,
  type ReviewDeletionRequestDto,
  type RevokeStudentSessionsDto,
  StudentVerificationFilter,
  type SuspendStudentDto,
  type UpdateAdminProfileDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly rolesService: RolesService,
    private readonly permissionsService: PermissionsService,
    private readonly sessionsService: SessionsService,
    private readonly studentsService: StudentsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        userProfile: true,
        adminProfile: true,
        userPreference: true,
      },
    });

    if (!user || user.role.code !== 'ADMIN') {
      throw new AppException('Administrator account not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      userId: user.id,
      email: user.email,
      mobileNumber: user.mobileNumber,
      role: user.role.code,
      accountStatus: user.accountStatus,
      emailVerified: Boolean(user.emailVerifiedAt),
      mobileVerified: Boolean(user.mobileVerifiedAt),
      lastLoginAt: user.lastLoginAt,
      passwordChangedAt: user.passwordChangedAt,
      createdAt: user.createdAt,
      security: {
        mfaEnabled: user.mfaEnabled,
        mfaEnrolledAt: user.mfaEnrolledAt,
        recoveryCodesRemainingCount: user.mfaRecoveryCodeHashes.length,
      },
      profile: {
        displayName:
          user.adminProfile?.displayName ??
          user.userProfile?.fullName ??
          'Administrator',
        designation: user.adminProfile?.designation ?? null,
        department: user.adminProfile?.department ?? null,
        notes: user.adminProfile?.notes ?? null,
        profileImageUrl: user.userProfile?.profileImageUrl ?? null,
        preferredLanguage: user.userProfile?.preferredLanguage ?? 'en',
      },
    };
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateAdminProfileDto,
    correlationId?: string,
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true, adminProfile: true, userProfile: true },
    });

    if (!existing || existing.role.code !== 'ADMIN') {
      throw new AppException('Administrator account not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.adminProfile.upsert({
        where: { userId },
        update: {
          ...(dto.displayName !== undefined
            ? { displayName: dto.displayName.trim() }
            : {}),
          ...(dto.designation !== undefined
            ? { designation: dto.designation.trim() }
            : {}),
          ...(dto.department !== undefined
            ? { department: dto.department.trim() }
            : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes.trim() } : {}),
        },
        create: {
          userId,
          displayName:
            dto.displayName?.trim() ??
            existing.userProfile?.fullName ??
            'EducareUs Administrator',
          designation: dto.designation?.trim() ?? null,
          department: dto.department?.trim() ?? null,
          notes: dto.notes?.trim() ?? null,
        },
      });

      if (
        dto.displayName !== undefined ||
        dto.profileImageUrl !== undefined ||
        dto.preferredLanguage !== undefined
      ) {
        await tx.userProfile.upsert({
          where: { userId },
          update: {
            ...(dto.displayName !== undefined
              ? { fullName: dto.displayName.trim() }
              : {}),
            ...(dto.profileImageUrl !== undefined
              ? { profileImageUrl: dto.profileImageUrl }
              : {}),
            ...(dto.preferredLanguage !== undefined
              ? { preferredLanguage: dto.preferredLanguage }
              : {}),
          },
          create: {
            userId,
            fullName: dto.displayName?.trim() ?? 'EducareUs Administrator',
            profileImageUrl: dto.profileImageUrl ?? null,
            preferredLanguage: dto.preferredLanguage ?? 'en',
          },
        });
      }
    });

    await this.auditLogsService.recordAudit({
      actorId: userId,
      actorRole: 'ADMIN',
      action: 'ADMIN_PROFILE_UPDATED',
      targetEntity: 'AdminProfile',
      targetRecordId: userId,
      correlationId,
      metadata: {
        updatedFields: Object.keys(dto),
      },
    });

    return this.getMyProfile(userId);
  }

  private async ensureTargetStudent(studentUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: studentUserId },
      include: {
        role: true,
        userProfile: true,
        studentProfile: {
          include: {
            country: { select: { id: true, iso2: true, name: true } },
            state: { select: { id: true, code: true, name: true } },
            district: { select: { id: true, name: true } },
            city: { select: { id: true, name: true } },
            domicileState: { select: { id: true, code: true, name: true } },
            currentEducationLevel: {
              select: { id: true, code: true, name: true },
            },
            highestQualification: {
              select: { id: true, code: true, name: true },
            },
            currentStream: { select: { id: true, code: true, name: true } },
          },
        },
      },
    });

    if (!user || user.role.code !== 'STUDENT') {
      throw new AppException('Student account not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return user;
  }

  async listStudents(
    query: AdminListStudentsQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = SortOrder.DESC,
      search,
      accountStatus,
      verificationStatus,
      stateId,
      educationLevelId,
      registeredFrom,
      registeredTo,
      profileCompletionStatus,
    } = query;

    const where: Prisma.UserWhereInput = {
      role: { code: 'STUDENT' },
    };

    if (accountStatus) {
      where.accountStatus = accountStatus;
    }

    if (verificationStatus === StudentVerificationFilter.VERIFIED) {
      where.mobileVerifiedAt = { not: null };
    } else if (
      verificationStatus === StudentVerificationFilter.MOBILE_VERIFIED
    ) {
      where.mobileVerifiedAt = { not: null };
    } else if (
      verificationStatus === StudentVerificationFilter.EMAIL_VERIFIED
    ) {
      where.emailVerifiedAt = { not: null };
    } else if (verificationStatus === StudentVerificationFilter.UNVERIFIED) {
      where.mobileVerifiedAt = null;
      where.emailVerifiedAt = null;
    }

    if (registeredFrom || registeredTo) {
      where.createdAt = {
        ...(registeredFrom ? { gte: new Date(registeredFrom) } : {}),
        ...(registeredTo ? { lte: new Date(registeredTo) } : {}),
      };
    }

    if (stateId || educationLevelId || profileCompletionStatus) {
      where.studentProfile = {
        ...(stateId ? { stateId } : {}),
        ...(educationLevelId
          ? { currentEducationLevelId: educationLevelId }
          : {}),
        ...(profileCompletionStatus
          ? { completionStatus: profileCompletionStatus }
          : {}),
      };
    }

    if (search && search.length > 0) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { mobileNumber: { contains: search, mode: 'insensitive' } },
        {
          userProfile: {
            fullName: { contains: search, mode: 'insensitive' },
          },
        },
      ];
    }

    const direction: Prisma.SortOrder =
      sortOrder === SortOrder.ASC ? 'asc' : 'desc';

    let orderBy: Prisma.UserOrderByWithRelationInput[] = [
      { createdAt: direction },
      { id: 'asc' },
    ];

    if (sortBy === 'lastLoginAt') {
      orderBy = [{ lastLoginAt: direction }, { id: 'asc' }];
    } else if (sortBy === 'accountStatus') {
      orderBy = [{ accountStatus: direction }, { id: 'asc' }];
    } else if (sortBy === 'completionPercentage') {
      orderBy = [
        { studentProfile: { completionPercentage: direction } },
        { id: 'asc' },
      ];
    }

    const skip = (page - 1) * limit;

    const [total, students] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          mobileNumber: true,
          accountStatus: true,
          mobileVerifiedAt: true,
          emailVerifiedAt: true,
          lastLoginAt: true,
          createdAt: true,
          userProfile: {
            select: {
              fullName: true,
            },
          },
          studentProfile: {
            select: {
              id: true,
              completionStatus: true,
              completionPercentage: true,
              state: { select: { id: true, code: true, name: true } },
              currentEducationLevel: {
                select: { id: true, code: true, name: true },
              },
            },
          },
        },
      }),
    ]);

    const items = students.map((student) => ({
      userId: student.id,
      fullName: student.userProfile?.fullName ?? null,
      email: student.email,
      mobileNumber: student.mobileNumber,
      accountStatus: student.accountStatus,
      mobileVerified: Boolean(student.mobileVerifiedAt),
      emailVerified: Boolean(student.emailVerifiedAt),
      lastLoginAt: student.lastLoginAt,
      registeredAt: student.createdAt,
      state: student.studentProfile?.state ?? null,
      currentEducationLevel:
        student.studentProfile?.currentEducationLevel ?? null,
      profileCompletionStatus:
        student.studentProfile?.completionStatus ?? 'INCOMPLETE',
      profileCompletionPercentage:
        student.studentProfile?.completionPercentage ?? 0,
    }));

    return createPaginatedResult(items, total, page, limit);
  }

  async getStudentDetail(
    studentUserId: string,
    actorId: string,
    correlationId?: string,
  ) {
    const user = await this.ensureTargetStudent(studentUserId);

    const [educationCount, examCount, activeSessionCount, consents] =
      await Promise.all([
        user.studentProfile
          ? this.prisma.studentEducationHistory.count({
              where: { studentProfileId: user.studentProfile.id },
            })
          : Promise.resolve(0),
        user.studentProfile
          ? this.prisma.studentExaminationRecord.count({
              where: { studentProfileId: user.studentProfile.id },
            })
          : Promise.resolve(0),
        this.prisma.userSession.count({
          where: {
            userId: studentUserId,
            status: 'ACTIVE',
            expiresAt: { gt: new Date() },
          },
        }),
        this.prisma.userConsent.findMany({
          where: { userId: studentUserId },
          include: {
            policyVersion: {
              select: { consentType: true, version: true, title: true },
            },
          },
        }),
      ]);

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_STUDENT_VIEWED',
      targetEntity: 'User',
      targetRecordId: studentUserId,
      correlationId,
    });

    return {
      userId: user.id,
      email: user.email,
      mobileNumber: user.mobileNumber,
      role: user.role.code,
      accountStatus: user.accountStatus,
      mobileVerified: Boolean(user.mobileVerifiedAt),
      emailVerified: Boolean(user.emailVerifiedAt),
      mobileVerifiedAt: user.mobileVerifiedAt,
      emailVerifiedAt: user.emailVerifiedAt,
      lastLoginAt: user.lastLoginAt,
      suspendedAt: user.suspendedAt,
      suspensionReason: user.suspensionReason,
      deactivatedAt: user.deactivatedAt,
      deletionRequestedAt: user.deletionRequestedAt,
      registeredAt: user.createdAt,
      profile: user.userProfile
        ? {
            fullName: user.userProfile.fullName,
            dateOfBirth: user.userProfile.dateOfBirth,
            gender: user.userProfile.gender,
            preferredLanguage: user.userProfile.preferredLanguage,
            profileImageUrl: user.userProfile.profileImageUrl,
          }
        : null,
      studentProfile: user.studentProfile
        ? {
            id: user.studentProfile.id,
            country: user.studentProfile.country,
            state: user.studentProfile.state,
            district: user.studentProfile.district,
            city: user.studentProfile.city,
            domicileState: user.studentProfile.domicileState,
            postalCode: user.studentProfile.postalCode,
            currentEducationLevel: user.studentProfile.currentEducationLevel,
            highestQualification: user.studentProfile.highestQualification,
            currentStream: user.studentProfile.currentStream,
            completionStatus: user.studentProfile.completionStatus,
            completionPercentage: user.studentProfile.completionPercentage,
            completedSections: user.studentProfile.completedSections,
            pendingSections: user.studentProfile.pendingSections,
            lastProfileUpdatedAt: user.studentProfile.lastProfileUpdatedAt,
          }
        : null,
      summaryCounts: {
        educationRecords: educationCount,
        examinationRecords: examCount,
        activeSessions: activeSessionCount,
      },
      consents: consents.map((c) => ({
        consentType: c.policyVersion.consentType,
        version: c.policyVersion.version,
        title: c.policyVersion.title,
        isGranted: c.isGranted,
        acceptedAt: c.acceptedAt,
        withdrawnAt: c.withdrawnAt,
      })),
    };
  }

  async getStudentEducation(
    studentUserId: string,
    actorId: string,
    correlationId?: string,
  ) {
    await this.ensureTargetStudent(studentUserId);
    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_STUDENT_EDUCATION_VIEWED',
      targetEntity: 'User',
      targetRecordId: studentUserId,
      correlationId,
    });
    return this.studentsService.listEducationHistory(studentUserId);
  }

  async getStudentPreferences(
    studentUserId: string,
    actorId: string,
    correlationId?: string,
  ) {
    await this.ensureTargetStudent(studentUserId);
    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_STUDENT_PREFERENCES_VIEWED',
      targetEntity: 'User',
      targetRecordId: studentUserId,
      correlationId,
    });
    return this.studentsService.getEducationPreferences(studentUserId);
  }

  async getStudentExaminations(
    studentUserId: string,
    actorId: string,
    correlationId?: string,
  ) {
    await this.ensureTargetStudent(studentUserId);
    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ADMIN_STUDENT_EXAMINATIONS_VIEWED',
      targetEntity: 'User',
      targetRecordId: studentUserId,
      correlationId,
    });
    return this.studentsService.listExaminationRecords(studentUserId);
  }

  async suspendStudent(
    studentUserId: string,
    dto: SuspendStudentDto,
    actorId: string,
    correlationId?: string,
  ) {
    const user = await this.ensureTargetStudent(studentUserId);
    const previousStatus = user.accountStatus;

    if (user.accountStatus === AccountStatus.SUSPENDED) {
      throw new AppException('Student account is already suspended', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    await this.prisma.user.update({
      where: { id: studentUserId },
      data: {
        accountStatus: AccountStatus.SUSPENDED,
        suspendedAt: new Date(),
        suspensionReason: dto.reason.trim(),
      },
    });

    const revokedSessions = await this.sessionsService.revokeAllUserSessions({
      userId: studentUserId,
      actorId,
      actorRole: 'ADMIN',
      reason: `Account suspended by administrator: ${dto.reason.trim()}`,
      correlationId,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: studentUserId,
      eventType: 'ACCOUNT_SUSPENDED',
      severity: 'HIGH',
      description: `Student account suspended by administrator. Reason: ${dto.reason.trim()}`,
      correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'STUDENT_ACCOUNT_SUSPENDED',
      targetEntity: 'User',
      targetRecordId: studentUserId,
      statusBefore: previousStatus,
      statusAfter: AccountStatus.SUSPENDED,
      correlationId,
      metadata: {
        reason: dto.reason.trim(),
        revokedSessions,
      },
    });

    return {
      userId: studentUserId,
      accountStatus: AccountStatus.SUSPENDED,
      revokedSessions,
    };
  }

  async reactivateStudent(
    studentUserId: string,
    dto: ReactivateStudentDto,
    actorId: string,
    correlationId?: string,
  ) {
    const user = await this.ensureTargetStudent(studentUserId);
    const previousStatus = user.accountStatus;

    if (
      user.accountStatus !== AccountStatus.SUSPENDED &&
      user.accountStatus !== AccountStatus.DEACTIVATED
    ) {
      throw new AppException(
        'Only suspended or deactivated student accounts can be reactivated',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    if (user.deletedAt) {
      throw new AppException(
        'Anonymised or permanently deleted accounts cannot be reactivated',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const nextStatus = user.mobileVerifiedAt
      ? AccountStatus.ACTIVE
      : AccountStatus.PENDING_VERIFICATION;

    await this.prisma.user.update({
      where: { id: studentUserId },
      data: {
        accountStatus: nextStatus,
        suspendedAt: null,
        suspensionReason: null,
        deactivatedAt: null,
      },
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: studentUserId,
      eventType: 'ACCOUNT_REACTIVATED',
      severity: 'INFO',
      description: 'Student account reactivated by administrator.',
      correlationId,
      metadata: dto.reason ? { reason: dto.reason } : undefined,
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'STUDENT_ACCOUNT_REACTIVATED',
      targetEntity: 'User',
      targetRecordId: studentUserId,
      statusBefore: previousStatus,
      statusAfter: nextStatus,
      correlationId,
      metadata: dto.reason ? { reason: dto.reason } : undefined,
    });

    return {
      userId: studentUserId,
      accountStatus: nextStatus,
    };
  }

  async revokeStudentSessions(
    studentUserId: string,
    dto: RevokeStudentSessionsDto,
    actorId: string,
    correlationId?: string,
  ) {
    await this.ensureTargetStudent(studentUserId);

    const revokedCount = await this.sessionsService.revokeAllUserSessions({
      userId: studentUserId,
      actorId,
      actorRole: 'ADMIN',
      reason:
        dto.reason?.trim() ?? 'All sessions revoked by platform administrator',
      correlationId,
    });

    await this.auditLogsService.recordSecurityEvent({
      userId: studentUserId,
      eventType: 'ADMIN_REVOKED_ALL_SESSIONS',
      severity: 'MEDIUM',
      description: `Administrator revoked ${revokedCount} active session(s).`,
      correlationId,
    });

    return {
      userId: studentUserId,
      revokedSessions: revokedCount,
    };
  }

  async listRoles() {
    return this.rolesService.listRoles();
  }

  async listPermissions() {
    return this.permissionsService.listAllPermissions();
  }

  async listAuditLogs(
    query: AdminAuditLogQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = SortOrder.DESC,
      actorId,
      action,
      targetEntity,
      outcome,
    } = query;

    const where: Prisma.AuditLogWhereInput = {
      ...(actorId ? { actorId } : {}),
      ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
      ...(targetEntity ? { targetEntity } : {}),
      ...(outcome ? { outcome } : {}),
    };

    const direction: Prisma.SortOrder =
      sortOrder === SortOrder.ASC ? 'asc' : 'desc';
    let orderBy: Prisma.AuditLogOrderByWithRelationInput[] = [
      { createdAt: direction },
      { id: 'asc' },
    ];
    if (sortBy === 'action') {
      orderBy = [{ action: direction }, { id: 'asc' }];
    } else if (sortBy === 'outcome') {
      orderBy = [{ outcome: direction }, { id: 'asc' }];
    } else if (sortBy === 'targetEntity') {
      orderBy = [{ targetEntity: direction }, { id: 'asc' }];
    }

    const skip = (page - 1) * limit;
    const [total, items] = await this.prisma.$transaction([
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          actorId: true,
          actorRole: true,
          action: true,
          targetEntity: true,
          targetRecordId: true,
          outcome: true,
          correlationId: true,
          statusBefore: true,
          statusAfter: true,
          metadata: true,
          createdAt: true,
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async listSecurityEvents(
    query: AdminSecurityEventQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = SortOrder.DESC,
      userId,
      eventType,
      severity,
    } = query;

    const where: Prisma.UserSecurityEventWhereInput = {
      ...(userId ? { userId } : {}),
      ...(eventType
        ? { eventType: { contains: eventType, mode: 'insensitive' } }
        : {}),
      ...(severity ? { severity } : {}),
    };

    const direction: Prisma.SortOrder =
      sortOrder === SortOrder.ASC ? 'asc' : 'desc';
    let orderBy: Prisma.UserSecurityEventOrderByWithRelationInput[] = [
      { createdAt: direction },
      { id: 'asc' },
    ];
    if (sortBy === 'eventType') {
      orderBy = [{ eventType: direction }, { id: 'asc' }];
    } else if (sortBy === 'severity') {
      orderBy = [{ severity: direction }, { id: 'asc' }];
    }

    const skip = (page - 1) * limit;
    const [total, items] = await this.prisma.$transaction([
      this.prisma.userSecurityEvent.count({ where }),
      this.prisma.userSecurityEvent.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          userId: true,
          eventType: true,
          severity: true,
          description: true,
          userAgent: true,
          correlationId: true,
          metadata: true,
          createdAt: true,
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async listDeletionRequests(
    query: AdminDeletionRequestsQueryDto,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const {
      page = 1,
      limit = 20,
      sortBy = 'requestedAt',
      sortOrder = SortOrder.DESC,
      status,
    } = query;

    const where: Prisma.AccountDeletionRequestWhereInput = {
      ...(status ? { status } : {}),
    };

    const direction: Prisma.SortOrder =
      sortOrder === SortOrder.ASC ? 'asc' : 'desc';
    const orderBy: Prisma.AccountDeletionRequestOrderByWithRelationInput[] =
      sortBy === 'status'
        ? [{ status: direction }, { id: 'asc' }]
        : [{ requestedAt: direction }, { id: 'asc' }];

    const skip = (page - 1) * limit;
    const [total, items] = await this.prisma.$transaction([
      this.prisma.accountDeletionRequest.count({ where }),
      this.prisma.accountDeletionRequest.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              mobileNumber: true,
              accountStatus: true,
              role: { select: { code: true } },
            },
          },
        },
      }),
    ]);

    return createPaginatedResult(
      items.map((req) => ({
        id: req.id,
        userId: req.userId,
        userRole: req.user.role.code,
        userEmail: req.user.email,
        userMobileNumber: req.user.mobileNumber,
        userAccountStatus: req.user.accountStatus,
        status: req.status,
        reason: req.reason,
        requestedAt: req.requestedAt,
        reviewedBy: req.reviewedBy,
        reviewedAt: req.reviewedAt,
        reviewNotes: req.reviewNotes,
        completedAt: req.completedAt,
        retentionUntil: req.retentionUntil,
      })),
      total,
      page,
      limit,
    );
  }

  async reviewDeletionRequest(
    requestId: string,
    dto: ReviewDeletionRequestDto,
    actorId: string,
    correlationId?: string,
  ) {
    const req = await this.prisma.accountDeletionRequest.findUnique({
      where: { id: requestId },
      include: { user: { include: { role: true } } },
    });

    if (!req) {
      throw new AppException('Account deletion request not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (req.status === 'COMPLETED' || req.status === 'CANCELLED') {
      throw new AppException('Deletion request is already finalised', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    if (req.user.role.code === 'ADMIN') {
      const otherAdmins = await this.usersService.countActiveAdminsExcluding(
        req.userId,
      );
      if (otherAdmins < 1) {
        throw new AppException(
          'Cannot deactivate or delete the final active administrator account',
          {
            statusCode: HttpStatus.CONFLICT,
            code: ErrorCode.LAST_ADMIN_PROTECTED,
          },
        );
      }
    }

    const now = new Date();

    if (dto.decision === DeletionReviewDecision.APPROVE) {
      const updated = await this.prisma.accountDeletionRequest.update({
        where: { id: requestId },
        data: {
          status: 'APPROVED',
          reviewedBy: actorId,
          reviewedAt: now,
          reviewNotes: dto.reviewNotes ?? null,
        },
      });
      await this.auditLogsService.recordAudit({
        actorId,
        actorRole: 'ADMIN',
        action: 'ACCOUNT_DELETION_APPROVED',
        targetEntity: 'AccountDeletionRequest',
        targetRecordId: requestId,
        statusBefore: req.status,
        statusAfter: 'APPROVED',
        correlationId,
      });
      return updated;
    }

    if (dto.decision === DeletionReviewDecision.REJECT) {
      const restoredStatus = req.user.mobileVerifiedAt
        ? AccountStatus.ACTIVE
        : AccountStatus.PENDING_VERIFICATION;

      const updated = await this.prisma.$transaction(async (tx) => {
        const res = await tx.accountDeletionRequest.update({
          where: { id: requestId },
          data: {
            status: 'REJECTED',
            reviewedBy: actorId,
            reviewedAt: now,
            reviewNotes: dto.reviewNotes ?? null,
          },
        });
        if (req.user.accountStatus === AccountStatus.DELETION_PENDING) {
          await tx.user.update({
            where: { id: req.userId },
            data: {
              accountStatus: restoredStatus,
              deletionRequestedAt: null,
            },
          });
        }
        return res;
      });

      await this.auditLogsService.recordAudit({
        actorId,
        actorRole: 'ADMIN',
        action: 'ACCOUNT_DELETION_REJECTED',
        targetEntity: 'AccountDeletionRequest',
        targetRecordId: requestId,
        statusBefore: req.status,
        statusAfter: 'REJECTED',
        correlationId,
      });
      return updated;
    }

    // COMPLETE: Anonymise PII while preserving relational & audit history
    const completed = await this.prisma.$transaction(async (tx) => {
      const res = await tx.accountDeletionRequest.update({
        where: { id: requestId },
        data: {
          status: 'COMPLETED',
          reviewedBy: actorId,
          reviewedAt: req.reviewedAt ?? now,
          reviewNotes: dto.reviewNotes ?? req.reviewNotes,
          completedAt: now,
        },
      });
      await tx.user.update({
        where: { id: req.userId },
        data: {
          email: null,
          mobileNumber: null,
          passwordHash: null,
          mfaEnabled: false,
          mfaSecretEncrypted: null,
          mfaRecoveryCodeHashes: [],
          accountStatus: AccountStatus.DEACTIVATED,
          deactivatedAt: req.user.deactivatedAt ?? now,
          deletedAt: now,
        },
      });
      await tx.userProfile.updateMany({
        where: { userId: req.userId },
        data: {
          fullName: 'Deleted User',
          profileImageUrl: null,
          profileImageKey: null,
          dateOfBirth: null,
          gender: null,
        },
      });
      return res;
    });

    await this.sessionsService.revokeAllUserSessions({
      userId: req.userId,
      actorId,
      actorRole: 'ADMIN',
      reason: 'Account deletion completed and PII anonymised',
      correlationId,
    });

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole: 'ADMIN',
      action: 'ACCOUNT_DELETION_COMPLETED',
      targetEntity: 'AccountDeletionRequest',
      targetRecordId: requestId,
      statusBefore: req.status,
      statusAfter: 'COMPLETED',
      correlationId,
    });

    return completed;
  }

  async getDashboardStatistics() {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const studentFilter: Prisma.UserWhereInput = {
      role: { code: 'STUDENT' },
    };

    const [
      totalStudents,
      activeStudents,
      pendingVerificationStudents,
      verifiedStudents,
      emailVerifiedStudents,
      suspendedStudents,
      deactivatedOrDeletionPendingStudents,
      recent7Days,
      recent30Days,
      completedProfiles,
      incompleteLevelCount,
      basicLevelCount,
      intermediateLevelCount,
      pendingDeletionRequests,
    ] = await Promise.all([
      this.prisma.user.count({ where: studentFilter }),
      this.prisma.user.count({
        where: { ...studentFilter, accountStatus: AccountStatus.ACTIVE },
      }),
      this.prisma.user.count({
        where: {
          ...studentFilter,
          accountStatus: AccountStatus.PENDING_VERIFICATION,
        },
      }),
      this.prisma.user.count({
        where: { ...studentFilter, mobileVerifiedAt: { not: null } },
      }),
      this.prisma.user.count({
        where: { ...studentFilter, emailVerifiedAt: { not: null } },
      }),
      this.prisma.user.count({
        where: { ...studentFilter, accountStatus: AccountStatus.SUSPENDED },
      }),
      this.prisma.user.count({
        where: {
          ...studentFilter,
          accountStatus: {
            in: [AccountStatus.DEACTIVATED, AccountStatus.DELETION_PENDING],
          },
        },
      }),
      this.prisma.user.count({
        where: { ...studentFilter, createdAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.user.count({
        where: { ...studentFilter, createdAt: { gte: thirtyDaysAgo } },
      }),
      this.prisma.studentProfile.count({
        where: {
          user: studentFilter,
          completionStatus: 'COMPLETE',
        },
      }),
      this.prisma.studentProfile.count({
        where: {
          user: studentFilter,
          completionStatus: 'INCOMPLETE',
        },
      }),
      this.prisma.studentProfile.count({
        where: {
          user: studentFilter,
          completionStatus: 'BASIC',
        },
      }),
      this.prisma.studentProfile.count({
        where: {
          user: studentFilter,
          completionStatus: 'INTERMEDIATE',
        },
      }),
      this.prisma.accountDeletionRequest.count({
        where: { status: 'PENDING' },
      }),
    ]);

    const [
      totalSavedItems,
      shortlistUsers,
      shortlistByType,
      rawTopInsts,
      rawTopProgs,
      rawTopExams,
    ] = await Promise.all([
      this.prisma.studentShortlistItem.count(),
      this.prisma.studentShortlistItem.groupBy({
        by: ['studentProfileId'],
      }),
      this.prisma.studentShortlistItem.groupBy({
        by: ['entityType'],
        _count: { _all: true },
      }),
      this.prisma.studentShortlistItem.groupBy({
        by: ['institutionId'],
        where: { entityType: 'INSTITUTION', institutionId: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { institutionId: 'desc' } },
        take: 10,
      }),
      this.prisma.studentShortlistItem.groupBy({
        by: ['programmeId'],
        where: { entityType: 'PROGRAMME', programmeId: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { programmeId: 'desc' } },
        take: 10,
      }),
      this.prisma.studentShortlistItem.groupBy({
        by: ['examinationId'],
        where: { entityType: 'EXAMINATION', examinationId: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { examinationId: 'desc' } },
        take: 10,
      }),
    ]);

    const minAggregateThreshold = 2;
    const topInstGroups = rawTopInsts.filter(
      (r) => r.institutionId && r._count._all >= minAggregateThreshold,
    );
    const topProgGroups = rawTopProgs.filter(
      (r) => r.programmeId && r._count._all >= minAggregateThreshold,
    );
    const topExamGroups = rawTopExams.filter(
      (r) => r.examinationId && r._count._all >= minAggregateThreshold,
    );

    const [topInstEntities, topProgEntities, topExamEntities] =
      await Promise.all([
        topInstGroups.length > 0
          ? this.prisma.educationalInstitution.findMany({
              where: {
                id: { in: topInstGroups.map((g) => g.institutionId!) },
                isActive: true,
                publicationStatus: 'PUBLISHED',
                verificationStatus: 'VERIFIED',
              },
              select: { id: true, canonicalName: true, shortName: true },
            })
          : [],
        topProgGroups.length > 0
          ? this.prisma.programme.findMany({
              where: {
                id: { in: topProgGroups.map((g) => g.programmeId!) },
                isActive: true,
              },
              select: { id: true, name: true, shortName: true },
            })
          : [],
        topExamGroups.length > 0
          ? this.prisma.examination.findMany({
              where: {
                id: { in: topExamGroups.map((g) => g.examinationId!) },
                isActive: true,
                publicationStatus: 'PUBLISHED',
                verificationStatus: 'VERIFIED',
              },
              select: { id: true, name: true, shortName: true },
            })
          : [],
      ]);

    const instNameMap = new Map(
      topInstEntities.map((i) => [i.id, i.shortName ?? i.canonicalName]),
    );
    const progNameMap = new Map(
      topProgEntities.map((p) => [p.id, p.shortName ?? p.name]),
    );
    const examNameMap = new Map(
      topExamEntities.map((e) => [e.id, e.shortName ?? e.name]),
    );

    const byEntityType: Record<string, number> = {
      INSTITUTION: 0,
      UNIVERSITY: 0,
      PROGRAMME: 0,
      PROGRAMME_OFFERING: 0,
      EXAMINATION: 0,
      ADMISSION_CYCLE: 0,
      HISTORICAL_CUTOFF: 0,
    };
    for (const row of shortlistByType) {
      byEntityType[row.entityType] = row._count._all;
    }

    const [totalSavedComparisons, comparisonUsers, comparisonsByMode] =
      await Promise.all([
        this.prisma.studentComparisonSet.count(),
        this.prisma.studentComparisonSet.groupBy({
          by: ['studentProfileId'],
        }),
        this.prisma.studentComparisonSet.groupBy({
          by: ['mode'],
          _count: { _all: true },
        }),
      ]);

    const byComparisonMode: Record<string, number> = {
      INSTITUTION: 0,
      UNIVERSITY: 0,
      PROGRAMME: 0,
      PROGRAMME_OFFERING: 0,
    };
    for (const row of comparisonsByMode) {
      byComparisonMode[row.mode] = row._count._all;
    }

    return {
      totalStudents,
      activeStudents,
      pendingVerificationStudents,
      verifiedStudents,
      emailVerifiedStudents,
      suspendedStudents,
      deactivatedOrDeletionPendingStudents,
      recentlyRegisteredStudentsLast7Days: recent7Days,
      recentlyRegisteredStudentsLast30Days: recent30Days,
      completedStudentProfiles: completedProfiles,
      incompleteStudentProfiles:
        incompleteLevelCount + basicLevelCount + intermediateLevelCount,
      profileCompletionBreakdown: {
        incomplete: incompleteLevelCount,
        basic: basicLevelCount,
        intermediate: intermediateLevelCount,
        complete: completedProfiles,
      },
      pendingAccountDeletionRequests: pendingDeletionRequests,
      shortlistAnalytics: {
        totalSavedItems,
        totalStudentsUsingShortlist: shortlistUsers.length,
        minThresholdApplied: minAggregateThreshold,
        countsByEntityType: byEntityType,
        topInstitutions: topInstGroups
          .flatMap((g) => {
            const name = g.institutionId
              ? instNameMap.get(g.institutionId)
              : undefined;
            return name ? [{ name, saveCount: g._count._all }] : [];
          })
          .slice(0, 5),
        topProgrammes: topProgGroups
          .flatMap((g) => {
            const name = g.programmeId
              ? progNameMap.get(g.programmeId)
              : undefined;
            return name ? [{ name, saveCount: g._count._all }] : [];
          })
          .slice(0, 5),
        topExaminations: topExamGroups
          .flatMap((g) => {
            const name = g.examinationId
              ? examNameMap.get(g.examinationId)
              : undefined;
            return name ? [{ name, saveCount: g._count._all }] : [];
          })
          .slice(0, 5),
      },
      comparisonAnalytics: {
        totalSavedComparisons,
        totalStudentsUsingComparisons: comparisonUsers.length,
        countsByMode: byComparisonMode,
      },
    };
  }
}
