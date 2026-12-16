import { randomUUID } from 'node:crypto';
import {
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { StringValue } from 'ms';
import { ErrorCode } from '../../common/enums/error-code.enum';
import { AppException } from '../../common/exceptions/app.exception';
import type { JwtAccessPayload } from '../../common/interfaces/authenticated-user.interface';
import {
  hashIdentifier,
  parseDurationToMs,
} from '../../common/utils/normalization.util';
import { authConfig } from '../../config/auth.config';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { MessagesGateway } from '../../infrastructure/realtime/messages.gateway';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CryptoService } from '../../infrastructure/security/crypto.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

const SESSION_REVOKED_NAMESPACE = 'auth:session:revoked';

interface RefreshJwtPayload {
  sub: string;
  sid: string;
  jti: string;
  familyId: string;
  role: 'STUDENT' | 'ADMIN' | 'COUNSELOR';
  mfaVerified?: boolean;
  tokenType: 'refresh';
}

export interface IssuedSessionTokens {
  sessionId: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresInMs: number;
  refreshExpiresInMs: number;
}

export interface SessionClientContext {
  deviceName?: string;
  userAgent?: string;
  ipAddress?: string;
  correlationId?: string;
}

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly jwtService: JwtService,
    private readonly cryptoService: CryptoService,
    private readonly auditLogsService: AuditLogsService,
    @Optional()
    private readonly messagesGateway?: MessagesGateway,
  ) {}

  private get accessTtlMs(): number {
    return parseDurationToMs(this.authCfg.jwtAccessExpiry, 15 * 60 * 1000);
  }

  private get refreshTtlMs(): number {
    return parseDurationToMs(
      this.authCfg.jwtRefreshExpiry,
      7 * 24 * 60 * 60 * 1000,
    );
  }

  async createSession(params: {
    userId: string;
    role: 'STUDENT' | 'ADMIN' | 'COUNSELOR';
    mfaVerified: boolean;
    context: SessionClientContext;
  }): Promise<IssuedSessionTokens> {
    const sessionId = randomUUID();
    const tokenFamilyId = randomUUID();
    const refreshTokenId = randomUUID();
    const now = new Date();
    const refreshExpiresAt = new Date(now.getTime() + this.refreshTtlMs);

    const accessToken = await this.signAccessToken({
      sub: params.userId,
      sid: sessionId,
      role: params.role,
      mfaVerified: params.mfaVerified,
    });

    const refreshToken = await this.signRefreshToken({
      sub: params.userId,
      sid: sessionId,
      jti: refreshTokenId,
      familyId: tokenFamilyId,
      role: params.role,
      mfaVerified: params.mfaVerified,
    });

    const tokenHash = this.cryptoService.sha256(refreshToken);

    await this.prisma.$transaction(async (tx) => {
      await tx.userSession.create({
        data: {
          id: sessionId,
          userId: params.userId,
          status: 'ACTIVE',
          deviceName: params.context.deviceName?.slice(0, 128) ?? null,
          userAgent: params.context.userAgent?.slice(0, 512) ?? null,
          ipAddressHash: params.context.ipAddress
            ? hashIdentifier(params.context.ipAddress)
            : null,
          expiresAt: refreshExpiresAt,
          lastActivityAt: now,
        },
      });

      await tx.refreshToken.create({
        data: {
          id: refreshTokenId,
          sessionId,
          userId: params.userId,
          tokenFamilyId,
          tokenHash,
          status: 'ACTIVE',
          expiresAt: refreshExpiresAt,
        },
      });
    });

    await this.auditLogsService.recordAudit({
      actorId: params.userId,
      actorRole: params.role,
      action: 'SESSION_CREATED',
      targetEntity: 'UserSession',
      targetRecordId: sessionId,
      correlationId: params.context.correlationId,
      metadata: {
        deviceName: params.context.deviceName ?? null,
        mfaVerified: params.mfaVerified,
      },
    });

    return {
      sessionId,
      accessToken,
      refreshToken,
      accessExpiresInMs: this.accessTtlMs,
      refreshExpiresInMs: this.refreshTtlMs,
    };
  }

  async rotateRefreshToken(
    rawRefreshToken: string,
    context: SessionClientContext,
  ): Promise<IssuedSessionTokens> {
    let decoded: RefreshJwtPayload;
    try {
      decoded = await this.jwtService.verifyAsync<RefreshJwtPayload>(
        rawRefreshToken,
        {
          secret: this.authCfg.jwtRefreshSecret,
          issuer: this.authCfg.jwtIssuer,
          audience: this.authCfg.jwtAudience,
        },
      );
    } catch (error: unknown) {
      const name = error instanceof Error ? error.name : '';
      throw new AppException(
        name === 'TokenExpiredError'
          ? 'Refresh credential has expired'
          : 'Invalid refresh credential',
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          code:
            name === 'TokenExpiredError'
              ? ErrorCode.TOKEN_EXPIRED
              : ErrorCode.TOKEN_INVALID,
        },
      );
    }

    if (
      decoded.tokenType !== 'refresh' ||
      !decoded.sub ||
      !decoded.sid ||
      !decoded.jti
    ) {
      throw new AppException('Invalid refresh credential payload', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    const tokenHash = this.cryptoService.sha256(rawRefreshToken);
    const nextTokenId = randomUUID();
    const now = new Date();
    const nextExpiresAt = new Date(now.getTime() + this.refreshTtlMs);

    const outcome = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.refreshToken.findUnique({
        where: { id: decoded.jti },
        include: {
          session: true,
          user: {
            include: { role: true },
          },
        },
      });

      if (!existing || existing.tokenHash !== tokenHash) {
        return { kind: 'INVALID' as const };
      }

      if (existing.status !== 'ACTIVE') {
        // Reuse of a rotated/revoked token indicates potential theft: revoke entire family & session!
        await tx.refreshToken.updateMany({
          where: { tokenFamilyId: existing.tokenFamilyId },
          data: { status: 'REUSED_COMPROMISED', revokedAt: now },
        });
        await tx.userSession.update({
          where: { id: existing.sessionId },
          data: {
            status: 'COMPROMISED',
            revokedAt: now,
            revocationReason: 'Refresh token reuse detected',
          },
        });
        return {
          kind: 'REUSE_DETECTED' as const,
          userId: existing.userId,
          sessionId: existing.sessionId,
          role: existing.user.role.code as 'STUDENT' | 'ADMIN' | 'COUNSELOR',
        };
      }

      if (
        existing.expiresAt <= now ||
        existing.session.status !== 'ACTIVE' ||
        existing.session.expiresAt <= now
      ) {
        await tx.refreshToken.update({
          where: { id: existing.id },
          data: { status: 'EXPIRED', revokedAt: now },
        });
        return { kind: 'EXPIRED' as const };
      }

      if (existing.user.accountStatus !== 'ACTIVE') {
        await tx.refreshToken.updateMany({
          where: { sessionId: existing.sessionId, status: 'ACTIVE' },
          data: { status: 'REVOKED', revokedAt: now },
        });
        await tx.userSession.update({
          where: { id: existing.sessionId },
          data: {
            status: 'REVOKED',
            revokedAt: now,
            revocationReason: `Account status is ${existing.user.accountStatus}`,
          },
        });
        return {
          kind: 'ACCOUNT_INACTIVE' as const,
          accountStatus: existing.user.accountStatus,
        };
      }

      // Atomic conditional compare-and-swap update prevents concurrent rotation race conditions
      const rotated = await tx.refreshToken.updateMany({
        where: { id: existing.id, status: 'ACTIVE' },
        data: {
          status: 'ROTATED',
          rotatedAt: now,
          replacedByTokenId: nextTokenId,
        },
      });

      if (rotated.count !== 1) {
        return { kind: 'CONCURRENT_RACE' as const };
      }

      const roleCode = existing.user.role.code as
        'STUDENT' | 'ADMIN' | 'COUNSELOR';
      const nextRefreshToken = await this.signRefreshToken({
        sub: existing.userId,
        sid: existing.sessionId,
        jti: nextTokenId,
        familyId: existing.tokenFamilyId,
        role: roleCode,
        mfaVerified: Boolean(decoded.mfaVerified),
      });
      const nextRefreshHash = this.cryptoService.sha256(nextRefreshToken);

      await tx.refreshToken.create({
        data: {
          id: nextTokenId,
          sessionId: existing.sessionId,
          userId: existing.userId,
          tokenFamilyId: existing.tokenFamilyId,
          tokenHash: nextRefreshHash,
          status: 'ACTIVE',
          expiresAt: nextExpiresAt,
        },
      });

      await tx.userSession.update({
        where: { id: existing.sessionId },
        data: {
          lastActivityAt: now,
          expiresAt: nextExpiresAt,
        },
      });

      const nextAccessToken = await this.signAccessToken({
        sub: existing.userId,
        sid: existing.sessionId,
        role: roleCode,
        mfaVerified: Boolean(decoded.mfaVerified),
      });

      return {
        kind: 'SUCCESS' as const,
        sessionId: existing.sessionId,
        accessToken: nextAccessToken,
        refreshToken: nextRefreshToken,
      };
    });

    if (outcome.kind === 'REUSE_DETECTED') {
      await this.markSessionRevokedInCache(outcome.sessionId);
      await this.auditLogsService.recordSecurityEvent({
        userId: outcome.userId,
        eventType: 'REFRESH_TOKEN_REUSE_DETECTED',
        severity: 'CRITICAL',
        description:
          'Refresh credential reuse detected; token family and session revoked immediately.',
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
        correlationId: context.correlationId,
        metadata: { sessionId: outcome.sessionId },
      });
      await this.auditLogsService.recordAudit({
        actorId: outcome.userId,
        actorRole: outcome.role,
        action: 'REFRESH_TOKEN_REUSE_DETECTED',
        targetEntity: 'UserSession',
        targetRecordId: outcome.sessionId,
        outcome: 'DENIED',
        correlationId: context.correlationId,
      });

      throw new AppException(
        'Session compromised due to refresh token reuse. Please sign in again.',
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          code: ErrorCode.TOKEN_REUSE_DETECTED,
        },
      );
    }

    if (outcome.kind === 'EXPIRED') {
      throw new AppException('Session has expired', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_EXPIRED,
      });
    }

    if (outcome.kind === 'ACCOUNT_INACTIVE') {
      throw new AppException('Account is not active', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.ACCOUNT_SUSPENDED,
      });
    }

    if (outcome.kind !== 'SUCCESS') {
      throw new AppException('Invalid or already rotated refresh credential', {
        statusCode: HttpStatus.UNAUTHORIZED,
        code: ErrorCode.TOKEN_INVALID,
      });
    }

    return {
      sessionId: outcome.sessionId,
      accessToken: outcome.accessToken,
      refreshToken: outcome.refreshToken,
      accessExpiresInMs: this.accessTtlMs,
      refreshExpiresInMs: this.refreshTtlMs,
    };
  }

  async listUserSessions(userId: string, currentSessionId: string) {
    const sessions = await this.prisma.userSession.findMany({
      where: { userId },
      orderBy: { lastActivityAt: 'desc' },
      take: 50,
      select: {
        id: true,
        status: true,
        deviceName: true,
        userAgent: true,
        createdAt: true,
        lastActivityAt: true,
        expiresAt: true,
        revokedAt: true,
        revocationReason: true,
      },
    });

    return sessions.map((session) => ({
      ...session,
      isCurrent: session.id === currentSessionId,
    }));
  }

  async revokeOwnSession(
    userId: string,
    sessionId: string,
    correlationId?: string,
  ): Promise<void> {
    const session = await this.prisma.userSession.findUnique({
      where: { id: sessionId },
      include: { user: { include: { role: true } } },
    });

    if (!session) {
      throw new AppException('Session not found', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (session.userId !== userId) {
      throw new AppException(
        'You do not have permission to revoke another user session',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.ACCESS_DENIED,
        },
      );
    }

    await this.revokeSessionById(
      session.id,
      userId,
      session.user.role.code,
      'Revoked by user',
      correlationId,
    );
  }

  async revokeSessionById(
    sessionId: string,
    actorId: string,
    actorRole: string,
    reason: string,
    correlationId?: string,
  ): Promise<void> {
    const now = new Date();
    const session = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.userSession.update({
        where: { id: sessionId },
        data: {
          status: 'REVOKED',
          revokedAt: now,
          revokedBy: actorId,
          revocationReason: reason,
        },
      });
      await tx.refreshToken.updateMany({
        where: { sessionId, status: 'ACTIVE' },
        data: { status: 'REVOKED', revokedAt: now },
      });
      return updated;
    });

    await this.markSessionRevokedInCache(session.id);
    if (this.messagesGateway) {
      await this.messagesGateway.handleSessionRevoked(
        session.userId,
        session.id,
      );
    }

    await this.auditLogsService.recordAudit({
      actorId,
      actorRole,
      action: 'SESSION_REVOKED',
      targetEntity: 'UserSession',
      targetRecordId: sessionId,
      correlationId,
      metadata: { reason },
    });
  }

  async revokeAllUserSessions(params: {
    userId: string;
    actorId: string;
    actorRole: string;
    reason: string;
    exceptSessionId?: string;
    correlationId?: string;
  }): Promise<number> {
    const now = new Date();
    const activeSessions = await this.prisma.userSession.findMany({
      where: {
        userId: params.userId,
        status: 'ACTIVE',
        ...(params.exceptSessionId
          ? { id: { not: params.exceptSessionId } }
          : {}),
      },
      select: { id: true },
    });

    if (activeSessions.length === 0) {
      return 0;
    }

    const sessionIds = activeSessions.map((s) => s.id);

    await this.prisma.$transaction(async (tx) => {
      await tx.userSession.updateMany({
        where: { id: { in: sessionIds } },
        data: {
          status: 'REVOKED',
          revokedAt: now,
          revokedBy: params.actorId,
          revocationReason: params.reason,
        },
      });
      await tx.refreshToken.updateMany({
        where: { sessionId: { in: sessionIds }, status: 'ACTIVE' },
        data: { status: 'REVOKED', revokedAt: now },
      });
    });

    await Promise.all(
      sessionIds.map((sid) => this.markSessionRevokedInCache(sid)),
    );
    if (this.messagesGateway && !params.exceptSessionId) {
      await this.messagesGateway.handleUserLoggedOutAll(params.userId);
    } else if (this.messagesGateway) {
      await Promise.all(
        sessionIds.map((sid) =>
          this.messagesGateway!.handleSessionRevoked(params.userId, sid),
        ),
      );
    }

    await this.auditLogsService.recordAudit({
      actorId: params.actorId,
      actorRole: params.actorRole,
      action: 'ALL_SESSIONS_REVOKED',
      targetEntity: 'User',
      targetRecordId: params.userId,
      correlationId: params.correlationId,
      metadata: { count: sessionIds.length, reason: params.reason },
    });

    return sessionIds.length;
  }

  async isSessionRevokedInCache(sessionId: string): Promise<boolean> {
    try {
      return await this.redisService.exists(
        SESSION_REVOKED_NAMESPACE,
        sessionId,
      );
    } catch {
      // Fall back to PostgreSQL check in JwtStrategy if Redis check fails
      return false;
    }
  }

  async markSessionRevokedInCache(sessionId: string): Promise<void> {
    try {
      const ttlSeconds = Math.max(60, Math.ceil(this.accessTtlMs / 1000));
      await this.redisService.set(
        SESSION_REVOKED_NAMESPACE,
        sessionId,
        '1',
        ttlSeconds,
      );
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Redis error';
      this.logger.warn(
        `Failed to cache session revocation ${sessionId}: ${msg}`,
      );
    }
  }

  async signAccessToken(
    payload: Omit<JwtAccessPayload, 'tokenType'>,
  ): Promise<string> {
    return this.jwtService.signAsync(
      {
        ...payload,
        tokenType: 'access',
      },
      {
        secret: this.authCfg.jwtAccessSecret,
        expiresIn: this.authCfg.jwtAccessExpiry as StringValue,
        issuer: this.authCfg.jwtIssuer,
        audience: this.authCfg.jwtAudience,
      },
    );
  }

  private async signRefreshToken(
    payload: Omit<RefreshJwtPayload, 'tokenType'>,
  ): Promise<string> {
    return this.jwtService.signAsync(
      {
        ...payload,
        tokenType: 'refresh',
      },
      {
        secret: this.authCfg.jwtRefreshSecret,
        expiresIn: this.authCfg.jwtRefreshExpiry as StringValue,
        issuer: this.authCfg.jwtIssuer,
        audience: this.authCfg.jwtAudience,
      },
    );
  }
}
