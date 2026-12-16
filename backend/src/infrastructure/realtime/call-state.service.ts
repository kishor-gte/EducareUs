import { Injectable, Logger } from '@nestjs/common';
import type { CallStatus, CallType } from '../../generated/prisma/client';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';

export interface DistributedCallState {
  callId: string;
  assignmentId: string;
  studentUserId: string;
  counselorUserId: string;
  callerUserId: string;
  receiverUserId: string;
  callerName: string;
  callerRole: 'STUDENT' | 'COUNSELOR';
  callerAvatarUrl: string | null;
  receiverName: string;
  receiverRole: 'STUDENT' | 'COUNSELOR';
  receiverAvatarUrl: string | null;
  callerSocketId: string;
  receiverSocketId: string | null;
  callType: CallType;
  status: CallStatus;
  initiatedAt: string;
  ringingAt: string | null;
  ringExpiresAt: string | null;
  acceptedAt: string | null;
  connectedAt: string | null;
  endedAt: string | null;
  endedByUserId: string | null;
  terminationReason: string | null;
}

export const TERMINAL_CALL_STATUSES: ReadonlySet<CallStatus> = new Set([
  'DECLINED',
  'CANCELLED',
  'MISSED',
  'ENDED',
  'FAILED',
  'DISCONNECTED',
]);

export const ALLOWED_CALL_TRANSITIONS: Record<CallStatus, CallStatus[]> = {
  INITIATED: ['RINGING', 'CANCELLED', 'FAILED'],
  RINGING: [
    'ACCEPTED',
    'DECLINED',
    'CANCELLED',
    'MISSED',
    'FAILED',
    'DISCONNECTED',
  ],
  ACCEPTED: [
    'CONNECTING',
    'CONNECTED',
    'RECONNECTING',
    'ENDED',
    'FAILED',
    'DISCONNECTED',
  ],
  CONNECTING: ['CONNECTED', 'RECONNECTING', 'ENDED', 'FAILED', 'DISCONNECTED'],
  CONNECTED: ['RECONNECTING', 'ENDED', 'FAILED', 'DISCONNECTED'],
  RECONNECTING: ['CONNECTED', 'ENDED', 'FAILED', 'DISCONNECTED'],
  DECLINED: [],
  CANCELLED: [],
  MISSED: [],
  ENDED: [],
  FAILED: [],
  DISCONNECTED: [],
};

const CALL_LOCK_TTL_SECONDS = 7200;
const CALL_SESSION_TTL_SECONDS = 7200;

const RESERVE_CALL_PAIR_LUA = `
  local callerLock = KEYS[1]
  local receiverLock = KEYS[2]
  local callId = ARGV[1]
  local ttl = tonumber(ARGV[2])

  if redis.call('EXISTS', callerLock) == 1 then
    return 'CALLER_BUSY'
  end
  if redis.call('EXISTS', receiverLock) == 1 then
    return 'RECEIVER_BUSY'
  end

  redis.call('SET', callerLock, callId, 'EX', ttl)
  redis.call('SET', receiverLock, callId, 'EX', ttl)
  return 'OK'
`;

const RELEASE_LOCK_IF_MATCH_LUA = `
  local lockKey = KEYS[1]
  local callId = ARGV[1]
  if redis.call('GET', lockKey) == callId then
    return redis.call('DEL', lockKey)
  end
  return 0
`;

