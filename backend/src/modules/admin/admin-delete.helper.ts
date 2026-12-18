import { HttpStatus } from '@nestjs/common';
import { AppException, ErrorCode } from '../../common';
import { AuditOutcome } from '../../generated/prisma/client';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';

interface DeleteAuditParams {
  auditLogsService: AuditLogsService;
  actorId: string;
  action: string;
  targetEntity: string;
  correlationId?: string;
}

function rethrowPrismaDeleteError(err: unknown, entityLabel: string): never {
  const code = (err as { code?: string })?.code;
  if (code === 'P2025') {
    throw new AppException(`${entityLabel} not found`, {
      statusCode: HttpStatus.NOT_FOUND,
      code: ErrorCode.NOT_FOUND,
    });
  }
  if (code === 'P2003') {
    throw new AppException(
      `Cannot delete ${entityLabel} because other records depend on it. Remove dependent records first.`,
      {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      },
    );
  }
  throw err;
}

export async function executeAdminDelete(
  runDelete: () => Promise<unknown>,
  entityLabel: string,
  targetRecordId: string,
  audit: DeleteAuditParams,
): Promise<{ deleted: boolean; id: string }> {
  try {
    await runDelete();
  } catch (err) {
    rethrowPrismaDeleteError(err, entityLabel);
  }

  await audit.auditLogsService.recordAudit({
    actorId: audit.actorId,
    action: audit.action,
    targetEntity: audit.targetEntity,
    targetRecordId,
    outcome: AuditOutcome.SUCCESS,
    correlationId: audit.correlationId,
  });

  return { deleted: true, id: targetRecordId };
}

export async function executeAdminBulkDelete(
  ids: string[],
  runDeleteMany: () => Promise<{ count: number }>,
  entityLabel: string,
  audit: DeleteAuditParams,
): Promise<{ deletedCount: number }> {
  let result: { count: number };
  try {
    result = await runDeleteMany();
  } catch (err) {
    rethrowPrismaDeleteError(err, entityLabel);
  }

  await audit.auditLogsService.recordAudit({
    actorId: audit.actorId,
    action: audit.action,
    targetEntity: audit.targetEntity,
    targetRecordId: ids[0],
    metadata: { count: result.count, ids },
    outcome: AuditOutcome.SUCCESS,
    correlationId: audit.correlationId,
  });

  return { deletedCount: result.count };
}
