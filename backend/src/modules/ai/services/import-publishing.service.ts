import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../../common';
import { AuditOutcome, BatchStatus } from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';

@Injectable()
export class ImportPublishingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async publishApprovedRecords(params: {
    importBatchId: string;
    recordIds?: string[];
    actorId: string;
    correlationId?: string;
  }) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id: params.importBatchId },
      include: {
        aiSourceDocuments: { where: { selected: true }, take: 1 },
      },
    });

    if (!batch) {
      throw new AppException('Import batch not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const approvedRecords = await this.prisma.aiImportRecord.findMany({
      where: {
        importBatchId: params.importBatchId,
        reviewStatus: 'APPROVED',
        publishedAt: null,
        mappingStatus: 'MAPPED',
        ...(params.recordIds?.length ? { id: { in: params.recordIds } } : {}),
      },
      include: {
        sourceDocument: { select: { sourceUrl: true } },
      },
      orderBy: { rowIndex: 'asc' },
    });

    if (approvedRecords.length === 0) {
      throw new AppException(
        'No approved, mapped, unpublished records available to publish',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    let publishedCount = 0;
    const now = new Date();
    const fallbackSourceUrl = batch.aiSourceDocuments[0]?.sourceUrl ?? null;

    await this.prisma.$transaction(async (tx) => {
      for (const rec of approvedRecords) {
        const norm = rec.normalizedPayload as Record<string, unknown>;
        const mapped = (rec.mappedReferences ?? {}) as Record<
          string,
          string | null
        >;
        const sourceUrl = rec.sourceDocument?.sourceUrl ?? fallbackSourceUrl;

        if (rec.importType === 'HISTORICAL_CUTOFFS') {
          if (
            !mapped.offeringId ||
            !mapped.academicSessionId ||
            !mapped.quotaId ||
            !mapped.reservationCategoryId
          ) {
            continue;
          }

          const created = await tx.historicalCutoff.create({
            data: {
              offeringId: mapped.offeringId,
              academicSessionId: mapped.academicSessionId,
              examinationId:
                mapped.examinationId ?? batch.examinationId ?? null,
              quotaId: mapped.quotaId,
              reservationCategoryId: mapped.reservationCategoryId,
              cutoffType:
                typeof norm.rankType === 'string'
                  ? norm.rankType
                  : 'ALL_INDIA_RANK',
              openingRank:
                typeof norm.openingRank === 'number' ? norm.openingRank : null,
              closingRank:
                typeof norm.closingRank === 'number' ? norm.closingRank : null,
              sourceUrl,
            },
          });

          await tx.aiImportRecord.update({
            where: { id: rec.id },
            data: {
              reviewStatus: 'PUBLISHED',
              publishedEntityType: 'HistoricalCutoff',
              publishedEntityId: created.id,
              publishedAt: now,
            },
          });
          publishedCount++;
        } else if (rec.importType === 'SEAT_MATRICES') {
          if (
            !mapped.admissionCycleId ||
            !mapped.offeringId ||
            !mapped.academicSessionId
          ) {
            continue;
          }

          const totalApprovedSeats = Number(norm.totalSanctionedSeats ?? 0);
          const upserted = await tx.seatMatrix.upsert({
            where: {
              admissionCycleId_offeringId_academicSessionId: {
                admissionCycleId: mapped.admissionCycleId,
                offeringId: mapped.offeringId,
                academicSessionId: mapped.academicSessionId,
              },
            },
            create: {
              admissionCycleId: mapped.admissionCycleId,
              offeringId: mapped.offeringId,
              academicSessionId: mapped.academicSessionId,
              totalApprovedSeats,
              intakeNotes: sourceUrl ? `Source: ${sourceUrl}` : null,
            },
            update: {
              totalApprovedSeats,
              intakeNotes: sourceUrl ? `Source: ${sourceUrl}` : null,
            },
          });

          await tx.aiImportRecord.update({
            where: { id: rec.id },
            data: {
              reviewStatus: 'PUBLISHED',
              publishedEntityType: 'SeatMatrix',
              publishedEntityId: upserted.id,
              publishedAt: now,
            },
          });
          publishedCount++;
        } else if (rec.importType === 'EXAMINATION_SCHEDULES') {
          const examId = mapped.examinationId ?? batch.examinationId;
          const sessionId = mapped.academicSessionId ?? batch.academicSessionId;
          if (!examId || !sessionId) continue;

          let examSession = await tx.examinationSession.findFirst({
            where: { examinationId: examId, academicSessionId: sessionId },
          });
          if (!examSession) {
            const exam = await tx.examination.findUnique({
              where: { id: examId },
              select: { code: true, shortName: true },
            });
            const acad = await tx.academicSession.findUnique({
              where: { id: sessionId },
              select: { code: true, name: true },
            });
            examSession = await tx.examinationSession.create({
              data: {
                examinationId: examId,
                academicSessionId: sessionId,
                sessionCode: `${exam?.code ?? 'EXAM'}-${acad?.code ?? 'SESSION'}`,
                sessionLabel:
                  `${exam?.shortName ?? exam?.code ?? 'Exam'} ${acad?.name ?? ''}`.trim(),
              },
            });
          }

          const created = await tx.examinationSchedule.create({
            data: {
              examSessionId: examSession.id,
              eventType: (typeof norm.eventType === 'string'
                ? norm.eventType
                : 'EXAM_DATE'
              ).toUpperCase(),
              eventName:
                typeof norm.eventName === 'string'
                  ? norm.eventName
                  : 'Examination Event',
              startDate:
                typeof norm.startDate === 'string'
                  ? new Date(norm.startDate)
                  : null,
              endDate:
                typeof norm.endDate === 'string'
                  ? new Date(norm.endDate)
                  : null,
              isTentative: Boolean(norm.isTentative ?? false),
              notes: typeof norm.notes === 'string' ? norm.notes : null,
            },
          });

          await tx.aiImportRecord.update({
            where: { id: rec.id },
            data: {
              reviewStatus: 'PUBLISHED',
              publishedEntityType: 'ExaminationSchedule',
              publishedEntityId: created.id,
              publishedAt: now,
            },
          });
          publishedCount++;
        }
      }

      if (publishedCount === 0) {
        throw new AppException(
          '0 approved records could be published because required mapped references (offering, academic session, quota, or category) are missing. Please use Resolve Mappings first.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.BAD_REQUEST,
          },
        );
      }

      const remainingPending = await tx.aiImportRecord.count({
        where: {
          importBatchId: params.importBatchId,
          reviewStatus: { in: ['PENDING', 'APPROVED'] },
          publishedAt: null,
        },
      });

      await tx.importBatch.update({
        where: { id: params.importBatchId },
        data: {
          status:
            remainingPending === 0
              ? BatchStatus.COMPLETED
              : BatchStatus.PROCESSING,
          currentStage:
            remainingPending === 0 ? 'PUBLISHED' : 'PARTIALLY_PUBLISHED',
          progressPercent: 100,
          publishedAt: now,
          publishedBy: params.actorId,
          completedAt: remainingPending === 0 ? now : batch.completedAt,
          succeededRows: { increment: publishedCount },
        },
      });
    });

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      action: 'admin.ai_import.published',
      targetEntity: 'ImportBatch',
      targetRecordId: params.importBatchId,
      outcome: AuditOutcome.SUCCESS,
      correlationId: params.correlationId,
      metadata: {
        batchCode: batch.batchCode,
        publishedCount,
      },
    });

    return {
      importBatchId: params.importBatchId,
      publishedCount,
    };
  }
}
