import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import { AuditOutcome, type Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  type AdminListAdmissionsQueryDto,
  type CreateAdmissionAuthorityDto,
  type CreateAdmissionCycleDto,
  type CreateCutoffDto,
  type CreateFeeStructureDto,
  type CreateSeatMatrixDto,
  type UpdateAdmissionAuthorityDto,
  type UpdateAdmissionCycleDto,
  type UpdateCutoffDto,
  type UpdateFeeStructureDto,
  type UpdateSeatMatrixDto,
} from './dto/admin-admissions.dto';

@Injectable()
export class AdminAdmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getLookups() {
    const [
      authorities,
      academicSessions,
      quotas,
      categories,
      examinations,
      offerings,
      counsellingRounds,
      cycles,
      countries,
      states,
    ] = await Promise.all([
      this.prisma.admissionAuthority.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, shortName: true },
      }),
      this.prisma.academicSession.findMany({
        orderBy: { startYear: 'desc' },
        select: { id: true, code: true, name: true, startYear: true },
      }),
      this.prisma.admissionQuota.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, scope: true },
      }),
      this.prisma.reservationCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.examination.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, shortName: true },
      }),
      this.prisma.programmeOffering.findMany({
        where: { isActive: true },
        take: 100,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          offeringCode: true,
          institution: {
            select: { id: true, canonicalName: true, shortName: true },
          },
          programme: {
            select: { id: true, code: true, name: true, shortName: true },
          },
        },
      }),
      this.prisma.counsellingRound.findMany({
        orderBy: { roundNumber: 'asc' },
        select: {
          id: true,
          roundNumber: true,
          roundName: true,
          roundType: true,
        },
      }),
      this.prisma.admissionCycle.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          cycleCode: true,
          cycleName: true,
          academicSessionId: true,
        },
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

    return {
      authorities,
      academicSessions,
      quotas,
      categories,
      examinations,
      offerings,
      counsellingRounds,
      cycles,
      countries,
      states,
    };
  }

  async listAuthorities(query: AdminListAdmissionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.AdmissionAuthorityWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.admissionAuthority.count({ where }),
      this.prisma.admissionAuthority.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: { state: { select: { id: true, code: true, name: true } } },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createAuthority(
    dto: CreateAdmissionAuthorityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.admissionAuthority.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        authorityScope: dto.authorityScope.trim().toUpperCase(),
        countryId: dto.countryId,
        stateId: dto.stateId ?? null,
        websiteUrl: dto.websiteUrl?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.admission_authority.created',
      targetEntity: 'AdmissionAuthority',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateAuthority(
    id: string,
    dto: UpdateAdmissionAuthorityDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.admissionAuthority.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Admission authority not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.admissionAuthority.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.admission_authority.updated',
      targetEntity: 'AdmissionAuthority',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listCycles(query: AdminListAdmissionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.AdmissionCycleWhereInput = {
      ...(query.academicSessionId
        ? { academicSessionId: query.academicSessionId }
        : {}),
      ...(query.search
        ? {
            OR: [
              { cycleName: { contains: query.search, mode: 'insensitive' } },
              { cycleCode: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.admissionCycle.count({ where }),
      this.prisma.admissionCycle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          academicSession: { select: { id: true, code: true, name: true } },
          authority: {
            select: { id: true, code: true, name: true, shortName: true },
          },
          state: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createCycle(
    dto: CreateAdmissionCycleDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.admissionCycle.create({
      data: {
        academicSessionId: dto.academicSessionId,
        authorityId: dto.authorityId,
        stateId: dto.stateId ?? null,
        cycleCode: dto.cycleCode.trim().toUpperCase(),
        cycleName: dto.cycleName.trim(),
      },
      include: {
        academicSession: { select: { id: true, code: true, name: true } },
        authority: {
          select: { id: true, code: true, name: true, shortName: true },
        },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.admission_cycle.created',
      targetEntity: 'AdmissionCycle',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { cycleCode: created.cycleCode, cycleName: created.cycleName },
    });

    return created;
  }

  async updateCycle(
    id: string,
    dto: UpdateAdmissionCycleDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.admissionCycle.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Admission cycle not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.admissionCycle.update({
      where: { id },
      data: {
        ...(dto.cycleName !== undefined
          ? { cycleName: dto.cycleName.trim() }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.admission_cycle.updated',
      targetEntity: 'AdmissionCycle',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { cycleCode: updated.cycleCode, isActive: updated.isActive },
    });

    return updated;
  }

  async listCutoffs(query: AdminListAdmissionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.HistoricalCutoffWhereInput = {
      ...(query.academicSessionId
        ? { academicSessionId: query.academicSessionId }
        : {}),
      ...(query.examinationId ? { examinationId: query.examinationId } : {}),
      ...(query.quotaId ? { quotaId: query.quotaId } : {}),
      ...(query.reservationCategoryId
        ? { reservationCategoryId: query.reservationCategoryId }
        : {}),
      ...(query.search
        ? {
            offering: {
              OR: [
                {
                  institution: {
                    canonicalName: {
                      contains: query.search,
                      mode: 'insensitive',
                    },
                  },
                },
                {
                  programme: {
                    name: { contains: query.search, mode: 'insensitive' },
                  },
                },
              ],
            },
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.historicalCutoff.count({ where }),
      this.prisma.historicalCutoff.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: 'desc' }],
        include: {
          academicSession: { select: { id: true, code: true, name: true } },
          examination: {
            select: { id: true, code: true, name: true, shortName: true },
          },
          counsellingRound: {
            select: { id: true, roundNumber: true, roundName: true },
          },
          quota: { select: { id: true, code: true, name: true } },
          reservationCategory: { select: { id: true, code: true, name: true } },
          offering: {
            select: {
              id: true,
              institution: {
                select: { id: true, canonicalName: true, shortName: true },
              },
              programme: {
                select: { id: true, code: true, name: true, shortName: true },
              },
            },
          },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createCutoff(
    dto: CreateCutoffDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.historicalCutoff.create({
      data: {
        offeringId: dto.offeringId,
        academicSessionId: dto.academicSessionId,
        examinationId: dto.examinationId ?? null,
        counsellingRoundId: dto.counsellingRoundId ?? null,
        quotaId: dto.quotaId,
        reservationCategoryId: dto.reservationCategoryId,
        cutoffType: dto.cutoffType.trim().toUpperCase(),
        openingRank: dto.openingRank ?? null,
        closingRank: dto.closingRank ?? null,
        sourceUrl: dto.sourceUrl?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cutoff.created',
      targetEntity: 'HistoricalCutoff',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        offeringId: created.offeringId,
        academicSessionId: created.academicSessionId,
        closingRank: created.closingRank,
      },
    });

    return created;
  }

  async listSeatMatrices(query: AdminListAdmissionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.SeatMatrixWhereInput = {
      ...(query.academicSessionId
        ? { academicSessionId: query.academicSessionId }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.seatMatrix.count({ where }),
      this.prisma.seatMatrix.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          academicSession: { select: { id: true, code: true, name: true } },
          admissionCycle: {
            select: { id: true, cycleCode: true, cycleName: true },
          },
          offering: {
            select: {
              id: true,
              institution: {
                select: { id: true, canonicalName: true, shortName: true },
              },
              programme: {
                select: { id: true, code: true, name: true, shortName: true },
              },
            },
          },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createSeatMatrix(
    dto: CreateSeatMatrixDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.seatMatrix.create({
      data: {
        admissionCycleId: dto.admissionCycleId,
        offeringId: dto.offeringId,
        academicSessionId: dto.academicSessionId,
        totalApprovedSeats: dto.totalApprovedSeats,
        intakeNotes: dto.intakeNotes?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.seat_matrix.created',
      targetEntity: 'SeatMatrix',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        offeringId: created.offeringId,
        totalApprovedSeats: created.totalApprovedSeats,
      },
    });

    return created;
  }

  async updateCutoff(
    id: string,
    dto: UpdateCutoffDto,
    actorId: string,
    correlationId?: string,
  ) {
    const updated = await this.prisma.historicalCutoff.update({
      where: { id },
      data: {
        ...(dto.openingRank !== undefined
          ? { openingRank: dto.openingRank }
          : {}),
        ...(dto.closingRank !== undefined
          ? { closingRank: dto.closingRank }
          : {}),
        ...(dto.sourceUrl !== undefined
          ? { sourceUrl: dto.sourceUrl?.trim() || null }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cutoff.updated',
      targetEntity: 'HistoricalCutoff',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        openingRank: updated.openingRank,
        closingRank: updated.closingRank,
      },
    });

    return updated;
  }

  async updateSeatMatrix(
    id: string,
    dto: UpdateSeatMatrixDto,
    actorId: string,
    correlationId?: string,
  ) {
    const updated = await this.prisma.seatMatrix.update({
      where: { id },
      data: {
        ...(dto.totalApprovedSeats !== undefined
          ? { totalApprovedSeats: dto.totalApprovedSeats }
          : {}),
        ...(dto.intakeNotes !== undefined
          ? { intakeNotes: dto.intakeNotes?.trim() || null }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.seat_matrix.updated',
      targetEntity: 'SeatMatrix',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { totalApprovedSeats: updated.totalApprovedSeats },
    });

    return updated;
  }

  async listFeeStructures(query: AdminListAdmissionsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.FeeStructureWhereInput = {
      ...(query.academicSessionId
        ? { academicSessionId: query.academicSessionId }
        : {}),
      ...(query.quotaId ? { quotaId: query.quotaId } : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.feeStructure.count({ where }),
      this.prisma.feeStructure.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          academicSession: { select: { id: true, code: true, name: true } },
          quota: { select: { id: true, code: true, name: true } },
          reservationCategory: { select: { id: true, code: true, name: true } },
          offering: {
            select: {
              id: true,
              institution: {
                select: { id: true, canonicalName: true, shortName: true },
              },
              programme: {
                select: { id: true, code: true, name: true, shortName: true },
              },
            },
          },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createFeeStructure(
    dto: CreateFeeStructureDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.feeStructure.create({
      data: {
        offeringId: dto.offeringId,
        academicSessionId: dto.academicSessionId,
        quotaId: dto.quotaId ?? null,
        reservationCategoryId: dto.reservationCategoryId ?? null,
        totalAnnualAmount: dto.totalAnnualAmount,
        totalProgrammeAmount: dto.totalProgrammeAmount ?? null,
        notes: dto.notes?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.fee_structure.created',
      targetEntity: 'FeeStructure',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        offeringId: created.offeringId,
        totalAnnualAmount: Number(created.totalAnnualAmount),
      },
    });

    return created;
  }

  async updateFeeStructure(
    id: string,
    dto: UpdateFeeStructureDto,
    actorId: string,
    correlationId?: string,
  ) {
    const updated = await this.prisma.feeStructure.update({
      where: { id },
      data: {
        ...(dto.totalAnnualAmount !== undefined
          ? { totalAnnualAmount: dto.totalAnnualAmount }
          : {}),
        ...(dto.totalProgrammeAmount !== undefined
          ? { totalProgrammeAmount: dto.totalProgrammeAmount }
          : {}),
        ...(dto.notes !== undefined
          ? { notes: dto.notes?.trim() || null }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.fee_structure.updated',
      targetEntity: 'FeeStructure',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        totalAnnualAmount: Number(updated.totalAnnualAmount),
      },
    });

    return updated;
  }
}
