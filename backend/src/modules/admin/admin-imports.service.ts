import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, createPaginatedResult, ErrorCode } from '../../common';
import {
  AuditOutcome,
  BatchStatus,
  type Prisma,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  executeAdminBulkDelete,
  executeAdminDelete,
} from './admin-delete.helper';
import {
  type AdminListImportsQueryDto,
  type CreateDataSourceDto,
  type CreateImportBatchDto,
  type UpdateDataSourceDto,
  type UpdateImportBatchDto,
} from './dto/admin-imports.dto';

@Injectable()
export class AdminImportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async getLookups() {
    const [dataSources, academicSessions, states] = await Promise.all([
      this.prisma.dataSource.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true, shortName: true },
      }),
      this.prisma.academicSession.findMany({
        orderBy: { startYear: 'desc' },
        select: { id: true, code: true, name: true, startYear: true },
      }),
      this.prisma.stateUnionTerritory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, code: true, name: true },
      }),
    ]);

    return { dataSources, academicSessions, states };
  }

  async listSources(query: AdminListImportsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.DataSourceWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { code: { contains: query.search, mode: 'insensitive' } },
            {
              organisationName: { contains: query.search, mode: 'insensitive' },
            },
          ],
        }
      : {};

    const [total, items] = await Promise.all([
      this.prisma.dataSource.count({ where }),
      this.prisma.dataSource.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          state: { select: { id: true, code: true, name: true } },
          _count: { select: { importBatches: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createSource(
    dto: CreateDataSourceDto,
    actorId: string,
    correlationId?: string,
  ) {
    const created = await this.prisma.dataSource.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        name: dto.name.trim(),
        shortName: dto.shortName?.trim() || null,
        organisationName: dto.organisationName.trim(),
        sourceCategory: dto.sourceCategory.trim().toUpperCase(),
        officialDomain: dto.officialDomain?.trim() || null,
        officialUrl: dto.officialUrl?.trim() || null,
        jurisdictionScope: dto.jurisdictionScope.trim().toUpperCase(),
        stateId: dto.stateId ?? null,
        isOfficial: dto.isOfficial ?? true,
        description: dto.description?.trim() || null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.data_source.created',
      targetEntity: 'DataSource',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: created.code, name: created.name },
    });

    return created;
  }

  async updateSource(
    id: string,
    dto: UpdateDataSourceDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.dataSource.findUnique({ where: { id } });
    if (!existing) {
      throw new AppException('Data source not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.dataSource.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.officialUrl !== undefined
          ? { officialUrl: dto.officialUrl.trim() || null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.data_source.updated',
      targetEntity: 'DataSource',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async listBatches(query: AdminListImportsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;
    const where: Prisma.ImportBatchWhereInput = {
      ...(query.dataSourceId ? { dataSourceId: query.dataSourceId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { batchCode: { contains: query.search, mode: 'insensitive' } },
              {
                dataSource: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      this.prisma.importBatch.count({ where }),
      this.prisma.importBatch.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          dataSource: {
            select: { id: true, code: true, name: true, shortName: true },
          },
          academicSession: { select: { id: true, code: true, name: true } },
        },
      }),
    ]);

    return createPaginatedResult(items, total, page, limit);
  }

  async createBatch(
    dto: CreateImportBatchDto,
    actorId: string,
    correlationId?: string,
  ) {
    const batchCode =
      dto.batchCode?.trim() || `BATCH-${Date.now().toString(36).toUpperCase()}`;
    const created = await this.prisma.importBatch.create({
      data: {
        dataSourceId: dto.dataSourceId,
        academicSessionId: dto.academicSessionId ?? null,
        batchCode,
        totalRows: dto.totalRows ?? 0,
        initiatedBy: actorId,
      },
      include: {
        dataSource: {
          select: { id: true, code: true, name: true, shortName: true },
        },
        academicSession: { select: { id: true, code: true, name: true } },
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.import_batch.created',
      targetEntity: 'ImportBatch',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: {
        batchCode: created.batchCode,
        dataSourceId: created.dataSourceId,
      },
    });

    return created;
  }

  async updateBatch(
    id: string,
    dto: UpdateImportBatchDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.importBatch.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Import batch not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const nextStatus = dto.status ?? existing.status;
    const now = new Date();
    const updated = await this.prisma.importBatch.update({
      where: { id },
      data: {
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.processedRows !== undefined
          ? { processedRows: dto.processedRows }
          : {}),
        ...(dto.succeededRows !== undefined
          ? { succeededRows: dto.succeededRows }
          : {}),
        ...(dto.failedRows !== undefined ? { failedRows: dto.failedRows } : {}),
        ...(nextStatus === BatchStatus.PROCESSING && !existing.startedAt
          ? { startedAt: now }
          : {}),
        ...((nextStatus === BatchStatus.COMPLETED ||
          nextStatus === BatchStatus.FAILED ||
          nextStatus === BatchStatus.PARTIAL_FAILURE) &&
        !existing.completedAt
          ? { completedAt: now }
          : {}),
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.import_batch.updated',
      targetEntity: 'ImportBatch',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { batchCode: updated.batchCode, status: updated.status },
    });

    return updated;
  }

  deleteSource(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.dataSource.delete({ where: { id } }),
      'Data source',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.data_source.deleted',
        targetEntity: 'DataSource',
        correlationId,
      },
    );
  }

  bulkDeleteSources(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.dataSource.deleteMany({ where: { id: { in: ids } } }),
      'Data sources',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.data_source.bulk_deleted',
        targetEntity: 'DataSource',
        correlationId,
      },
    );
  }

  deleteBatch(id: string, actorId: string, correlationId?: string) {
    return executeAdminDelete(
      () => this.prisma.importBatch.delete({ where: { id } }),
      'Import batch',
      id,
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.import_batch.deleted',
        targetEntity: 'ImportBatch',
        correlationId,
      },
    );
  }

  bulkDeleteBatches(ids: string[], actorId: string, correlationId?: string) {
    return executeAdminBulkDelete(
      ids,
      () => this.prisma.importBatch.deleteMany({ where: { id: { in: ids } } }),
      'Import batches',
      {
        auditLogsService: this.auditLogsService,
        actorId,
        action: 'admin.import_batch.bulk_deleted',
        targetEntity: 'ImportBatch',
        correlationId,
      },
    );
  }
}
