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
  type AdminListAcademicsQueryDto,
  type CreateDisciplineDto,
  type CreateEducationLevelDto,
  type CreateProgrammeDto,
  type CreateQualificationDto,
  type CreateStreamDto,
  type UpdateDisciplineDto,
  type UpdateEducationLevelDto,
  type UpdateProgrammeDto,
  type UpdateQualificationDto,
  type UpdateStreamDto,
} from './dto/admin-academics.dto';

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class AdminAcademicsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getLookups() {
    const [
      educationLevels,
      streams,
      disciplines,
      qualifications,
      qualificationCategories,
    ] = await Promise.all([
      this.prisma.educationLevel.findMany({
        where: { isActive: true },
        orderBy: { hierarchyOrder: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.stream.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.discipline.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.qualification.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          shortName: true,
          educationLevelId: true,
          qualificationCategoryId: true,
        },
      }),
      this.prisma.qualificationCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
    ]);

    return {
      educationLevels,
      streams,
      disciplines,
      qualifications,
      qualificationCategories,
    };
  }

  async listLevels(query: AdminListAcademicsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.EducationLevelWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.educationLevel.count({ where }),
      this.prisma.educationLevel.findMany({
        where,
        skip,
        take: limit,
        orderBy: { hierarchyOrder: 'asc' },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createLevel(
    dto: CreateEducationLevelDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.educationLevel.create({
      data: {
        code,
        name: dto.name.trim(),
        slug: toSlug(code),
        hierarchyOrder: dto.hierarchyOrder ?? 0,
        isPostClass10: dto.isPostClass10 ?? true,
        description: dto.description?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.academic_level.created',
      targetEntity: 'EducationLevel',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateLevel(
    id: string,
    dto: UpdateEducationLevelDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.educationLevel.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Education level not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.educationLevel.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.hierarchyOrder !== undefined
          ? { hierarchyOrder: dto.hierarchyOrder }
          : {}),
        ...(dto.isPostClass10 !== undefined
          ? { isPostClass10: dto.isPostClass10 }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.academic_level.updated',
      targetEntity: 'EducationLevel',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listStreams(query: AdminListAcademicsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.StreamWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.stream.count({ where }),
      this.prisma.stream.findMany({
        where,
        skip,
        take: limit,
        orderBy: { sortOrder: 'asc' },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createStream(
    dto: CreateStreamDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.stream.create({
      data: {
        code,
        name: dto.name.trim(),
        slug: toSlug(code),
        sortOrder: dto.sortOrder ?? 0,
        description: dto.description?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.academic_stream.created',
      targetEntity: 'Stream',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateStream(
    id: string,
    dto: UpdateStreamDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.stream.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('Stream not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.stream.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.academic_stream.updated',
      targetEntity: 'Stream',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listDisciplines(query: AdminListAcademicsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.DisciplineWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.discipline.count({ where }),
      this.prisma.discipline.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createDiscipline(
    dto: CreateDisciplineDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.discipline.create({
      data: {
        code,
        name: dto.name.trim(),
        slug: toSlug(code),
        isInterdisciplinary: dto.isInterdisciplinary ?? false,
        description: dto.description?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.academic_discipline.created',
      targetEntity: 'Discipline',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateDiscipline(
    id: string,
    dto: UpdateDisciplineDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.discipline.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('Discipline not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.discipline.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.isInterdisciplinary !== undefined
          ? { isInterdisciplinary: dto.isInterdisciplinary }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.academic_discipline.updated',
      targetEntity: 'Discipline',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listProgrammes(query: AdminListAcademicsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.ProgrammeWhereInput = {
      ...(query.educationLevelId
        ? { educationLevelId: query.educationLevelId }
        : {}),
      ...(query.streamId ? { streamId: query.streamId } : {}),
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
      this.prisma.programme.count({ where }),
      this.prisma.programme.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          educationLevel: { select: { id: true, code: true, name: true } },
          qualification: { select: { id: true, code: true, name: true } },
          stream: { select: { id: true, code: true, name: true } },
          discipline: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createProgramme(
    dto: CreateProgrammeDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.programme.create({
      data: {
        code,
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        description: dto.description?.trim() || null,
        slug: `${toSlug(code)}-${Date.now().toString(36)}`,
        educationLevelId: dto.educationLevelId,
        qualificationId: dto.qualificationId,
        streamId: dto.streamId ?? null,
        disciplineId: dto.disciplineId ?? null,
        branchId: dto.branchId ?? null,
        specialisationId: dto.specialisationId ?? null,
        defaultDurationId: dto.defaultDurationId ?? null,
        defaultStudyModeId: dto.defaultStudyModeId ?? null,
        defaultLearningModeId: dto.defaultLearningModeId ?? null,
        creditSystemId: dto.creditSystemId ?? null,
      },
      include: {
        educationLevel: { select: { id: true, code: true, name: true } },
        qualification: { select: { id: true, code: true, name: true } },
        stream: { select: { id: true, code: true, name: true } },
        discipline: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, code: true, name: true } },
        specialisation: { select: { id: true, code: true, name: true } },
        defaultDuration: {
          select: { id: true, code: true, displayLabel: true },
        },
        defaultStudyMode: { select: { id: true, code: true, name: true } },
        defaultLearningMode: { select: { id: true, code: true, name: true } },
        creditSystem: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.programme.created',
      targetEntity: 'Programme',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateProgramme(
    id: string,
    dto: UpdateProgrammeDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.programme.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('Programme not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.programme.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName?.trim() || null }
          : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(dto.educationLevelId !== undefined
          ? { educationLevelId: dto.educationLevelId }
          : {}),
        ...(dto.qualificationId !== undefined
          ? { qualificationId: dto.qualificationId }
          : {}),
        ...(dto.streamId !== undefined ? { streamId: dto.streamId } : {}),
        ...(dto.disciplineId !== undefined
          ? { disciplineId: dto.disciplineId }
          : {}),
        ...(dto.branchId !== undefined ? { branchId: dto.branchId } : {}),
        ...(dto.specialisationId !== undefined
          ? { specialisationId: dto.specialisationId }
          : {}),
        ...(dto.defaultDurationId !== undefined
          ? { defaultDurationId: dto.defaultDurationId }
          : {}),
        ...(dto.defaultStudyModeId !== undefined
          ? { defaultStudyModeId: dto.defaultStudyModeId }
          : {}),
        ...(dto.defaultLearningModeId !== undefined
          ? { defaultLearningModeId: dto.defaultLearningModeId }
          : {}),
        ...(dto.creditSystemId !== undefined
          ? { creditSystemId: dto.creditSystemId }
          : {}),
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
      },
      include: {
        educationLevel: { select: { id: true, code: true, name: true } },
        qualification: { select: { id: true, code: true, name: true } },
        stream: { select: { id: true, code: true, name: true } },
        discipline: { select: { id: true, code: true, name: true } },
        branch: { select: { id: true, code: true, name: true } },
        specialisation: { select: { id: true, code: true, name: true } },
        defaultDuration: {
          select: { id: true, code: true, displayLabel: true },
        },
        defaultStudyMode: { select: { id: true, code: true, name: true } },
        defaultLearningMode: { select: { id: true, code: true, name: true } },
        creditSystem: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.programme.updated',
      targetEntity: 'Programme',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        verificationStatus: updated.verificationStatus,
        publicationStatus: updated.publicationStatus,
      },
    });

    return updated;
  }

  async listQualifications(query: AdminListAcademicsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.QualificationWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.qualification.count({ where }),
      this.prisma.qualification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          category: { select: { id: true, code: true, name: true } },
          educationLevel: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createQualification(
    dto: CreateQualificationDto,
    actorId: string,
    correlationId?: string,
  ) {
    const code = dto.code.trim().toUpperCase();
    const created = await this.prisma.qualification.create({
      data: {
        code,
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        qualificationCategoryId: dto.qualificationCategoryId,
        educationLevelId: dto.educationLevelId,
        description: dto.description?.trim() || null,
      },
      include: {
        category: { select: { id: true, code: true, name: true } },
        educationLevel: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.qualification.created',
      targetEntity: 'Qualification',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateQualification(
    id: string,
    dto: UpdateQualificationDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.qualification.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Qualification not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.qualification.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.qualificationCategoryId !== undefined
          ? { qualificationCategoryId: dto.qualificationCategoryId }
          : {}),
        ...(dto.educationLevelId !== undefined
          ? { educationLevelId: dto.educationLevelId }
          : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: {
        category: { select: { id: true, code: true, name: true } },
        educationLevel: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.qualification.updated',
      targetEntity: 'Qualification',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  deleteEducationLevel(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.educationLevel.delete({ where: { id } }),
      'Education level',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.education_level.deleted',
        targetEntity: 'EducationLevel',
        correlationId,
      },
    );
  }

  bulkDeleteEducationLevels(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.educationLevel.deleteMany({ where: { id: { in: ids } } }),
      'Education levels',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.education_level.bulk_deleted',
        targetEntity: 'EducationLevel',
        correlationId,
      },
    );
  }

  deleteStream(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.stream.delete({ where: { id } }),
      'Stream',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.stream.deleted',
        targetEntity: 'Stream',
        correlationId,
      },
    );
  }

  bulkDeleteStreams(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.stream.deleteMany({ where: { id: { in: ids } } }),
      'Streams',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.stream.bulk_deleted',
        targetEntity: 'Stream',
        correlationId,
      },
    );
  }

  deleteDiscipline(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.discipline.delete({ where: { id } }),
      'Discipline',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.discipline.deleted',
        targetEntity: 'Discipline',
        correlationId,
      },
    );
  }

  bulkDeleteDisciplines(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.discipline.deleteMany({ where: { id: { in: ids } } }),
      'Disciplines',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.discipline.bulk_deleted',
        targetEntity: 'Discipline',
        correlationId,
      },
    );
  }

  deleteProgramme(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.programme.delete({ where: { id } }),
      'Programme',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.programme.deleted',
        targetEntity: 'Programme',
        correlationId,
      },
    );
  }

  bulkDeleteProgrammes(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.programme.deleteMany({ where: { id: { in: ids } } }),
      'Programmes',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.programme.bulk_deleted',
        targetEntity: 'Programme',
        correlationId,
      },
    );
  }

  deleteQualification(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.qualification.delete({ where: { id } }),
      'Qualification',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.qualification.deleted',
        targetEntity: 'Qualification',
        correlationId,
      },
    );
  }

  bulkDeleteQualifications(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.qualification.deleteMany({ where: { id: { in: ids } } }),
      'Qualifications',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.qualification.bulk_deleted',
        targetEntity: 'Qualification',
        correlationId,
      },
    );
  }
}
