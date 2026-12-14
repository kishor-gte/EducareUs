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
  type AdminListBoardsQueryDto,
  type AdminListInstitutionsQueryDto,
  type AdminListUniversitiesQueryDto,
  type CreateBoardDto,
  type CreateInstitutionDto,
  type CreateUniversityDto,
  type UpdateBoardDto,
  type UpdateInstitutionDto,
  type UpdateUniversityDto,
} from './dto/admin-institutions.dto';

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class AdminInstitutionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getLookups() {
    const [institutionTypes, ownerships, countries, states] = await Promise.all(
      [
        this.prisma.institutionType.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true },
        }),
        this.prisma.institutionOwnership.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true },
        }),
        this.prisma.country.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, iso2: true, name: true },
        }),
        this.prisma.stateUnionTerritory.findMany({
          where: { isActive: true },
          orderBy: { name: 'asc' },
          select: { id: true, code: true, name: true, countryId: true },
        }),
      ],
    );

    return { institutionTypes, ownerships, countries, states };
  }

  async listInstitutions(query: AdminListInstitutionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EducationalInstitutionWhereInput = {
      ...(query.stateId ? { stateId: query.stateId } : {}),
      ...(query.institutionTypeId
        ? { institutionTypeId: query.institutionTypeId }
        : {}),
      ...(query.ownershipId ? { ownershipId: query.ownershipId } : {}),
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus }
        : {}),
      ...(query.publicationStatus
        ? { publicationStatus: query.publicationStatus }
        : {}),
      ...(query.search
        ? {
            OR: [
              {
                canonicalName: { contains: query.search, mode: 'insensitive' },
              },
              { shortName: { contains: query.search, mode: 'insensitive' } },
              { slug: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [totalItems, items] = await Promise.all([
      this.prisma.educationalInstitution.count({ where }),
      this.prisma.educationalInstitution.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          institutionType: { select: { id: true, code: true, name: true } },
          ownership: { select: { id: true, code: true, name: true } },
          state: { select: { id: true, code: true, name: true } },
          parentUniversity: {
            select: { id: true, name: true, shortName: true },
          },
        },
      }),
    ]);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async createInstitution(
    dto: CreateInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    const slug = dto.slug
      ? toSlug(dto.slug)
      : `${toSlug(dto.canonicalName)}-${Date.now().toString(36)}`;
    const created = await this.prisma.educationalInstitution.create({
      data: {
        canonicalName: dto.canonicalName.trim(),
        shortName: dto.shortName?.trim() || null,
        slug,
        institutionTypeId: dto.institutionTypeId,
        ownershipId: dto.ownershipId,
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        parentUniversityId: dto.parentUniversityId ?? null,
        establishedYear: dto.establishedYear ?? null,
        universityStatus: dto.universityStatus ?? 'NON_UNIVERSITY',
        isInstituteOfNationalImportance:
          dto.isInstituteOfNationalImportance ?? false,
        description: dto.description?.trim() || null,
      },
      include: {
        institutionType: { select: { id: true, code: true, name: true } },
        ownership: { select: { id: true, code: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.institution.created',
      targetEntity: 'EducationalInstitution',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { canonicalName: created.canonicalName, slug: created.slug },
    });

    return created;
  }

  async updateInstitution(
    id: string,
    dto: UpdateInstitutionDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.educationalInstitution.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Institution not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.educationalInstitution.update({
      where: { id },
      data: {
        ...(dto.canonicalName !== undefined
          ? { canonicalName: dto.canonicalName.trim() }
          : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.institutionTypeId !== undefined
          ? { institutionTypeId: dto.institutionTypeId }
          : {}),
        ...(dto.ownershipId !== undefined
          ? { ownershipId: dto.ownershipId }
          : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId || null } : {}),
        ...(dto.establishedYear !== undefined
          ? { establishedYear: dto.establishedYear }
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
        ...(dto.completenessStatus !== undefined
          ? { completenessStatus: dto.completenessStatus }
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
      include: {
        institutionType: { select: { id: true, code: true, name: true } },
        ownership: { select: { id: true, code: true, name: true } },
        state: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.institution.updated',
      targetEntity: 'EducationalInstitution',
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

  async listUniversities(query: AdminListUniversitiesQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.UniversityWhereInput = {
      ...(query.stateId ? { stateId: query.stateId } : {}),
      ...(query.verificationStatus
        ? { verificationStatus: query.verificationStatus }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { shortName: { contains: query.search, mode: 'insensitive' } },
              { aisheCode: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [totalItems, items] = await Promise.all([
      this.prisma.university.count({ where }),
      this.prisma.university.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          state: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async createUniversity(
    dto: CreateUniversityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const slug = dto.slug
      ? toSlug(dto.slug)
      : `${toSlug(dto.name)}-${Date.now().toString(36)}`;
    const created = await this.prisma.university.create({
      data: {
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        slug,
        universityCategory: dto.universityCategory.trim(),
        aisheCode: dto.aisheCode?.trim() || null,
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        establishedYear: dto.establishedYear ?? null,
        websiteUrl: dto.websiteUrl?.trim() || null,
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.university.created',
      targetEntity: 'University',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { name: created.name, slug: created.slug },
    });

    return created;
  }

  async updateUniversity(
    id: string,
    dto: UpdateUniversityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.university.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('University not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.university.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.universityCategory !== undefined
          ? { universityCategory: dto.universityCategory.trim() }
          : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl.trim() || null }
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
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.university.updated',
      targetEntity: 'University',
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

  async listBoards(query: AdminListBoardsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.EducationBoardWhereInput = {
      ...(query.boardScope ? { boardScope: query.boardScope } : {}),
      ...(query.stateId ? { stateId: query.stateId } : {}),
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

    const [totalItems, items] = await Promise.all([
      this.prisma.educationBoard.count({ where }),
      this.prisma.educationBoard.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          state: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, totalItems, page, limit);
  }

  async createBoard(
    dto: CreateBoardDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.educationBoard.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        boardScope: dto.boardScope.trim().toUpperCase(),
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        websiteUrl: dto.websiteUrl?.trim() || null,
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.board.created',
      targetEntity: 'EducationBoard',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateBoard(
    id: string,
    dto: UpdateBoardDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.educationBoard.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Education board not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.educationBoard.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName.trim() || null }
          : {}),
        ...(dto.boardScope !== undefined
          ? { boardScope: dto.boardScope.trim().toUpperCase() }
          : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { state: { select: { id: true, code: true, name: true } } },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.board.updated',
      targetEntity: 'EducationBoard',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }
}
