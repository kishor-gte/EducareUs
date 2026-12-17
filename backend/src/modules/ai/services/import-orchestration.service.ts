import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { InjectQueue } from '@nestjs/bullmq';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  AppException,
  createPaginatedResult,
  ErrorCode,
} from '../../../common';
import {
  AuditOutcome,
  BatchStatus,
  type Prisma,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../../audit-logs/audit-logs.service';
import { type SupportedImportType } from '../schemas/extraction.schemas';
import { AI_IMPORT_QUEUE_NAME } from './ai-configuration.service';
import { DataValidationService } from './data-validation.service';
import { DocumentExtractionService } from './document-extraction.service';
import { DocumentFetcherService } from './document-fetcher.service';
import { UrlSecurityService } from './url-security.service';

export const IMPORT_TYPE_CATALOG = [
  { code: 'HISTORICAL_CUTOFFS', label: 'Historical Cutoffs', supported: true },
  { code: 'SEAT_MATRICES', label: 'Seat Matrices', supported: true },
  {
    code: 'EXAMINATION_SCHEDULES',
    label: 'Examination Schedules',
    supported: true,
  },
  {
    code: 'EXAMINATION_INFORMATION',
    label: 'Examination Information',
    supported: false,
  },
  {
    code: 'ADMISSION_NOTIFICATIONS',
    label: 'Admission Notifications',
    supported: false,
  },
  { code: 'ADMISSION_CYCLES', label: 'Admission Cycles', supported: false },
  { code: 'INSTITUTIONS', label: 'Institutions & Colleges', supported: false },
  { code: 'UNIVERSITIES', label: 'Universities', supported: false },
  { code: 'EDUCATION_BOARDS', label: 'Education Boards', supported: false },
  {
    code: 'ACADEMIC_PROGRAMMES',
    label: 'Academic Programmes',
    supported: false,
  },
  { code: 'FEE_STRUCTURES', label: 'Fee Structures', supported: false },
  {
    code: 'ELIGIBILITY_CRITERIA',
    label: 'Eligibility Criteria',
    supported: false,
  },
] as const;

@Injectable()
export class ImportOrchestrationService {
  private readonly logger = new Logger(ImportOrchestrationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    private readonly documentFetcher: DocumentFetcherService,
    private readonly extractionService: DocumentExtractionService,
    private readonly validationService: DataValidationService,
    private readonly urlSecurity: UrlSecurityService,
    @InjectQueue(AI_IMPORT_QUEUE_NAME)
    private readonly aiImportQueue: Queue,
  ) {}

  async getSummaryMetrics() {
    const [totalBatches, publishedRecords, pendingReview, failedRecords] =
      await Promise.all([
        this.prisma.importBatch.count(),
        this.prisma.aiImportRecord.count({
          where: { reviewStatus: 'PUBLISHED' },
        }),
        this.prisma.aiImportRecord.count({
          where: { reviewStatus: 'PENDING' },
        }),
        this.prisma.aiImportRecord.count({
          where: { validationStatus: 'INVALID' },
        }),
      ]);

    return {
      totalBatches,
      recordsImported: publishedRecords,
      pendingReview,
      failedRecords,
    };
  }

  async getAiLookups() {
    const [
      countries,
      states,
      examinations,
      academicSessions,
      quotas,
      categories,
      dataSources,
      institutions,
      programmes,
    ] = await Promise.all([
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
      this.prisma.examination.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          shortName: true,
          stateId: true,
        },
      }),
      this.prisma.academicSession.findMany({
        orderBy: { startYear: 'desc' },
        select: { id: true, code: true, name: true, startYear: true },
      }),
      this.prisma.admissionQuota.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.reservationCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
      this.prisma.dataSource.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          officialDomain: true,
          officialUrl: true,
        },
      }),
      this.prisma.educationalInstitution.findMany({
        where: { isActive: true },
        take: 200,
        orderBy: { canonicalName: 'asc' },
        select: { id: true, canonicalName: true, shortName: true },
      }),
      this.prisma.programme.findMany({
        where: { isActive: true },
        take: 200,
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, shortName: true },
      }),
    ]);

    return {
      importTypes: IMPORT_TYPE_CATALOG,
      countries,
      states,
      examinations,
      academicSessions,
      quotas,
      categories,
      dataSources,
      institutions,
      programmes,
    };
  }

  async createAiBatch(params: {
    importType: SupportedImportType;
    dataSourceId?: string;
    examinationId?: string;
    academicSessionId: string;
    stateId?: string;
    counsellingRound?: string;
    sourceMethod: 'AI_DISCOVERY' | 'MANUAL_URL' | 'FILE_UPLOAD';
    batchCode?: string;
    sources: Array<{
      title: string;
      authorityName?: string | null;
      sourceUrl?: string | null;
      documentType: string;
      academicYear?: string | null;
      counsellingRound?: string | null;
      publicationDate?: string | null;
      verificationStatus?: string;
      dataSourceId?: string | null;
      storagePath?: string | null;
      checksumSha256?: string | null;
      mimeType?: string | null;
      fileSizeBytes?: number | null;
    }>;
    actorId: string;
    correlationId?: string;
  }) {
    const supported = IMPORT_TYPE_CATALOG.find(
      (t) => t.code === params.importType,
    );
    if (!supported?.supported) {
      throw new AppException(
        `Import type ${params.importType} is not yet supported for extraction and publishing`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    if (!params.sources || params.sources.length === 0) {
      throw new AppException(
        'At least one official source or uploaded document is required',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    let resolvedDataSourceId =
      params.dataSourceId ??
      params.sources.find((s) => s.dataSourceId)?.dataSourceId;
    if (!resolvedDataSourceId) {
      const defaultSource = await this.prisma.dataSource.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      });
      if (!defaultSource) {
        throw new AppException(
          'No active DataSource is registered. Please register an Official Data Source first.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.BAD_REQUEST,
          },
        );
      }
      resolvedDataSourceId = defaultSource.id;
    }

    const batchCode =
      params.batchCode?.trim() ||
      `AI-${params.importType.slice(0, 6)}-${Date.now().toString(36).toUpperCase()}`;

    const existingBatch = await this.prisma.importBatch.findUnique({
      where: { batchCode },
      select: { id: true },
    });
    if (existingBatch) {
      throw new AppException(
        `Batch code "${batchCode}" already exists. Please use a unique batch code.`,
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    const sessionExists = await this.prisma.academicSession.findUnique({
      where: { id: params.academicSessionId },
      select: { id: true },
    });
    if (!sessionExists) {
      throw new AppException('Selected academic session was not found.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const batch = await this.prisma.$transaction(async (tx) => {
      const created = await tx.importBatch.create({
        data: {
          dataSourceId: resolvedDataSourceId,
          academicSessionId: params.academicSessionId,
          batchCode,
          status: BatchStatus.QUEUED,
          initiatedBy: params.actorId,
          importType: params.importType,
          examinationId: params.examinationId ?? null,
          stateId: params.stateId ?? null,
          sourceMethod: params.sourceMethod,
          currentStage: 'BATCH_CREATED',
          progressPercent: 5,
          metadata: {
            counsellingRound: params.counsellingRound ?? null,
          },
        },
      });

      for (const src of params.sources) {
        const domain = src.sourceUrl
          ? this.urlSecurity.extractDomain(src.sourceUrl)
          : null;
        await tx.aiSourceDocument.create({
          data: {
            importBatchId: created.id,
            dataSourceId: src.dataSourceId ?? resolvedDataSourceId,
            title: src.title.slice(0, 512),
            authorityName: src.authorityName?.slice(0, 255) ?? null,
            sourceUrl: src.sourceUrl?.slice(0, 1024) ?? null,
            domain: domain?.slice(0, 255) ?? null,
            documentType: (src.documentType || 'HTML').slice(0, 64),
            academicYear: src.academicYear?.slice(0, 32) ?? null,
            counsellingRound:
              (src.counsellingRound ?? params.counsellingRound)?.slice(0, 64) ??
              null,
            publicationDate: src.publicationDate?.slice(0, 64) ?? null,
            verificationStatus: (
              src.verificationStatus ?? 'PENDING_VERIFICATION'
            ).slice(0, 32),
            retrievalStatus: src.storagePath ? 'DOWNLOADED' : 'DISCOVERED',
            storagePath: src.storagePath ?? null,
            checksumSha256: src.checksumSha256 ?? null,
            mimeType: src.mimeType ?? null,
            fileSizeBytes:
              src.fileSizeBytes !== undefined && src.fileSizeBytes !== null
                ? BigInt(src.fileSizeBytes)
                : null,
            selected: true,
          },
        });
      }

      const job = await tx.aiImportJob.create({
        data: {
          importBatchId: created.id,
          status: 'QUEUED',
          currentStage: 'BATCH_CREATED',
          totalDocuments: params.sources.length,
        },
      });

      return { created, job };
    });

    try {
      await this.aiImportQueue.add(
        'process-ai-import',
        {
          importBatchId: batch.created.id,
          aiImportJobId: batch.job.id,
          actorId: params.actorId,
        },
        {
          jobId: `ai-batch-${batch.created.id}-${batch.job.id}`,
        },
      );
    } catch (err) {
      this.logger.warn(
        `BullMQ enqueue failed for batch ${batch.created.id} (${err instanceof Error ? err.message : String(err)}); running inline.`,
      );
      void this.processBatchExecution({
        importBatchId: batch.created.id,
        aiImportJobId: batch.job.id,
        actorId: params.actorId,
      });
    }

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      action: 'admin.ai_import.created',
      targetEntity: 'ImportBatch',
      targetRecordId: batch.created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId: params.correlationId,
      metadata: {
        batchCode: batch.created.batchCode,
        importType: params.importType,
        sourceCount: params.sources.length,
      },
    });

    return {
      batch: batch.created,
      jobId: batch.job.id,
    };
  }

  async processBatchExecution(params: {
    importBatchId: string;
    aiImportJobId: string;
    actorId?: string;
  }) {
    const lockToken = randomUUID();
    const workerId = `worker-${process.pid}`;

    // Atomic concurrency lock so the same batch never runs in two workers simultaneously
    const acquired = await this.prisma.aiImportJob.updateMany({
      where: {
        id: params.aiImportJobId,
        status: { in: ['QUEUED', 'RETRYING'] },
        lockToken: null,
      },
      data: {
        status: 'PROCESSING',
        lockToken,
        workerId,
        startedAt: new Date(),
        attemptCount: { increment: 1 },
      },
    });

    if (acquired.count === 0) {
      this.logger.warn(
        `Skipping batch ${params.importBatchId} — already locked or processed`,
      );
      return;
    }

    try {
      const batch = await this.prisma.importBatch.findUnique({
        where: { id: params.importBatchId },
        include: {
          academicSession: true,
          aiSourceDocuments: { where: { selected: true } },
        },
      });

      if (!batch || batch.cancelledAt) {
        await this.prisma.aiImportJob.update({
          where: { id: params.aiImportJobId },
          data: {
            status: 'CANCELLED',
            lockToken: null,
            completedAt: new Date(),
          },
        });
        return;
      }

      const importType = (batch.importType ??
        'HISTORICAL_CUTOFFS') as SupportedImportType;
      const academicYear = batch.academicSession
        ? String(batch.academicSession.startYear)
        : '2026';
      const exam = batch.examinationId
        ? await this.prisma.examination.findUnique({
            where: { id: batch.examinationId },
            select: { name: true },
          })
        : null;
      const meta = (batch.metadata ?? {}) as Record<string, unknown>;
      const counsellingRound =
        typeof meta.counsellingRound === 'string'
          ? meta.counsellingRound
          : undefined;

      await this.updateStage(
        batch.id,
        params.aiImportJobId,
        BatchStatus.PROCESSING,
        'DOWNLOADING_DOCUMENTS',
        20,
      );

      let rowIndexCounter = 1;
      let processedDocs = 0;

      for (const doc of batch.aiSourceDocuments) {
        let buffer: Buffer;
        let mimeType = doc.mimeType ?? 'application/pdf';
        let fileName = doc.title;

        try {
          if (doc.storagePath) {
            buffer = await readFile(doc.storagePath);
          } else if (doc.sourceUrl) {
            const fetched = await this.documentFetcher.fetchFromUrl(
              doc.sourceUrl,
              batch.id,
            );
            buffer = fetched.buffer;
            mimeType = fetched.mimeType;
            fileName = fetched.fileName;

            await this.prisma.aiSourceDocument.update({
              where: { id: doc.id },
              data: {
                retrievalStatus: 'DOWNLOADED',
                checksumSha256: fetched.checksumSha256,
                storagePath: fetched.storagePath,
                mimeType: fetched.mimeType,
                fileSizeBytes: BigInt(fetched.fileSizeBytes),
              },
            });
          } else {
            continue;
          }

          await this.updateStage(
            batch.id,
            params.aiImportJobId,
            BatchStatus.PROCESSING,
            'EXTRACTING_RECORDS',
            45,
          );

          const extractedRows =
            await this.extractionService.extractFromDocument({
              importBatchId: batch.id,
              importType,
              buffer,
              mimeType,
              fileName,
              sourceUrl: doc.sourceUrl,
              examinationName: exam?.name,
              academicYear,
              counsellingRound,
              actorId: params.actorId,
            });

          for (const row of extractedRows) {
            await this.prisma.aiImportRecord.create({
              data: {
                importBatchId: batch.id,
                sourceDocumentId: doc.id,
                importType,
                rowIndex: rowIndexCounter++,
                sourcePage: row.sourcePage,
                sourceTableRef: row.sourceTableRef,
                extractionMethod: row.extractionMethod,
                modelIdentifier: row.modelIdentifier,
                rawPayload: row.rawPayload as Prisma.InputJsonValue,
                normalizedPayload:
                  row.normalizedPayload as Prisma.InputJsonValue,
              },
            });
          }

          processedDocs++;
          await this.prisma.aiImportJob.update({
            where: { id: params.aiImportJobId },
            data: { processedDocuments: processedDocs },
          });
        } catch (docErr) {
          await this.prisma.aiImportError.create({
            data: {
              importBatchId: batch.id,
              sourceDocumentId: doc.id,
              stage: 'EXTRACTION',
              errorCode: 'DOCUMENT_PROCESSING_FAILED',
              message:
                docErr instanceof Error
                  ? docErr.message
                  : 'Document processing failed',
            },
          });
          await this.prisma.aiSourceDocument.update({
            where: { id: doc.id },
            data: { retrievalStatus: 'FAILED' },
          });
        }
      }

      await this.updateStage(
        batch.id,
        params.aiImportJobId,
        BatchStatus.PROCESSING,
        'VALIDATING_RECORDS',
        75,
      );

      const validationSummary =
        await this.validationService.validateAndMapBatchRecords({
          importBatchId: batch.id,
          importType,
          academicSessionId: batch.academicSessionId,
          examinationId: batch.examinationId,
        });

      const errorCount = await this.prisma.aiImportError.count({
        where: { importBatchId: batch.id },
      });

      const noRecordsAndFailed =
        validationSummary.total === 0 && errorCount > 0;
      const noRecordsFound =
        validationSummary.total === 0 && errorCount === 0;

      await this.prisma.importBatch.update({
        where: { id: batch.id },
        data: {
          status: noRecordsAndFailed
            ? BatchStatus.FAILED
            : noRecordsFound
              ? BatchStatus.COMPLETED
              : BatchStatus.PROCESSING,
          currentStage: noRecordsAndFailed
            ? 'EXTRACTION_FAILED'
            : noRecordsFound
              ? 'NO_RECORDS_EXTRACTED'
              : 'READY_FOR_REVIEW',
          progressPercent: noRecordsAndFailed || noRecordsFound ? 100 : 90,
          totalRows: validationSummary.total,
          processedRows: validationSummary.total,
          failedRows: validationSummary.invalid,
        },
      });

      await this.prisma.aiImportJob.update({
        where: { id: params.aiImportJobId },
        data: {
          status: noRecordsAndFailed ? 'FAILED' : 'COMPLETED',
          currentStage: noRecordsAndFailed
            ? 'EXTRACTION_FAILED'
            : noRecordsFound
              ? 'NO_RECORDS_EXTRACTED'
              : 'READY_FOR_REVIEW',
          errorMessage: noRecordsAndFailed
            ? 'All selected documents failed extraction (check Document Errors below).'
            : null,
          lockToken: null,
          completedAt: new Date(),
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Batch execution failed';
      await this.prisma.importBatch.update({
        where: { id: params.importBatchId },
        data: {
          status: BatchStatus.FAILED,
          currentStage: 'FAILED',
        },
      });
      await this.prisma.aiImportJob.update({
        where: { id: params.aiImportJobId },
        data: {
          status: 'FAILED',
          currentStage: 'FAILED',
          errorMessage: msg,
          lockToken: null,
          completedAt: new Date(),
        },
      });
      throw err;
    }
  }

  private async updateStage(
    batchId: string,
    jobId: string,
    status: BatchStatus,
    stage: string,
    progressPercent: number,
  ) {
    await Promise.all([
      this.prisma.importBatch.update({
        where: { id: batchId },
        data: { status, currentStage: stage, progressPercent },
      }),
      this.prisma.aiImportJob.update({
        where: { id: jobId },
        data: { currentStage: stage },
      }),
    ]);
  }

  async getBatchDetail(id: string) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id },
      include: {
        dataSource: { select: { id: true, code: true, name: true } },
        academicSession: { select: { id: true, code: true, name: true } },
        aiSourceDocuments: true,
        aiImportJobs: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
    });
    if (!batch) {
      throw new AppException('Import batch not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const [validationGroups, reviewGroups] = await Promise.all([
      this.prisma.aiImportRecord.groupBy({
        by: ['validationStatus'],
        where: { importBatchId: id },
        _count: { _all: true },
      }),
      this.prisma.aiImportRecord.groupBy({
        by: ['reviewStatus'],
        where: { importBatchId: id },
        _count: { _all: true },
      }),
    ]);

    const valCount = (status: string) =>
      validationGroups.find((g) => g.validationStatus === status)?._count._all ??
      0;
    const revCount = (status: string) =>
      reviewGroups.find((g) => g.reviewStatus === status)?._count._all ?? 0;

    const total = validationGroups.reduce((acc, g) => acc + g._count._all, 0);
    const valid = valCount('VALID');
    const invalid = valCount('INVALID');
    const duplicate = valCount('DUPLICATE');
    const unmapped = valCount('UNMAPPED');
    const conflicting = valCount('CONFLICTING');
    const approved = revCount('APPROVED');
    const rejected = revCount('REJECTED');
    const published = revCount('PUBLISHED');

    return {
      ...batch,
      aiSourceDocuments: batch.aiSourceDocuments.map((d) => ({
        ...d,
        fileSizeBytes: d.fileSizeBytes ? Number(d.fileSizeBytes) : null,
      })),
      metrics: {
        total,
        valid,
        invalid,
        duplicate,
        unmapped,
        conflicting,
        approved,
        rejected,
        published,
      },
    };
  }

  async getBatchRecords(
    id: string,
    query: {
      page?: number;
      limit?: number;
      search?: string;
      validationStatus?: string;
      reviewStatus?: string;
    },
  ) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AiImportRecordWhereInput = {
      importBatchId: id,
      ...(query.validationStatus
        ? { validationStatus: query.validationStatus }
        : {}),
      ...(query.reviewStatus ? { reviewStatus: query.reviewStatus } : {}),
      ...(query.search
        ? {
            OR: [
              {
                normalizedPayload: {
                  path: ['institutionName'],
                  string_contains: query.search,
                },
              },
              {
                normalizedPayload: {
                  path: ['programmeName'],
                  string_contains: query.search,
                },
              },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.aiImportRecord.count({ where }),
      this.prisma.aiImportRecord.findMany({
        where,
        skip,
        take: limit,
        orderBy: { rowIndex: 'asc' },
        include: {
          sourceDocument: {
            select: { id: true, title: true, sourceUrl: true },
          },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async getBatchErrors(id: string) {
    return this.prisma.aiImportError.findMany({
      where: { importBatchId: id },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }

  async updateRecord(params: {
    batchId: string;
    recordId: string;
    normalizedPayload: Record<string, unknown>;
    actorId: string;
    correlationId?: string;
  }) {
    const existing = await this.prisma.aiImportRecord.findFirst({
      where: { id: params.recordId, importBatchId: params.batchId },
    });
    if (!existing) {
      throw new AppException('Staging record not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    await this.prisma.aiImportRecord.update({
      where: { id: existing.id },
      data: {
        normalizedPayload: params.normalizedPayload as Prisma.InputJsonValue,
        reviewStatus: 'PENDING',
      },
    });

    const batch = await this.prisma.importBatch.findUnique({
      where: { id: params.batchId },
      select: {
        importType: true,
        academicSessionId: true,
        examinationId: true,
      },
    });

    if (batch) {
      await this.validationService.validateAndMapBatchRecords({
        importBatchId: params.batchId,
        importType: (batch.importType ??
          'HISTORICAL_CUTOFFS') as SupportedImportType,
        academicSessionId: batch.academicSessionId,
        examinationId: batch.examinationId,
      });
    }

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      action: 'admin.ai_import_record.edited',
      targetEntity: 'AiImportRecord',
      targetRecordId: existing.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId: params.correlationId,
    });

    return this.prisma.aiImportRecord.findUnique({
      where: { id: existing.id },
    });
  }

  async resolveMappings(params: {
    batchId: string;
    entityType: 'INSTITUTION' | 'PROGRAMME';
    aliasText: string;
    targetId: string;
    saveAlias?: boolean;
    actorId: string;
    correlationId?: string;
  }) {
    const normalizedAlias = params.aliasText
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

    if (params.saveAlias !== false && normalizedAlias) {
      await this.prisma.referenceAlias.upsert({
        where: {
          entityType_normalizedAlias: {
            entityType: params.entityType,
            normalizedAlias,
          },
        },
        create: {
          entityType: params.entityType,
          aliasText: params.aliasText,
          normalizedAlias,
          targetId: params.targetId,
          verifiedBy: params.actorId,
        },
        update: {
          targetId: params.targetId,
          verifiedBy: params.actorId,
          isActive: true,
        },
      });
    }

    const batch = await this.prisma.importBatch.findUnique({
      where: { id: params.batchId },
      select: {
        importType: true,
        academicSessionId: true,
        examinationId: true,
      },
    });
    if (!batch) {
      throw new AppException('Import batch not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const summary = await this.validationService.validateAndMapBatchRecords({
      importBatchId: params.batchId,
      importType: (batch.importType ??
        'HISTORICAL_CUTOFFS') as SupportedImportType,
      academicSessionId: batch.academicSessionId,
      examinationId: batch.examinationId,
    });

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      action: 'admin.ai_import.mapping_resolved',
      targetEntity: 'ImportBatch',
      targetRecordId: params.batchId,
      outcome: AuditOutcome.SUCCESS,
      correlationId: params.correlationId,
      metadata: {
        entityType: params.entityType,
        aliasText: params.aliasText,
        targetId: params.targetId,
      },
    });

    return summary;
  }

  async approveRecords(params: {
    batchId: string;
    recordIds?: string[];
    approveAllValid?: boolean;
    actorId: string;
    correlationId?: string;
  }) {
    const where: Prisma.AiImportRecordWhereInput = {
      importBatchId: params.batchId,
      publishedAt: null,
      validationStatus: { in: ['VALID', 'CONFLICTING'] },
      mappingStatus: 'MAPPED',
      ...(params.approveAllValid ? {} : { id: { in: params.recordIds ?? [] } }),
    };

    const result = await this.prisma.aiImportRecord.updateMany({
      where,
      data: {
        reviewStatus: 'APPROVED',
        reviewedBy: params.actorId,
        reviewedAt: new Date(),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      action: 'admin.ai_import.records_approved',
      targetEntity: 'ImportBatch',
      targetRecordId: params.batchId,
      outcome: AuditOutcome.SUCCESS,
      correlationId: params.correlationId,
      metadata: { approvedCount: result.count },
    });

    return { approvedCount: result.count };
  }

  async rejectRecords(params: {
    batchId: string;
    recordIds: string[];
    reason?: string;
    actorId: string;
    correlationId?: string;
  }) {
    const result = await this.prisma.aiImportRecord.updateMany({
      where: {
        importBatchId: params.batchId,
        id: { in: params.recordIds },
        publishedAt: null,
      },
      data: {
        reviewStatus: 'REJECTED',
        reviewedBy: params.actorId,
        reviewedAt: new Date(),
        reviewNotes: params.reason ?? null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      action: 'admin.ai_import.records_rejected',
      targetEntity: 'ImportBatch',
      targetRecordId: params.batchId,
      outcome: AuditOutcome.SUCCESS,
      correlationId: params.correlationId,
      metadata: { rejectedCount: result.count },
    });

    return { rejectedCount: result.count };
  }

  async cancelBatch(batchId: string, actorId: string, correlationId?: string) {
    const updated = await this.prisma.importBatch.update({
      where: { id: batchId },
      data: {
        status: BatchStatus.FAILED,
        currentStage: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.ai_import.cancelled',
      targetEntity: 'ImportBatch',
      targetRecordId: batchId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return updated;
  }

  async retryBatch(batchId: string, actorId: string, correlationId?: string) {
    const batch = await this.prisma.importBatch.findUnique({
      where: { id: batchId },
      include: { aiSourceDocuments: { where: { selected: true } } },
    });
    if (!batch) {
      throw new AppException('Import batch not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const job = await this.prisma.aiImportJob.create({
      data: {
        importBatchId: batchId,
        status: 'QUEUED',
        currentStage: 'BATCH_CREATED',
        totalDocuments: batch.aiSourceDocuments.length,
      },
    });

    await this.prisma.importBatch.update({
      where: { id: batchId },
      data: {
        status: BatchStatus.QUEUED,
        currentStage: 'QUEUED',
        progressPercent: 5,
      },
    });

    await this.aiImportQueue.add(
      'process-ai-import',
      {
        importBatchId: batchId,
        aiImportJobId: job.id,
        actorId,
      },
      { jobId: `ai-batch-${batchId}-${job.id}` },
    );

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.ai_import.retried',
      targetEntity: 'ImportBatch',
      targetRecordId: batchId,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return { batchId, jobId: job.id };
  }
}
