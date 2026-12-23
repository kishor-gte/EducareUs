import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import { AuditOutcome, type Prisma } from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  executeAdminBulkDelete,
  executeAdminDelete,
} from './admin-delete.helper';
import {
  type CreatePredictorFieldDto,
  type UpdatePredictorFieldDto,
} from '../predictors/dto/predictors.dto';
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
        take: 500,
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
        ...(dto.shortName !== undefined
          ? { shortName: dto.shortName?.trim() || null }
          : {}),
        ...(dto.authorityScope !== undefined
          ? { authorityScope: dto.authorityScope.trim().toUpperCase() }
          : {}),
        ...(dto.countryId !== undefined ? { countryId: dto.countryId } : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId } : {}),
        ...(dto.websiteUrl !== undefined
          ? { websiteUrl: dto.websiteUrl?.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { state: { select: { id: true, code: true, name: true } } },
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
        ...(dto.academicSessionId !== undefined
          ? { academicSessionId: dto.academicSessionId }
          : {}),
        ...(dto.authorityId !== undefined
          ? { authorityId: dto.authorityId }
          : {}),
        ...(dto.stateId !== undefined ? { stateId: dto.stateId } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: {
        academicSession: { select: { id: true, code: true, name: true } },
        authority: {
          select: { id: true, code: true, name: true, shortName: true },
        },
        state: { select: { id: true, code: true, name: true } },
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
    if (
      dto.openingRank !== undefined &&
      dto.closingRank !== undefined &&
      dto.openingRank > dto.closingRank
    ) {
      throw new AppException(
        'Opening rank must be less than or equal to closing rank.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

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
        openingScore: dto.openingScore ?? null,
        closingScore: dto.closingScore ?? null,
        cutoffPercentage: dto.cutoffPercentage ?? null,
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
    if (
      dto.openingRank !== undefined &&
      dto.openingRank !== null &&
      dto.closingRank !== undefined &&
      dto.closingRank !== null &&
      dto.openingRank > dto.closingRank
    ) {
      throw new AppException(
        'Opening rank must be less than or equal to closing rank.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const updated = await this.prisma.historicalCutoff.update({
      where: { id },
      data: {
        ...(dto.offeringId !== undefined ? { offeringId: dto.offeringId } : {}),
        ...(dto.academicSessionId !== undefined
          ? { academicSessionId: dto.academicSessionId }
          : {}),
        ...(dto.examinationId !== undefined
          ? { examinationId: dto.examinationId }
          : {}),
        ...(dto.counsellingRoundId !== undefined
          ? { counsellingRoundId: dto.counsellingRoundId }
          : {}),
        ...(dto.quotaId !== undefined ? { quotaId: dto.quotaId } : {}),
        ...(dto.reservationCategoryId !== undefined
          ? { reservationCategoryId: dto.reservationCategoryId }
          : {}),
        ...(dto.cutoffType !== undefined
          ? { cutoffType: dto.cutoffType.trim().toUpperCase() }
          : {}),
        ...(dto.openingRank !== undefined
          ? { openingRank: dto.openingRank }
          : {}),
        ...(dto.closingRank !== undefined
          ? { closingRank: dto.closingRank }
          : {}),
        ...(dto.openingScore !== undefined
          ? { openingScore: dto.openingScore }
          : {}),
        ...(dto.closingScore !== undefined
          ? { closingScore: dto.closingScore }
          : {}),
        ...(dto.cutoffPercentage !== undefined
          ? { cutoffPercentage: dto.cutoffPercentage }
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

  async getPredictorReviews() {
    const [pendingSources, unverifiedInstitutions] = await Promise.all([
      this.prisma.predictorSource.findMany({
        where: { verificationStatus: 'PENDING_ADMIN_REVIEW' },
        orderBy: { retrievedAt: 'desc' },
        take: 50,
        include: {
          request: {
            select: {
              programmeCode: true,
              examinationCode: true,
              admissionYear: true,
            },
          },
        },
      }),
      this.prisma.predictorResult.findMany({
        where: { needsAdminVerification: true },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          institutionName: true,
          city: true,
          state: true,
          programmeCode: true,
          examinationCode: true,
          latestCutoffRank: true,
          latestCutoffYear: true,
          sourceUrl: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      pendingSources,
      unverifiedInstitutions,
    };
  }

  async reviewPredictorSource(
    sourceId: string,
    status: 'VERIFIED_BY_ADMIN' | 'REJECTED',
    actorId: string,
    notes?: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.predictorSource.findUnique({
      where: { id: sourceId },
    });
    if (!existing) {
      throw new AppException('Predictor source not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.predictorSource.update({
      where: { id: sourceId },
      data: {
        verificationStatus: status,
        reviewedByUserId: actorId,
        reviewedAt: new Date(),
        reviewNotes: notes?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.predictor_source.reviewed',
      targetEntity: 'PredictorSource',
      targetRecordId: sourceId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { status },
    });

    return updated;
  }

  async getPredictorMonitoring() {
    const [
      totalRequests,
      completedRequests,
      failedRequests,
      geminiRequests,
      fallbackRequests,
    ] = await Promise.all([
      this.prisma.predictorRequest.count(),
      this.prisma.predictorRequest.count({ where: { jobStatus: 'COMPLETED' } }),
      this.prisma.predictorRequest.count({ where: { jobStatus: 'FAILED' } }),
      this.prisma.predictorRequest.count({ where: { geminiUsed: true } }),
      this.prisma.predictorRequest.count({ where: { fallbackUsed: true } }),
    ]);

    const recentFailures = await this.prisma.predictorRequest.findMany({
      where: { jobStatus: 'FAILED' },
      orderBy: { updatedAt: 'desc' },
      take: 10,
      select: {
        id: true,
        programmeCode: true,
        examinationCode: true,
        errorMessage: true,
        updatedAt: true,
      },
    });

    return {
      totalRequests,
      completedRequests,
      failedRequests,
      geminiRequests,
      fallbackRequests,
      recentFailures,
    };
  }

  async listPredictorFields() {
    const fields = await this.prisma.predictorFieldDefinition.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return fields.map((f) => ({
      ...f,
      minValue: f.minValue ? Number(f.minValue) : null,
      maxValue: f.maxValue ? Number(f.maxValue) : null,
    }));
  }

  async createPredictorField(
    dto: CreatePredictorFieldDto,
    actorId: string,
    correlationId?: string,
  ) {
    if (
      dto.minValue !== undefined &&
      dto.maxValue !== undefined &&
      dto.minValue > dto.maxValue
    ) {
      throw new AppException('minValue cannot be greater than maxValue.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    if (
      dto.fieldType === 'SELECT' &&
      (!dto.options || dto.options.length === 0)
    ) {
      throw new AppException(
        'SELECT fields require at least one dropdown option.',
        { statusCode: HttpStatus.BAD_REQUEST, code: ErrorCode.BAD_REQUEST },
      );
    }

    const existing = await this.prisma.predictorFieldDefinition.findUnique({
      where: { fieldKey: dto.fieldKey },
    });
    if (existing) {
      throw new AppException(
        `A predictor field with key "${dto.fieldKey}" already exists.`,
        { statusCode: HttpStatus.CONFLICT, code: ErrorCode.CONFLICT },
      );
    }

    const created = await this.prisma.predictorFieldDefinition.create({
      data: {
        fieldKey: dto.fieldKey,
        label: dto.label.trim(),
        fieldType: dto.fieldType,
        section: dto.section,
        programmeCodes: dto.programmeCodes ?? [],
        examinationCodes: dto.examinationCodes ?? [],
        placeholder: dto.placeholder?.trim() || null,
        helpText: dto.helpText?.trim() || null,
        options: dto.options
          ? (JSON.parse(JSON.stringify(dto.options)) as Prisma.InputJsonValue)
          : undefined,
        minValue: dto.minValue ?? null,
        maxValue: dto.maxValue ?? null,
        isRequired: dto.isRequired ?? false,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 100,
        createdByUserId: actorId,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.predictor_field.created',
      targetEntity: 'PredictorFieldDefinition',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { fieldKey: created.fieldKey },
    });

    return {
      ...created,
      minValue: created.minValue ? Number(created.minValue) : null,
      maxValue: created.maxValue ? Number(created.maxValue) : null,
    };
  }

  async updatePredictorField(
    id: string,
    dto: UpdatePredictorFieldDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.predictorFieldDefinition.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Predictor field not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const nextMin =
      dto.minValue !== undefined
        ? dto.minValue
        : existing.minValue !== null
          ? Number(existing.minValue)
          : null;
    const nextMax =
      dto.maxValue !== undefined
        ? dto.maxValue
        : existing.maxValue !== null
          ? Number(existing.maxValue)
          : null;
    if (nextMin !== null && nextMax !== null && nextMin > nextMax) {
      throw new AppException('minValue cannot be greater than maxValue.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const updated = await this.prisma.predictorFieldDefinition.update({
      where: { id },
      data: {
        ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
        ...(dto.fieldType !== undefined ? { fieldType: dto.fieldType } : {}),
        ...(dto.section !== undefined ? { section: dto.section } : {}),
        ...(dto.programmeCodes !== undefined
          ? { programmeCodes: dto.programmeCodes }
          : {}),
        ...(dto.examinationCodes !== undefined
          ? { examinationCodes: dto.examinationCodes }
          : {}),
        ...(dto.placeholder !== undefined
          ? { placeholder: dto.placeholder?.trim() || null }
          : {}),
        ...(dto.helpText !== undefined
          ? { helpText: dto.helpText?.trim() || null }
          : {}),
        ...(dto.options !== undefined
          ? {
              options: JSON.parse(
                JSON.stringify(dto.options),
              ) as Prisma.InputJsonValue,
            }
          : {}),
        ...(dto.minValue !== undefined ? { minValue: dto.minValue } : {}),
        ...(dto.maxValue !== undefined ? { maxValue: dto.maxValue } : {}),
        ...(dto.isRequired !== undefined ? { isRequired: dto.isRequired } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.predictor_field.updated',
      targetEntity: 'PredictorFieldDefinition',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { fieldKey: updated.fieldKey, isActive: updated.isActive },
    });

    return {
      ...updated,
      minValue: updated.minValue ? Number(updated.minValue) : null,
      maxValue: updated.maxValue ? Number(updated.maxValue) : null,
    };
  }

  async deletePredictorField(
    id: string,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.predictorFieldDefinition.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Predictor field not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    await this.prisma.predictorFieldDefinition.delete({ where: { id } });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.predictor_field.deleted',
      targetEntity: 'PredictorFieldDefinition',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { fieldKey: existing.fieldKey },
    });

    return { deleted: true, id };
  }

  bulkDeletePredictorFields(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.predictorFieldDefinition.deleteMany({
          where: { id: { in: ids } },
        }),
      'Predictor fields',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.predictor_field.bulk_deleted',
        targetEntity: 'PredictorFieldDefinition',
        correlationId,
      },
    );
  }

  deleteCutoff(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.historicalCutoff.delete({ where: { id } }),
      'Historical cutoff',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.cutoff.deleted',
        targetEntity: 'HistoricalCutoff',
        correlationId,
      },
    );
  }

  bulkDeleteCutoffs(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.historicalCutoff.deleteMany({ where: { id: { in: ids } } }),
      'Historical cutoffs',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.cutoff.bulk_deleted',
        targetEntity: 'HistoricalCutoff',
        correlationId,
      },
    );
  }

  deleteSeatMatrix(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.seatMatrix.delete({ where: { id } }),
      'Seat matrix',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.seat_matrix.deleted',
        targetEntity: 'SeatMatrix',
        correlationId,
      },
    );
  }

  bulkDeleteSeatMatrices(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.seatMatrix.deleteMany({ where: { id: { in: ids } } }),
      'Seat matrices',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.seat_matrix.bulk_deleted',
        targetEntity: 'SeatMatrix',
        correlationId,
      },
    );
  }

  deleteFeeStructure(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.feeStructure.delete({ where: { id } }),
      'Fee structure',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.fee_structure.deleted',
        targetEntity: 'FeeStructure',
        correlationId,
      },
    );
  }

  bulkDeleteFeeStructures(
    ids: string[],
    actorId: string,
    correlationId?: string,
  ) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.feeStructure.deleteMany({ where: { id: { in: ids } } }),
      'Fee structures',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.fee_structure.bulk_deleted',
        targetEntity: 'FeeStructure',
        correlationId,
      },
    );
  }

  deleteCycle(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.admissionCycle.delete({ where: { id } }),
      'Admission cycle',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.admission_cycle.deleted',
        targetEntity: 'AdmissionCycle',
        correlationId,
      },
    );
  }

  bulkDeleteCycles(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () =>
        this.prisma.admissionCycle.deleteMany({ where: { id: { in: ids } } }),
      'Admission cycles',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.admission_cycle.bulk_deleted',
        targetEntity: 'AdmissionCycle',
        correlationId,
      },
    );
  }

  deleteAuthority(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.admissionAuthority.delete({ where: { id } }),
      'Admission authority',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.admission_authority.deleted',
        targetEntity: 'AdmissionAuthority',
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
        this.prisma.admissionAuthority.deleteMany({
          where: { id: { in: ids } },
        }),
      'Admission authorities',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.admission_authority.bulk_deleted',
        targetEntity: 'AdmissionAuthority',
        correlationId,
      },
    );
  }
}
