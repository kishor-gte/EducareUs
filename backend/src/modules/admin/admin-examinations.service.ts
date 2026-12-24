import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import {
  AuditOutcome,
  type Prisma,
  VerificationStatus,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  executeAdminBulkDelete,
  executeAdminDelete,
} from './admin-delete.helper';
import {
  type AdminListExaminationsQueryDto,
  type CreateExamAuthorityDto,
  type CreateExaminationDto,
  type CreateExamScheduleDto,
  type UpdateExamAuthorityDto,
  type UpdateExaminationDto,
} from './dto/admin-examinations.dto';

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class AdminExaminationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getLookups() {
    const [categories, authorities, academicSessions, countries, states] =
      await Promise.all([
        this.prisma.examinationCategory.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          select: { id: true, code: true, name: true },
        }),
        this.prisma.examinationAuthority.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true, shortName: true },
        }),
        this.prisma.academicSession.findMany({
          orderBy: { startYear: 'desc' },
          select: { id: true, code: true, name: true, startYear: true },
        }),
        this.prisma.country.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, iso2: true, name: true },
        }),
        this.prisma.stateUnionTerritory.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true },
        }),
      ]);

    return { categories, authorities, academicSessions, countries, states };
  }

  async listExaminations(query: AdminListExaminationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ExaminationWhereInput = {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.authorityId ? { authorityId: query.authorityId } : {}),
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { code: { contains: query.search, mode: 'insensitive' } },
              { shortName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.examination.count({ where }),
      this.prisma.examination.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          category: { select: { id: true, code: true, name: true } },
          authority: {
            select: { id: true, code: true, name: true, shortName: true },
          },
          state: { select: { id: true, code: true, name: true } },
          _count: { select: { sessions: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createExamination(
    dto: CreateExaminationDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const [defaultCategory, defaultAuthority] = await Promise.all([
      this.prisma.examinationCategory.findFirst({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true },
      }),
      this.prisma.examinationAuthority.findFirst({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true },
      }),
    ]);

    if (!defaultCategory || !defaultAuthority) {
      throw new AppException(
        'Default examination category or authority is not configured in the database.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const created = await this.prisma.examination.create({
      data: {
        code,
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        slug: `${toSlug(code)}-${Date.now().toString(36)}`,
        categoryId: defaultCategory.id,
        authorityId: defaultAuthority.id,
        examPurpose: dto.examPurpose.trim().toUpperCase(),
        scopeLevel: dto.scopeLevel.trim().toUpperCase(),
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        description: dto.description?.trim() || null,
      },
      include: {
        category: { select: { id: true, code: true, name: true } },
        authority: {
          select: { id: true, code: true, name: true, shortName: true },
        },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.examination.created',
      targetEntity: 'Examination',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateExamination(
    id: string,
    dto: UpdateExaminationDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.examination.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Examination not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.examination.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.examPurpose !== undefined
          ? { examPurpose: dto.examPurpose.trim().toUpperCase() }
          : {}),
        ...(dto.scopeLevel !== undefined
          ? { scopeLevel: dto.scopeLevel.trim().toUpperCase() }
          : {}),
        ...(dto.countryId !== undefined ? { countryId: dto.countryId } : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId } : {}),
        ...(dto.verificationStatus !== undefined
          ? {
              verificationStatus: dto.verificationStatus,
              lastVerifiedAt:
                dto.verificationStatus === VerificationStatus.VERIFIED
                  ? new Date()
                  : existing.lastVerifiedAt,
            }
          : {}),
        ...(dto.publicationStatus !== undefined
          ? { publicationStatus: dto.publicationStatus }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
        recordVersion: { increment: 1 },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.examination.updated',
      targetEntity: 'Examination',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        verificationStatus: updated.verificationStatus,
        publicationStatus: updated.publicationStatus,
        recordVersion: updated.recordVersion,
      },
    });

    return updated;
  }

  async listAuthorities(query: AdminListExaminationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ExaminationAuthorityWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
            { shortName: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.examinationAuthority.count({ where }),
      this.prisma.examinationAuthority.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          state: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createAuthority(
    dto: CreateExamAuthorityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.examinationAuthority.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        scope: dto.scope.trim().toUpperCase(),
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        websiteUrl: dto.websiteUrl?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.exam_authority.created',
      targetEntity: 'ExaminationAuthority',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateAuthority(
    id: string,
    dto: UpdateExamAuthorityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.examinationAuthority.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Examination authority not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.examinationAuthority.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.scope !== undefined
          ? { scope: dto.scope.trim().toUpperCase() }
          : {}),
        ...(dto.countryId !== undefined ? { countryId: dto.countryId } : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId } : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.exam_authority.updated',
      targetEntity: 'ExaminationAuthority',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listExamSchedules(examinationId: string) {
    return this.prisma.examinationSession.findMany({
      where: { examinationId },
      orderBy: { createdAt: 'desc' },
      include: {
        academicSession: { select: { id: true, code: true, name: true } },
        schedules: { orderBy: { startDate: 'asc' } },
      },
    });
  }

  async addExamSchedule(
    examinationId: string,
    dto: CreateExamScheduleDto,
    actorId: string,
    correlationId?: string,
  ) {
    const exam = await this.prisma.examination.findUnique({
      where: { id: examinationId },
    });
    if (!exam) {
      throw new AppException('Examination not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const acadSession = await this.prisma.academicSession.findUnique({
      where: { id: dto.academicSessionId },
    });
    if (!acadSession) {
      throw new AppException('Academic session not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new AppException('Valid start date and end date are required.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    if (end < start) {
      throw new AppException('End date cannot be earlier than start date.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const sessionCode = `${exam.code}-${acadSession.code}`;
    let examSession = await this.prisma.examinationSession.findFirst({
      where: {
        examinationId,
        academicSessionId: dto.academicSessionId,
      },
    });

    if (!examSession) {
      examSession = await this.prisma.examinationSession.create({
        data: {
          examinationId,
          academicSessionId: dto.academicSessionId,
          sessionCode,
          sessionLabel: `${exam.shortName ?? exam.code} ${acadSession.name}`,
        },
      });
    }

    const schedule = await this.prisma.examinationSchedule.create({
      data: {
        examSessionId: examSession.id,
        eventType: dto.eventType.trim().toUpperCase(),
        eventName: dto.eventName.trim(),
        startDate: start,
        endDate: end,
        isTentative: dto.isTentative ?? false,
        notes: dto.notes?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.exam_schedule.created',
      targetEntity: 'ExaminationSchedule',
      targetRecordId: schedule.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        examinationId,
        eventType: schedule.eventType,
        eventName: schedule.eventName,
      },
    });

    return schedule;
  }

  deleteExamination(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.examination.delete({ where: { id } }),
      'Examination',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.examination.deleted',
        targetEntity: 'Examination',
        correlationId,
      },
    );
  }

  bulkDeleteExaminations(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.examination.deleteMany({ where: { id: { in: ids } } }),
      'Examinations',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.examination.bulk_deleted',
        targetEntity: 'Examination',
        correlationId,
      },
    );
  }

  deleteAuthority(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.examinationAuthority.delete({ where: { id } }),
      'Examination authority',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.exam_authority.deleted',
        targetEntity: 'ExaminationAuthority',
        correlationId,
      },
    );
  }

  bulkDeleteAuthorities(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.examinationAuthority.deleteMany({
          where: { id: { in: ids } },
        }),
      'Examination authorities',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.exam_authority.bulk_deleted',
        targetEntity: 'ExaminationAuthority',
        correlationId,
      },
    );
  }
}