@Injectable()
export class CallStateService {
  private readonly logger = new Logger(CallStateService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  private lockKey(userId: string): string {
    return this.redisService.buildKey('call:lock', userId);
  }

  private sessionKey(callId: string): string {
    return this.redisService.buildKey('call:session', callId);
  }

  async getAuthorizedPeers(userId: string): Promise<string[]> {
    const [user, asStudent, asCounselor] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { role: { select: { code: true } } },
      }),
      this.prisma.counselorAssignment.findUnique({
        where: { studentUserId: userId },
        select: { counselorUserId: true },
      }),
      this.prisma.counselorAssignment.findMany({
        where: { counselorUserId: userId },
        select: { studentUserId: true },
      }),
    ]);

    const peers = new Set<string>();
    if (asStudent) peers.add(asStudent.counselorUserId);
    for (const row of asCounselor) {
      peers.add(row.studentUserId);
    }

    const roleCode = user?.role?.code;
    if (roleCode === 'ADMIN' || roleCode === 'COUNSELOR') {
      const targetRole = roleCode === 'ADMIN' ? 'COUNSELOR' : 'ADMIN';
      const staffPeers = await this.prisma.user.findMany({
        where: {
          deletedAt: null,
          accountStatus: 'ACTIVE',
          role: { code: targetRole },
        },
        select: { id: true },
      });
      for (const s of staffPeers) {
        peers.add(s.id);
      }
    }

    return Array.from(peers);
  }

  async verifyAuthorizedPair(callerUserId: string, receiverUserId: string) {
    const assignment = await this.prisma.counselorAssignment.findFirst({
      where: {
        OR: [
          { studentUserId: callerUserId, counselorUserId: receiverUserId },
          { studentUserId: receiverUserId, counselorUserId: callerUserId },
        ],
      },
      include: {
        student: {
          select: {
            id: true,
            deletedAt: true,
            accountStatus: true,
            userProfile: { select: { fullName: true, profileImageUrl: true } },
          },
        },
        counselor: {
          select: {
            id: true,
            deletedAt: true,
            accountStatus: true,
            userProfile: { select: { fullName: true, profileImageUrl: true } },
          },
        },
      },
    });

    if (
      !assignment ||
      assignment.student.deletedAt !== null ||
      assignment.counselor.deletedAt !== null ||
      assignment.student.accountStatus !== 'ACTIVE' ||
      assignment.counselor.accountStatus !== 'ACTIVE'
    ) {
      return null;
    }

    return assignment;
  }

  async reserveParticipants(
    callerUserId: string,
    receiverUserId: string,
    callId: string,
  ): Promise<'OK' | 'CALLER_BUSY' | 'RECEIVER_BUSY'> {
    const client = this.redisService.getClient();
    const res = (await client.eval(
      RESERVE_CALL_PAIR_LUA,
      2,
      this.lockKey(callerUserId),
      this.lockKey(receiverUserId),
      callId,
      String(CALL_LOCK_TTL_SECONDS),
    )) as string;
    if (res === 'CALLER_BUSY' || res === 'RECEIVER_BUSY') {
      return res;
    }
    return 'OK';
  }

  async releaseParticipants(
    callerUserId: string,
    receiverUserId: string,
    callId: string,
  ): Promise<void> {
    const client = this.redisService.getClient();
    await Promise.all([
      client.eval(
        RELEASE_LOCK_IF_MATCH_LUA,
        1,
        this.lockKey(callerUserId),
        callId,
      ),
      client.eval(
        RELEASE_LOCK_IF_MATCH_LUA,
        1,
        this.lockKey(receiverUserId),
        callId,
      ),
    ]);
  }

  async getActiveCallIdForUser(userId: string): Promise<string | null> {
    return this.redisService.getClient().get(this.lockKey(userId));
  }

  async getCallState(callId: string): Promise<DistributedCallState | null> {
    const raw = await this.redisService
      .getClient()
      .get(this.sessionKey(callId));
    if (!raw) return null;
    try {
      return JSON.parse(raw) as DistributedCallState;
    } catch {
      return null;
    }
  }

  async createCallSession(state: DistributedCallState): Promise<void> {
    const client = this.redisService.getClient();
    await client.set(
      this.sessionKey(state.callId),
      JSON.stringify(state),
      'EX',
      CALL_SESSION_TTL_SECONDS,
    );

    await this.prisma.callSession.create({
      data: {
        id: state.callId,
        assignmentId: state.assignmentId,
        callerUserId: state.callerUserId,
        receiverUserId: state.receiverUserId,
        callType: state.callType,
        status: state.status,
        initiatedAt: new Date(state.initiatedAt),
        ringingAt: state.ringingAt ? new Date(state.ringingAt) : null,
        ringExpiresAt: state.ringExpiresAt
          ? new Date(state.ringExpiresAt)
          : null,
      },
    });
  }

  async transitionCallState(params: {
    callId: string;
    nextStatus: CallStatus;
    expectedStatuses?: CallStatus[];
    receiverSocketId?: string | null;
    callerSocketId?: string;
    endedByUserId?: string | null;
    terminationReason?: string | null;
    ringingAt?: string;
    ringExpiresAt?: string;
  }): Promise<{
    ok: boolean;
    reason?: 'NOT_FOUND' | 'INVALID_TRANSITION' | 'EXPIRED';
    state?: DistributedCallState;
    previousStatus?: CallStatus;
  }> {
    const client = this.redisService.getClient();
    const key = this.sessionKey(params.callId);

    // Watch + MULTI optimistic transaction for atomic state transition
    for (let attempt = 0; attempt < 5; attempt++) {
      await client.watch(key);
      const raw = await client.get(key);
      if (!raw) {
        await client.unwatch();
        return { ok: false, reason: 'NOT_FOUND' };
      }

      const current = JSON.parse(raw) as DistributedCallState;
      if (TERMINAL_CALL_STATUSES.has(current.status)) {
        await client.unwatch();
        return { ok: false, reason: 'INVALID_TRANSITION', state: current };
      }

      if (
        params.expectedStatuses &&
        !params.expectedStatuses.includes(current.status)
      ) {
        await client.unwatch();
        return { ok: false, reason: 'INVALID_TRANSITION', state: current };
      }

      const allowed = ALLOWED_CALL_TRANSITIONS[current.status] ?? [];
      if (!allowed.includes(params.nextStatus)) {
        await client.unwatch();
        return { ok: false, reason: 'INVALID_TRANSITION', state: current };
      }

      // Enforce server-authoritative 30s ring expiration on acceptance
      if (
        params.nextStatus === 'ACCEPTED' &&
        current.ringExpiresAt &&
        Date.now() > new Date(current.ringExpiresAt).getTime()
      ) {
        await client.unwatch();
        return { ok: false, reason: 'EXPIRED', state: current };
      }

      const nowIso = new Date().toISOString();
      const isTerminal = TERMINAL_CALL_STATUSES.has(params.nextStatus);

      const updated: DistributedCallState = {
        ...current,
        status: params.nextStatus,
        callerSocketId: params.callerSocketId ?? current.callerSocketId,
        receiverSocketId:
          params.receiverSocketId !== undefined
            ? params.receiverSocketId
            : current.receiverSocketId,
        ringingAt: params.ringingAt ?? current.ringingAt,
        ringExpiresAt: params.ringExpiresAt ?? current.ringExpiresAt,
        acceptedAt:
          params.nextStatus === 'ACCEPTED' ? nowIso : current.acceptedAt,
        connectedAt:
          params.nextStatus === 'CONNECTED' && !current.connectedAt
            ? nowIso
            : current.connectedAt,
        endedAt: isTerminal ? nowIso : current.endedAt,
        endedByUserId:
          isTerminal && params.endedByUserId !== undefined
            ? params.endedByUserId
            : current.endedByUserId,
        terminationReason:
          isTerminal && params.terminationReason !== undefined
            ? params.terminationReason
            : current.terminationReason,
      };

      const tx = client.multi();
      tx.set(
        key,
        JSON.stringify(updated),
        'EX',
        isTerminal ? 120 : CALL_SESSION_TTL_SECONDS,
      );
      const execResult = await tx.exec();
      if (execResult === null) {
        continue; // Retry if concurrent modification occurred
      }

      // Release Redis busy locks immediately upon reaching a terminal state
      if (isTerminal) {
        await this.releaseParticipants(
          updated.callerUserId,
          updated.receiverUserId,
          updated.callId,
        );
      }

      // Persist authoritative state & duration to PostgreSQL
      const durationSeconds =
        isTerminal && updated.connectedAt && updated.endedAt
          ? Math.max(
              1,
              Math.round(
                (new Date(updated.endedAt).getTime() -
                  new Date(updated.connectedAt).getTime()) /
                  1000,
              ),
            )
          : 0;

      try {
        await this.prisma.callSession.update({
          where: { id: updated.callId },
          data: {
            status: updated.status,
            ringingAt: updated.ringingAt
              ? new Date(updated.ringingAt)
              : undefined,
            ringExpiresAt: updated.ringExpiresAt
              ? new Date(updated.ringExpiresAt)
              : undefined,
            acceptedAt: updated.acceptedAt
              ? new Date(updated.acceptedAt)
              : undefined,
            connectedAt: updated.connectedAt
              ? new Date(updated.connectedAt)
              : undefined,
            endedAt: updated.endedAt ? new Date(updated.endedAt) : undefined,
            durationSeconds: isTerminal ? durationSeconds : undefined,
            endedByUserId: updated.endedByUserId,
            terminationReason: updated.terminationReason,
          },
        });
      } catch (err) {
        this.logger.warn(
          `Failed to persist CallSession ${updated.callId} transition to ${updated.status}: ${err instanceof Error ? err.message : 'unknown'}`,
        );
      }

      return {
        ok: true,
        state: updated,
        previousStatus: current.status,
      };
    }

    return { ok: false, reason: 'INVALID_TRANSITION' };
  }

  async refreshParticipantSocketId(
    callId: string,
    userId: string,
    socketId: string,
  ): Promise<DistributedCallState | null> {
    const client = this.redisService.getClient();
    const key = this.sessionKey(callId);

    for (let attempt = 0; attempt < 3; attempt++) {
      await client.watch(key);
      const raw = await client.get(key);
      if (!raw) {
        await client.unwatch();
        return null;
      }
      const current = JSON.parse(raw) as DistributedCallState;
      if (TERMINAL_CALL_STATUSES.has(current.status)) {
        await client.unwatch();
        return current;
      }

      let changed = false;
      const updated = { ...current };
      if (
        current.callerUserId === userId &&
        current.callerSocketId !== socketId
      ) {
        updated.callerSocketId = socketId;
        changed = true;
      } else if (
        current.receiverUserId === userId &&
        current.receiverSocketId &&
        current.receiverSocketId !== socketId
      ) {
        updated.receiverSocketId = socketId;
        changed = true;
      }

      if (!changed) {
        await client.unwatch();
        return current;
      }

      const execResult = await client
        .multi()
        .set(key, JSON.stringify(updated), 'EX', CALL_SESSION_TTL_SECONDS)
        .exec();
      if (execResult !== null) {
        return updated;
      }
    }

    return null;
  }
}
