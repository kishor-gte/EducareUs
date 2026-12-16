import { type ConfigType } from '@nestjs/config';
import type { JwtService } from '@nestjs/jwt';
import type { Queue } from 'bullmq';
import type { Namespace, Socket } from 'socket.io';
import type { authConfig } from '../../config/auth.config';
import type { rtcConfig } from '../../config/rtc.config';
import type { PrismaService } from '../database/prisma.service';
import type { RedisService } from '../redis/redis.service';
import type { CallLifecycleJobPayload } from './call-lifecycle.processor';
import type {
  CallStateService,
  DistributedCallState,
} from './call-state.service';
import { MessagesGateway } from './messages.gateway';
import type { PresenceService } from './presence.service';

describe('MessagesGateway (Production Calling)', () => {
  const mockedAuthCfg = {
    jwtAccessSecret: 'test-access-secret-32-chars-minimum',
    jwtRefreshSecret: 'test-refresh-secret-32-chars-minimum',
    jwtAccessExpiry: '15m',
    jwtRefreshExpiry: '7d',
    jwtIssuer: 'educareus-test',
    jwtAudience: 'educareus-app',
  } as unknown as ConfigType<typeof authConfig>;

  const mockedRtcCfg = {
    stunUrls: ['stun:stun.l.google.com:19302'],
    turnUrls: [],
    turnStaticSecret: '',
    turnCredentialTtlSeconds: 3600,
    callRingTimeoutSeconds: 30,
    callMediaConnectTimeoutSeconds: 25,
    callReconnectGraceSeconds: 15,
  } as unknown as ConfigType<typeof rtcConfig>;

  function createHarness() {
    const emitted: Array<{ target: string; event: string; payload: unknown }> =
      [];
    const middlewareFns: Array<
      (socket: Socket, next: (err?: Error) => void) => void
    > = [];

    const mockServer = {
      use: (fn: (socket: Socket, next: (err?: Error) => void) => void) => {
        middlewareFns.push(fn);
      },
      to: (target: string) => ({
        emit: (event: string, payload: unknown) => {
          emitted.push({ target, event, payload });
        },
        except: (excluded: string) => ({
          emit: (event: string, payload: unknown) => {
            emitted.push({
              target: `${target}!${excluded}`,
              event,
              payload,
            });
          },
        }),
      }),
      in: () => ({
        disconnectSockets: jest.fn(),
      }),
    } as unknown as Namespace;

    const verifyAsyncMock = jest.fn();
    const jwtService = {
      verifyAsync: verifyAsyncMock,
    } as unknown as JwtService;

    const sessionFindUniqueMock = jest.fn();
    const prisma = {
      userSession: { findUnique: sessionFindUniqueMock },
    } as unknown as PrismaService;

    const incrMock = jest.fn().mockResolvedValue(1);
    const expireMock = jest.fn().mockResolvedValue(1);
    const redisService = {
      buildKey: (ns: string, k: string) => `${ns}:${k}`,
      getClient: () => ({ incr: incrMock, expire: expireMock }),
    } as unknown as RedisService;

    const presenceService = {
      registerSocket: jest
        .fn()
        .mockResolvedValue({ isOnlineNow: true, becameOnline: true }),
      unregisterSocket: jest
        .fn()
        .mockResolvedValue({ isOnlineNow: false, becameOffline: true }),
      heartbeat: jest.fn().mockResolvedValue(undefined),
      isUserOnline: jest.fn().mockResolvedValue(true),
      removeSessionSockets: jest
        .fn()
        .mockResolvedValue({ removedSocketIds: [], remainingCount: 0 }),
      removeAllUserSockets: jest.fn().mockResolvedValue([]),
    } as unknown as PresenceService;

    const callStore = new Map<string, DistributedCallState>();
    const userLocks = new Map<string, string>();

    const callStateService = {
      getAuthorizedPeers: jest.fn().mockResolvedValue(['student-1']),
      verifyAuthorizedPair: jest.fn(),
      reserveParticipants: jest.fn(
        (callerId: string, receiverId: string, callId: string) => {
          if (userLocks.has(callerId)) return Promise.resolve('CALLER_BUSY');
          if (userLocks.has(receiverId))
            return Promise.resolve('RECEIVER_BUSY');
          userLocks.set(callerId, callId);
          userLocks.set(receiverId, callId);
          return Promise.resolve('OK');
        },
      ),
      releaseParticipants: jest.fn(
        (callerId: string, receiverId: string, callId: string) => {
          if (userLocks.get(callerId) === callId) userLocks.delete(callerId);
          if (userLocks.get(receiverId) === callId)
            userLocks.delete(receiverId);
          return Promise.resolve();
        },
      ),
      getActiveCallIdForUser: jest.fn((uid: string) =>
        Promise.resolve(userLocks.get(uid) ?? null),
      ),
      getCallState: jest.fn((cid: string) =>
        Promise.resolve(callStore.get(cid) ?? null),
      ),
      createCallSession: jest.fn((state: DistributedCallState) => {
        callStore.set(state.callId, state);
        return Promise.resolve();
      }),
      transitionCallState: jest.fn(
        (params: {
          callId: string;
          nextStatus: DistributedCallState['status'];
          expectedStatuses?: DistributedCallState['status'][];
          receiverSocketId?: string | null;
          endedByUserId?: string | null;
          terminationReason?: string | null;
        }) => {
          const cur = callStore.get(params.callId);
          if (!cur) return Promise.resolve({ ok: false, reason: 'NOT_FOUND' });
          if (
            [
              'DECLINED',
              'CANCELLED',
              'MISSED',
              'ENDED',
              'FAILED',
              'DISCONNECTED',
            ].includes(cur.status)
          ) {
            return Promise.resolve({
              ok: false,
              reason: 'INVALID_TRANSITION',
              state: cur,
            });
          }
          if (
            params.expectedStatuses &&
            !params.expectedStatuses.includes(cur.status)
          ) {
            return Promise.resolve({
              ok: false,
              reason: 'INVALID_TRANSITION',
              state: cur,
            });
          }
          if (
            params.nextStatus === 'ACCEPTED' &&
            cur.ringExpiresAt &&
            Date.now() > new Date(cur.ringExpiresAt).getTime()
          ) {
            return Promise.resolve({
              ok: false,
              reason: 'EXPIRED',
              state: cur,
            });
          }
          const updated: DistributedCallState = {
            ...cur,
            status: params.nextStatus,
            receiverSocketId:
              params.receiverSocketId !== undefined
                ? params.receiverSocketId
                : cur.receiverSocketId,
            endedByUserId:
              params.endedByUserId !== undefined
                ? params.endedByUserId
                : cur.endedByUserId,
            terminationReason:
              params.terminationReason !== undefined
                ? params.terminationReason
                : cur.terminationReason,
          };
          callStore.set(params.callId, updated);
          if (
            [
              'DECLINED',
              'CANCELLED',
              'MISSED',
              'ENDED',
              'FAILED',
              'DISCONNECTED',
            ].includes(params.nextStatus)
          ) {
            userLocks.delete(cur.callerUserId);
            userLocks.delete(cur.receiverUserId);
          }
          return Promise.resolve({ ok: true, state: updated });
        },
      ),
    } as unknown as CallStateService;

    const jobs = new Map<string, { remove: jest.Mock }>();
    const callQueue = {
      add: jest.fn((_name: string, _data: unknown, opts: { jobId: string }) => {
        jobs.set(opts.jobId, {
          remove: jest.fn().mockResolvedValue(undefined),
        });
        return Promise.resolve();
      }),
      getJob: jest.fn((jobId: string) =>
        Promise.resolve(jobs.get(jobId) ?? null),
      ),
    } as unknown as Queue<CallLifecycleJobPayload>;

    const gateway = new MessagesGateway(
      jwtService,
      mockedAuthCfg,
      mockedRtcCfg,
      prisma,
      redisService,
      presenceService,
      callStateService,
      callQueue,
    );
    gateway.server = mockServer;
    gateway.afterInit(mockServer);

    return {
      gateway,
      verifyAsyncMock,
      sessionFindUniqueMock,
      presenceService: presenceService as unknown as {
        isUserOnline: jest.Mock;
      },
      callStateService: callStateService as unknown as {
        verifyAuthorizedPair: jest.Mock;
      },
      callStore,
      userLocks,
      emitted,
      middlewareFns,
    };
  }

  function createMockSocket(
    id: string,
    userId?: string,
    role: 'STUDENT' | 'COUNSELOR' = 'COUNSELOR',
  ) {
    const emitMock = jest.fn();
    const joinMock = jest.fn(() => Promise.resolve());
    const disconnectMock = jest.fn();
    const socket = {
      id,
      data: userId ? { userId, sessionId: `sess-${id}`, role } : {},
      handshake: { auth: {}, headers: {} },
      join: joinMock,
      emit: emitMock,
      disconnect: disconnectMock,
    } as unknown as Socket;
    return { socket, emitMock, joinMock, disconnectMock };
  }

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('rejects expired/invalid sessions in middleware and accepts valid STUDENT/COUNSELOR', async () => {
    const { middlewareFns, verifyAsyncMock, sessionFindUniqueMock } =
      createHarness();
    const middleware = middlewareFns[0];

    const valid = createMockSocket('s1');
    (valid.socket.handshake.auth as Record<string, string>).token = 'jwt-1';
    verifyAsyncMock.mockResolvedValue({
      sub: 'student-1',
      sid: 'sess-1',
      tokenType: 'access',
    });
    sessionFindUniqueMock.mockResolvedValue({
      userId: 'student-1',
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        deletedAt: null,
        accountStatus: 'ACTIVE',
        role: { code: 'STUDENT', isActive: true },
      },
    });

    await new Promise<void>((resolve) => {
      middleware(valid.socket, (err) => {
        expect(err).toBeUndefined();
        resolve();
      });
    });

    const expired = createMockSocket('s2');
    (expired.socket.handshake.auth as Record<string, string>).token = 'jwt-2';
    sessionFindUniqueMock.mockResolvedValue({
      userId: 'student-1',
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() - 1000),
      user: {
        deletedAt: null,
        accountStatus: 'ACTIVE',
        role: { code: 'STUDENT', isActive: true },
      },
    });

    await new Promise<void>((resolve) => {
      middleware(expired.socket, (err) => {
        expect(err?.message).toBe('UNAUTHORIZED');
        resolve();
      });
    });
  });

  it('blocks offline receiver, prevents simultaneous cross-calls, and enforces 30s timeout vs accept race', async () => {
    const {
      gateway,
      presenceService,
      callStateService,
      callStore,
      userLocks,
      emitted,
    } = createHarness();

    const counselor = createMockSocket('sock-c', 'counselor-1', 'COUNSELOR');
    const student = createMockSocket('sock-s', 'student-1', 'STUDENT');
    const intruder = createMockSocket('sock-x', 'other-user', 'STUDENT');

    callStateService.verifyAuthorizedPair.mockResolvedValue({
      id: 'assign-1',
      studentUserId: 'student-1',
      counselorUserId: 'counselor-1',
      student: {
        id: 'student-1',
        userProfile: { fullName: 'Kishor', profileImageUrl: null },
      },
      counselor: {
        id: 'counselor-1',
        userProfile: { fullName: 'Yogesh', profileImageUrl: null },
      },
    });

    // Offline receiver cannot be called
    presenceService.isUserOnline.mockResolvedValueOnce(false);
    const offlineAck = await gateway.handleCallInitiate(counselor.socket, {
      targetUserId: 'student-1',
      callType: 'VOICE',
    });
    expect(offlineAck.ok).toBe(false);
    expect(offlineAck.code).toBe('OFFLINE');
    expect(userLocks.size).toBe(0);

    // Online initiate succeeds
    presenceService.isUserOnline.mockResolvedValue(true);
    const initAck = await gateway.handleCallInitiate(counselor.socket, {
      targetUserId: 'student-1',
      callType: 'VIDEO',
    });
    expect(initAck.ok).toBe(true);
    const callId = initAck.callId!;

    // Simultaneous cross-call from student to counselor is rejected as busy
    const crossAck = await gateway.handleCallInitiate(student.socket, {
      targetUserId: 'counselor-1',
      callType: 'VOICE',
    });
    expect(crossAck.ok).toBe(false);
    expect(crossAck.code).toBe('CALLER_BUSY');

    // Unauthorized user cannot accept or signal
    const unauthAccept = await gateway.handleCallAccept(intruder.socket, {
      callId,
    });
    expect(unauthAccept.ok).toBe(false);
    expect(unauthAccept.code).toBe('FORBIDDEN');

    const unauthSignal = await gateway.handleCallOffer(intruder.socket, {
      callId,
      sdp: { type: 'offer', sdp: 'fake' },
    });
    expect(unauthSignal.ok).toBe(false);
    expect(unauthSignal.code).toBe('FORBIDDEN');

    // Simulate 30s timeout firing before acceptance
    await gateway.handleRingTimeout(callId);
    expect(callStore.get(callId)?.status).toBe('MISSED');
    expect(userLocks.size).toBe(0);

    // Late acceptance after timeout is rejected
    const lateAccept = await gateway.handleCallAccept(student.socket, {
      callId,
    });
    expect(lateAccept.ok).toBe(false);

    // Duplicate terminal event is idempotent
    const dupEnd = await gateway.handleCallEnd(counselor.socket, { callId });
    expect(dupEnd.ok).toBe(false);
    expect(emitted.some((e) => e.event === 'call:timeout')).toBe(true);
  });
});
