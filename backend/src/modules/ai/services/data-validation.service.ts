import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { type SupportedImportType } from '../schemas/extraction.schemas';

export interface ValidatedRecordResult {
  validationStatus:
    'VALID' | 'INVALID' | 'DUPLICATE' | 'UNMAPPED' | 'CONFLICTING';
  validationErrors: Array<{ field: string; code: string; message: string }>;
  mappingStatus: 'MAPPED' | 'PARTIAL' | 'UNMAPPED';
  mappedReferences: Record<string, string | null>;
  businessKeyHash: string;
  duplicateOfRecordId: string | null;
  conflictExistingId: string | null;
  conflictSummary: Record<string, unknown> | null;
}

function asStr(val: unknown): string {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  return '';
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

@Injectable()
export class DataValidationService {
  constructor(private readonly prisma: PrismaService) {}

  async validateAndMapBatchRecords(params: {
    importBatchId: string;
    importType: SupportedImportType;
    academicSessionId?: string | null;
    examinationId?: string | null;
  }): Promise<{
    total: number;
    valid: number;
    invalid: number;
    duplicate: number;
    unmapped: number;
    conflicting: number;
  }> {
    const [
      records,
      institutions,
      programmes,
      offerings,
      quotas,
      categories,
      aliases,
      cycles,
    ] = await Promise.all([
      this.prisma.aiImportRecord.findMany({
        where: { importBatchId: params.importBatchId },
        orderBy: { rowIndex: 'asc' },
      }),
      this.prisma.educationalInstitution.findMany({
        where: { isActive: true },
        select: { id: true, canonicalName: true, shortName: true, slug: true },
      }),
      this.prisma.programme.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true, shortName: true },
      }),
      this.prisma.programmeOffering.findMany({
        where: { isActive: true },
        select: {
          id: true,
          institutionId: true,
          programmeId: true,
          academicSessionId: true,
          offeringCode: true,
        },
      }),
      this.prisma.admissionQuota.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.reservationCategory.findMany({
        where: { isActive: true },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.referenceAlias.findMany({
        where: { isActive: true },
      }),
      this.prisma.admissionCycle.findMany({
        where: { isActive: true },
        select: {
          id: true,
          cycleCode: true,
          cycleName: true,
          academicSessionId: true,
        },
      }),
    ]);

    const aliasMap = new Map<string, string>();
    for (const a of aliases) {
      aliasMap.set(`${a.entityType}:${a.normalizedAlias}`, a.targetId);
    }

    const seenKeys = new Map<string, string>();
    let valid = 0;
    let invalid = 0;
    let duplicate = 0;
    let unmapped = 0;
    let conflicting = 0;

    for (const rec of records) {
      const norm = rec.normalizedPayload as Record<string, unknown>;
      const errors: Array<{ field: string; code: string; message: string }> =
        [];
      const mapped: Record<string, string | null> = {
        academicSessionId: params.academicSessionId ?? null,
        examinationId: params.examinationId ?? null,
      };

      let businessKeyRaw: string;

      if (
        params.importType === 'HISTORICAL_CUTOFFS' ||
        params.importType === 'SEAT_MATRICES'
      ) {
        const instName = asStr(norm.institutionName).trim();
        const instCode = asStr(norm.institutionCode).trim();
        const progName = asStr(norm.programmeName).trim();
        const progCode = asStr(norm.programmeCode).trim();

        if (!instName && !instCode) {
          errors.push({
            field: 'institutionName',
            code: 'REQUIRED_FIELD',
            message: 'Institution name or code is required',
          });
        }
        if (!progName && !progCode) {
          errors.push({
            field: 'programmeName',
            code: 'REQUIRED_FIELD',
            message: 'Programme name or code is required',
          });
        }

        // 1. Resolve Institution
        const normInst = normalizeText(instName);
        const normInstCode = normalizeText(instCode);
        const instAlias =
          aliasMap.get(`INSTITUTION:${normInst}`) ??
          aliasMap.get(`INSTITUTION:${normInstCode}`);
        const matchedInst = instAlias
          ? institutions.find((i) => i.id === instAlias)
          : institutions.find(
              (i) =>
                normalizeText(i.canonicalName) === normInst ||
                normalizeText(i.shortName) === normInst ||
                (normInstCode && normalizeText(i.shortName) === normInstCode),
            );
        mapped.institutionId = matchedInst?.id ?? null;

        // 2. Resolve Programme
        const normProg = normalizeText(progName);
        const normProgCode = normalizeText(progCode);
        const progAlias =
          aliasMap.get(`PROGRAMME:${normProg}`) ??
          aliasMap.get(`PROGRAMME:${normProgCode}`);
        const matchedProg = progAlias
          ? programmes.find((p) => p.id === progAlias)
          : programmes.find(
              (p) =>
                normalizeText(p.name) === normProg ||
                normalizeText(p.code) === normProgCode ||
                normalizeText(p.shortName) === normProg,
            );
        mapped.programmeId = matchedProg?.id ?? null;

        // 3. Resolve Offering
        const matchedOffering =
          mapped.institutionId && mapped.programmeId
            ? offerings.find(
                (o) =>
                  o.institutionId === mapped.institutionId &&
                  o.programmeId === mapped.programmeId,
              )
            : undefined;
        mapped.offeringId = matchedOffering?.id ?? null;

        if (params.importType === 'HISTORICAL_CUTOFFS') {
          const quotaText = normalizeText(asStr(norm.quota));
          const catText = normalizeText(asStr(norm.category));

          const matchedQuota =
            quotas.find(
              (q) =>
                normalizeText(q.code) === quotaText ||
                normalizeText(q.name) === quotaText,
            ) ?? quotas[0];
          const matchedCat =
            categories.find(
              (c) =>
                normalizeText(c.code) === catText ||
                normalizeText(c.name) === catText,
            ) ?? categories[0];

          mapped.quotaId = matchedQuota?.id ?? null;
          mapped.reservationCategoryId = matchedCat?.id ?? null;

          const openRank = norm.openingRank as number | null;
          const closeRank = norm.closingRank as number | null;

          if (
            openRank !== null &&
            openRank !== undefined &&
            (!Number.isInteger(openRank) || openRank < 1)
          ) {
            errors.push({
              field: 'openingRank',
              code: 'INVALID_RANK',
              message: 'Opening rank must be a positive integer',
            });
          }
          if (
            closeRank !== null &&
            closeRank !== undefined &&
            (!Number.isInteger(closeRank) || closeRank < 1)
          ) {
            errors.push({
              field: 'closingRank',
              code: 'INVALID_RANK',
              message: 'Closing rank must be a positive integer',
            });
          }
          if (openRank && closeRank && openRank > closeRank) {
            errors.push({
              field: 'closingRank',
              code: 'RANK_INCONSISTENCY',
              message: 'Opening rank cannot exceed closing rank',
            });
          }
          if (openRank === null && closeRank === null) {
            errors.push({
              field: 'closingRank',
              code: 'MISSING_RANK',
              message: 'At least openingRank or closingRank must be present',
            });
          }

          businessKeyRaw = [
            'CUTOFF',
            params.academicSessionId ?? '',
            mapped.offeringId ?? `${normInst}|${normProg}`,
            mapped.quotaId ?? quotaText,
            mapped.reservationCategoryId ?? catText,
            normalizeText(asStr(norm.counsellingRound)),
          ].join(':');
        } else {
          // SEAT_MATRICES
          const matchedCycle =
            cycles.find(
              (c) => c.academicSessionId === params.academicSessionId,
            ) ?? cycles[0];
          mapped.admissionCycleId = matchedCycle?.id ?? null;

          const sanctioned = norm.totalSanctionedSeats as number | null;
          if (
            sanctioned === null ||
            sanctioned === undefined ||
            !Number.isInteger(sanctioned) ||
            sanctioned < 0
          ) {
            errors.push({
              field: 'totalSanctionedSeats',
              code: 'INVALID_SEATS',
              message: 'Total sanctioned seats must be a non-negative integer',
            });
          }

          businessKeyRaw = [
            'SEAT_MATRIX',
            params.academicSessionId ?? '',
            mapped.admissionCycleId ?? '',
            mapped.offeringId ?? `${normInst}|${normProg}`,
          ].join(':');
        }
      } else {
        // EXAMINATION_SCHEDULES
        const eventName = asStr(norm.eventName).trim();
        const eventType = asStr(norm.eventType).trim();
        if (!eventName) {
          errors.push({
            field: 'eventName',
            code: 'REQUIRED_FIELD',
            message: 'Event name is required',
          });
        }
        if (!eventType) {
          errors.push({
            field: 'eventType',
            code: 'REQUIRED_FIELD',
            message: 'Event type is required',
          });
        }
        if (!params.examinationId) {
          errors.push({
            field: 'examinationId',
            code: 'REQUIRED_FIELD',
            message: 'Examination reference is required for schedules',
          });
        }
        const start = norm.startDate ? new Date(asStr(norm.startDate)) : null;
        const end = norm.endDate ? new Date(asStr(norm.endDate)) : null;
        if (start && Number.isNaN(start.getTime())) {
          errors.push({
            field: 'startDate',
            code: 'INVALID_DATE',
            message: 'Invalid start date',
          });
        }
        if (end && Number.isNaN(end.getTime())) {
          errors.push({
            field: 'endDate',
            code: 'INVALID_DATE',
            message: 'Invalid end date',
          });
        }
        if (start && end && start > end) {
          errors.push({
            field: 'endDate',
            code: 'DATE_INCONSISTENCY',
            message: 'Start date cannot be after end date',
          });
        }

        businessKeyRaw = [
          'SCHEDULE',
          params.examinationId ?? '',
          params.academicSessionId ?? '',
          eventType.toUpperCase(),
          normalizeText(eventName),
        ].join(':');
      }

      const businessKeyHash = createHash('sha256')
        .update(businessKeyRaw)
        .digest('hex');

      const mappingStatus: 'MAPPED' | 'PARTIAL' | 'UNMAPPED' =
        params.importType === 'EXAMINATION_SCHEDULES'
          ? mapped.examinationId && mapped.academicSessionId
            ? 'MAPPED'
            : 'UNMAPPED'
          : mapped.offeringId
            ? 'MAPPED'
            : mapped.institutionId || mapped.programmeId
              ? 'PARTIAL'
              : 'UNMAPPED';

      let duplicateOfRecordId: string | null = null;
      if (seenKeys.has(businessKeyHash)) {
        duplicateOfRecordId = seenKeys.get(businessKeyHash) ?? null;
      } else {
        seenKeys.set(businessKeyHash, rec.id);
      }

      // Check conflict against existing published HistoricalCutoff if mapped
      let conflictExistingId: string | null = null;
      let conflictSummary: Record<string, unknown> | null = null;
      if (
        params.importType === 'HISTORICAL_CUTOFFS' &&
        mapped.offeringId &&
        mapped.academicSessionId &&
        mapped.quotaId &&
        mapped.reservationCategoryId
      ) {
        const existingCutoff = await this.prisma.historicalCutoff.findFirst({
          where: {
            offeringId: mapped.offeringId,
            academicSessionId: mapped.academicSessionId,
            quotaId: mapped.quotaId,
            reservationCategoryId: mapped.reservationCategoryId,
          },
          select: {
            id: true,
            openingRank: true,
            closingRank: true,
            sourceUrl: true,
            updatedAt: true,
          },
        });
        if (existingCutoff) {
          conflictExistingId = existingCutoff.id;
          conflictSummary = {
            existingOpeningRank: existingCutoff.openingRank,
            existingClosingRank: existingCutoff.closingRank,
            existingSourceUrl: existingCutoff.sourceUrl,
            existingUpdatedAt: existingCutoff.updatedAt,
          };
        }
      }

      let validationStatus: ValidatedRecordResult['validationStatus'] = 'VALID';
      if (errors.length > 0) {
        validationStatus = 'INVALID';
        invalid++;
      } else if (duplicateOfRecordId) {
        validationStatus = 'DUPLICATE';
        duplicate++;
      } else if (mappingStatus !== 'MAPPED') {
        validationStatus = 'UNMAPPED';
        unmapped++;
      } else if (conflictExistingId) {
        validationStatus = 'CONFLICTING';
        conflicting++;
      } else {
        valid++;
      }

      await this.prisma.aiImportRecord.update({
        where: { id: rec.id },
        data: {
          validationStatus,
          validationErrors: errors,
          mappingStatus,
          mappedReferences: mapped,
          businessKeyHash,
          duplicateOfRecordId,
          conflictExistingId,
          conflictSummary: conflictSummary as object | undefined,
        },
      });
    }

    return {
      total: records.length,
      valid,
      invalid,
      duplicate,
      unmapped,
      conflicting,
    };
  }
}
