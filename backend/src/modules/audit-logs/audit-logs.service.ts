import { Injectable, Logger } from '@nestjs/common';
import type {
  AuditOutcome,
  Prisma,
  SecurityEventSeverity,
} from '../../generated/prisma/client';
import {
  hashIdentifier,
  redactSensitiveMetadata,
} from '../../common/utils/normalization.util';
import { PrismaService } from '../../infrastructure/database/prisma.service';

export interface RecordAuditInput {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  targetEntity: string;
  targetRecordId?: string | null;
  outcome?: AuditOutcome;
  correlationId?: string | null;
  statusBefore?: string | null;
  statusAfter?: string | null;
  metadata?: Record<string, unknown>;
}

export interface RecordSecurityEventInput {
  userId: string;
  eventType: string;
  severity?: SecurityEventSeverity;
  description: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  correlationId?: string | null;
  metadata?: Record<string, unknown>;
}

export interface RecordLoginAttemptInput {
  userId?: string | null;
  identifier: string;
  channel: string;
  isSuccess: boolean;
  failureReason?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  correlationId?: string | null;
}

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async recordAudit(input: RecordAuditInput): Promise<void> {
    try {
      const safeMeta = redactSensitiveMetadata(input.metadata);
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId ?? null,
          actorRole: input.actorRole ?? null,
          action: input.action,
          targetEntity: input.targetEntity,
          targetRecordId: input.targetRecordId ?? null,
          outcome: input.outcome ?? 'SUCCESS',
          correlationId: input.correlationId ?? null,
          statusBefore: input.statusBefore ?? null,
          statusAfter: input.statusAfter ?? null,
          metadata: safeMeta as Prisma.InputJsonValue | undefined,
        },
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to persist audit log (${input.action}): ${msg}`,
      );
    }
  }

  async recordSecurityEvent(input: RecordSecurityEventInput): Promise<void> {
    try {
      const safeMeta = redactSensitiveMetadata(input.metadata);
      await this.prisma.userSecurityEvent.create({
        data: {
          userId: input.userId,
          eventType: input.eventType,
          severity: input.severity ?? 'INFO',
          description: input.description,
          ipAddressHash: input.ipAddress
            ? hashIdentifier(input.ipAddress)
            : null,
          userAgent: input.userAgent?.slice(0, 512) ?? null,
          correlationId: input.correlationId ?? null,
          metadata: safeMeta as Prisma.InputJsonValue | undefined,
        },
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to persist security event (${input.eventType}): ${msg}`,
      );
    }
  }

  async recordLoginAttempt(input: RecordLoginAttemptInput): Promise<void> {
    try {
      await this.prisma.loginAttempt.create({
        data: {
          userId: input.userId ?? null,
          identifierHash: hashIdentifier(input.identifier.toLowerCase()),
          channel: input.channel,
          isSuccess: input.isSuccess,
          failureReason: input.failureReason ?? null,
          ipAddressHash: input.ipAddress
            ? hashIdentifier(input.ipAddress)
            : null,
          userAgent: input.userAgent?.slice(0, 512) ?? null,
          correlationId: input.correlationId ?? null,
        },
      });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to persist login attempt: ${msg}`);
    }
  }
}
