import { InjectQueue } from '@nestjs/bullmq';
import {
  Inject,
  Logger,
  Optional,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import {
  ConnectedSocket,
  MessageBody,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import type { Queue } from 'bullmq';
import { randomUUID } from 'node:crypto';
import type { Namespace, Socket } from 'socket.io';
import type { JwtAccessPayload } from '../../common/interfaces/authenticated-user.interface';
import { authConfig } from '../../config/auth.config';
import { rtcConfig } from '../../config/rtc.config';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import {
  CALL_LIFECYCLE_QUEUE,
  type CallLifecycleJobPayload,
} from './realtime.constants';
import {
  CallStateService,
  type DistributedCallState,
  TERMINAL_CALL_STATUSES,
} from './call-state.service';
import {
  CallAnswerDto,
  CallIceCandidateDto,
  CallIdDto,
  CallInitiateDto,
  CallMediaStateDto,
  CallOfferDto,
  CallTerminateDto,
} from './calls.dto';
import {
  type CommunicationQuotaSnapshot,
  CommunicationQuotaService,
} from './communication-quota.service';
import { PresenceService } from './presence.service';

export interface RealtimeMessageReplySummary {
  id: string;
  senderUserId: string;
  body: string;
  attachmentName: string | null;
  isDeletedForEveryone: boolean;
}

export interface RealtimeMessageAttachment {
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export interface RealtimeMessagePayload {
  id: string;
  senderUserId: string;
  body: string;
  createdAt: Date | string;
  studentUserId?: string;
  replyTo?: RealtimeMessageReplySummary | null;
  attachment?: RealtimeMessageAttachment | null;
  isDeletedForEveryone?: boolean;
}

export interface RealtimeMessageDeletedPayload {
  id: string;
  scope: 'me' | 'everyone';
  studentUserId: string;
}

export interface CallAckResponse {
  ok: boolean;
  callId?: string;
  status?: string;
  ringExpiresAt?: string;
  code?: string;
  message?: string;
}

interface AuthenticatedSocketData {
  userId?: string;
  sessionId?: string;
  role?: 'STUDENT' | 'COUNSELOR' | 'ADMIN';
}

const INITIATE_RATE_LIMIT_MAX = 8;
const INITIATE_RATE_LIMIT_WINDOW_SEC = 60;

@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errors) =>
      new WsException(
        errors.flatMap((e) => Object.values(e.constraints ?? {})).join('; ') ||
          'Invalid WebSocket payload',
      ),
  }),
)
@WebSocketGateway({ namespace: '/messages' })
export class MessagesGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server!: Namespace;

  private readonly logger = new Logger(MessagesGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    @Inject(authConfig.KEY)
    private readonly authCfg: ConfigType<typeof authConfig>,
    @Inject(rtcConfig.KEY)
    private readonly rtcCfg: ConfigType<typeof rtcConfig>,
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly presenceService: PresenceService,
    private readonly callStateService: CallStateService,
    @InjectQueue(CALL_LIFECYCLE_QUEUE)
    private readonly callQueue: Queue<CallLifecycleJobPayload>,
    @Optional()
    private readonly quotaService?: CommunicationQuotaService,
  ) {}

  afterInit(server: Namespace): void {
    server.use((socket, next) => {
      void this.authenticateSocket(socket)
        .then((auth) => {
          this.setSocketAuth(socket, auth);
          next();
        })
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : 'UNAUTHORIZED';
          next(new Error(message));
        });
    });
  }

  private getSocketAuth(client: Socket): AuthenticatedSocketData {
    return (client.data as AuthenticatedSocketData | undefined) ?? {};
  }

  private setSocketAuth(
    client: Socket,
    auth: Required<AuthenticatedSocketData>,
  ): void {
    const data = (client.data ?? {}) as AuthenticatedSocketData;
    data.userId = auth.userId;
    data.sessionId = auth.sessionId;
    data.role = auth.role;
    client.data = data;
  }

  private extractToken(client: Socket): string | undefined {
    const authToken =
      typeof client.handshake.auth?.token === 'string'
        ? client.handshake.auth.token
        : undefined;
    if (authToken) return authToken;

    const headerAuth = client.handshake.headers?.authorization;
    if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
      return headerAuth.slice(7).trim();
    }
    return undefined;
  }

  private async authenticateSocket(
    client: Socket,
  ): Promise<Required<AuthenticatedSocketData>> {
    const token = this.extractToken(client);
    if (!token) {
      throw new Error('UNAUTHORIZED');
    }

    const payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
      secret: this.authCfg.jwtAccessSecret,
      issuer: this.authCfg.jwtIssuer,
      audience: this.authCfg.jwtAudience,
    });

    if (!payload?.sub || !payload?.sid || payload.tokenType !== 'access') {
      throw new Error('UNAUTHORIZED');
    }

    const session = await this.prisma.userSession.findUnique({
      where: { id: payload.sid },
      select: {
        userId: true,
        status: true,
        expiresAt: true,
        user: {
          select: {
            deletedAt: true,
            accountStatus: true,
            role: { select: { code: true, isActive: true } },
          },
        },
      },
    });

    if (
      !session ||
      session.userId !== payload.sub ||
      session.status !== 'ACTIVE' ||
      session.expiresAt <= new Date() ||
      session.user.deletedAt !== null ||
      session.user.accountStatus !== 'ACTIVE' ||
      !session.user.role.isActive ||
      (session.user.role.code !== 'STUDENT' &&
        session.user.role.code !== 'COUNSELOR' &&
        session.user.role.code !== 'ADMIN')
    ) {
      throw new Error('UNAUTHORIZED');
    }

    return {
      userId: payload.sub,
      sessionId: payload.sid,
      role: session.user.role.code,
    };
  }

  async handleConnection(client: Socket): Promise<void> {
    let auth = this.getSocketAuth(client);
    if (!auth.userId || !auth.sessionId || !auth.role) {
      try {
        auth = await this.authenticateSocket(client);
        this.setSocketAuth(client, auth as Required<AuthenticatedSocketData>);
      } catch {
        client.disconnect(true);
        return;
      }
    }

    const userId = auth.userId!;
    const sessionId = auth.sessionId!;

    await client.join(`user:${userId}`);
    const { becameOnline } = await this.presenceService.registerSocket(
      userId,
      sessionId,
      client.id,
    );

    if (becameOnline) {
      await this.broadcastPresenceToPeers(userId, true);
    }
    await this.syncPeerPresenceToClient(userId, client);

    // Check if user has an active call (e.g., reconnect / page reload)
    const activeCallId =
      await this.callStateService.getActiveCallIdForUser(userId);
    if (activeCallId) {
      const state = await this.callStateService.getCallState(activeCallId);
      if (state && !TERMINAL_CALL_STATUSES.has(state.status)) {
        await this.cancelJob(`disconnect-grace--${activeCallId}--${userId}`);
        const refreshedState =
          (await this.callStateService.refreshParticipantSocketId(
            activeCallId,
            userId,
            client.id,
          )) ?? state;
        client.emit('call:state-sync', refreshedState);
      }
    }

    this.logger.debug(`Socket connected: ${client.id} (user=${userId})`);
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return;

    const { isOnlineNow, becameOffline } =
      await this.presenceService.unregisterSocket(userId, client.id);

    if (becameOffline) {
      await this.broadcastPresenceToPeers(userId, false);
    }
    await this.broadcastMessagesPresenceToPeers(userId);

    const activeCallId =
      await this.callStateService.getActiveCallIdForUser(userId);
    if (activeCallId) {
      const call = await this.callStateService.getCallState(activeCallId);
      if (call && !TERMINAL_CALL_STATUSES.has(call.status)) {
        // If receiver goes completely offline while ringing, cancel immediately
        if (
          call.status === 'RINGING' &&
          call.receiverUserId === userId &&
          !isOnlineNow
        ) {
          await this.terminateCall({
            callId: call.callId,
            nextStatus: 'CANCELLED',
            endedByUserId: userId,
            terminationReason: 'RECEIVER_OFFLINE',
            message: 'The receiver went offline.',
          });
          return;
        }

        const isParticipatingSocket =
          (call.callerUserId === userId && call.callerSocketId === client.id) ||
          (call.receiverUserId === userId &&
            (call.receiverSocketId === client.id || !isOnlineNow));

        if (isParticipatingSocket) {
          // Give a configurable grace window for temporary network drops / page refreshes
          const transitioned = await this.callStateService.transitionCallState({
            callId: call.callId,
            nextStatus: 'RECONNECTING',
            expectedStatuses: ['ACCEPTED', 'CONNECTING', 'CONNECTED'],
          });

          if (transitioned.ok && transitioned.state) {
            const peerId =
              call.callerUserId === userId
                ? call.receiverUserId
                : call.callerUserId;
            this.server.to(`user:${peerId}`).emit('call:reconnecting', {
              callId: call.callId,
              disconnectedUserId: userId,
            });
          }

          await this.scheduleJob(
            'disconnect-grace',
            `disconnect-grace--${call.callId}--${userId}`,
            { callId: call.callId, userId },
            this.rtcCfg.callReconnectGraceSeconds * 1000,
          );
        }
      }
    }

    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  private async syncPeerPresenceToClient(
    userId: string,
    client: Socket,
  ): Promise<void> {
    try {
      const peers = await this.callStateService.getAuthorizedPeers(userId);
      await Promise.all(
        peers.map(async (peerId) => {
          const [online, msgState] = await Promise.all([
            this.presenceService.isUserOnline(peerId),
            this.presenceService.getMessagesPresenceState(peerId),
          ]);
          client.emit(online ? 'presence:online' : 'presence:offline', {
            userId: peerId,
            online,
          });
          client.emit('messages:peer-status', {
            userId: peerId,
            inMessagesPage: online && msgState.inMessagesPage,
            peerUserIds: online ? msgState.peerUserIds : [],
          });
        }),
      );
    } catch {
      // ignore non-critical sync error
    }
  }

  private async broadcastPresenceToPeers(
    userId: string,
    online: boolean,
  ): Promise<void> {
    if (!this.server) return;
    try {
      const peers = await this.callStateService.getAuthorizedPeers(userId);
      const event = online ? 'presence:online' : 'presence:offline';
      for (const peerId of peers) {
        this.server.to(`user:${peerId}`).emit(event, { userId, online });
      }
    } catch {
      // ignore non-critical broadcast error
    }
  }

  private async broadcastMessagesPresenceToPeers(
    userId: string,
  ): Promise<void> {
    if (!this.server) return;
    try {
      const [peers, state, online] = await Promise.all([
        this.callStateService.getAuthorizedPeers(userId),
        this.presenceService.getMessagesPresenceState(userId),
        this.presenceService.isUserOnline(userId),
      ]);
      const payload = {
        userId,
        inMessagesPage: online && state.inMessagesPage,
        peerUserIds: online ? state.peerUserIds : [],
      };
      for (const peerId of peers) {
        this.server.to(`user:${peerId}`).emit('messages:peer-status', payload);
      }
    } catch {
      // ignore non-critical broadcast error
    }
  }

  async handleSessionRevoked(userId: string, sessionId: string): Promise<void> {
    const { removedSocketIds, remainingCount } =
      await this.presenceService.removeSessionSockets(userId, sessionId);

    if (this.server && removedSocketIds.length > 0) {
      for (const sid of removedSocketIds) {
        this.server.in(sid).disconnectSockets(true);
      }
    }

    if (remainingCount === 0) {
      await this.broadcastPresenceToPeers(userId, false);
      await this.broadcastMessagesPresenceToPeers(userId);
      const activeCallId =
        await this.callStateService.getActiveCallIdForUser(userId);
      if (activeCallId) {
        await this.terminateCall({
          callId: activeCallId,
          nextStatus: 'DISCONNECTED',
          endedByUserId: userId,
          terminationReason: 'SESSION_REVOKED',
          message: 'Call ended because the participant signed out.',
        });
      }
    }
  }

  async handleUserLoggedOutAll(userId: string): Promise<void> {
    const removedSocketIds =
      await this.presenceService.removeAllUserSockets(userId);

    if (this.server && removedSocketIds.length > 0) {
      for (const sid of removedSocketIds) {
        this.server.in(sid).disconnectSockets(true);
      }
    }

    await this.broadcastPresenceToPeers(userId, false);
    await this.broadcastMessagesPresenceToPeers(userId);
    const activeCallId =
      await this.callStateService.getActiveCallIdForUser(userId);
    if (activeCallId) {
      await this.terminateCall({
        callId: activeCallId,
        nextStatus: 'DISCONNECTED',
        endedByUserId: userId,
        terminationReason: 'LOGGED_OUT',
        message: 'Call ended because the participant signed out.',
      });
    }
  }

  async isParticipantOnline(userId: string): Promise<boolean> {
    return this.presenceService.isUserOnline(userId);
  }

  emitNewMessage(
    recipientUserId: string,
    payload: RealtimeMessagePayload,
  ): void {
    if (!this.server) return;
    this.server.to(`user:${recipientUserId}`).emit('message:new', payload);
  }

  emitMessageDeleted(
    recipientUserIds: string[],
    payload: RealtimeMessageDeletedPayload,
  ): void {
    if (!this.server) return;
    for (const uid of new Set(recipientUserIds)) {
      this.server.to(`user:${uid}`).emit('message:deleted', payload);
    }
  }

  emitAdminCounselorMessage(
    recipientUserId: string,
    payload: RealtimeMessagePayload & {
      adminUserId: string;
      counselorUserId: string;
    },
  ): void {
    if (!this.server) return;
    this.server
      .to(`user:${recipientUserId}`)
      .emit('admin-message:new', payload);
  }

  emitAdminCounselorMessageDeleted(
    recipientUserIds: string[],
    payload: {
      id: string;
      scope: 'me' | 'everyone';
      adminUserId: string;
      counselorUserId: string;
    },
  ): void {
    if (!this.server) return;
    for (const uid of new Set(recipientUserIds)) {
      this.server.to(`user:${uid}`).emit('admin-message:deleted', payload);
    }
  }

  emitQuotaUpdated(quota: CommunicationQuotaSnapshot): void {
    if (!this.server) return;
    this.server.to(`user:${quota.studentUserId}`).emit('quota:updated', quota);
    this.server
      .to(`user:${quota.counselorUserId}`)
      .emit('quota:updated', quota);
  }

  private async scheduleJob(
    name:
      | 'ring-timeout'
      | 'media-connect-timeout'
      | 'disconnect-grace'
      | 'quota-exhausted',
    jobId: string,
    data: CallLifecycleJobPayload,
    delayMs: number,
  ): Promise<void> {
    try {
      await this.callQueue.add(name, data, {
        jobId,
        delay: delayMs,
        removeOnComplete: true,
        removeOnFail: true,
      });
    } catch (err) {
      this.logger.warn(
        `Failed to schedule ${name} (${jobId}): ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }

  private async cancelJob(jobId: string): Promise<void> {
    try {
      const job = await this.callQueue.getJob(jobId);
      if (job) {
        await job.remove();
      }
    } catch {
      // ignore if already executed or removed
    }
  }

  private async checkInitiateRateLimit(userId: string): Promise<boolean> {
    try {
      const client = this.redisService.getClient();
      const key = this.redisService.buildKey('call:ratelimit', userId);
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, INITIATE_RATE_LIMIT_WINDOW_SEC);
      }
      return count <= INITIATE_RATE_LIMIT_MAX;
    } catch {
      return true;
    }
  }

  private emitCallTimelineUpdate(state: DistributedCallState): void {
    if (!this.server) return;
    this.server.to(`user:${state.callerUserId}`).emit('call:history-updated', {
      assignmentId: state.assignmentId,
      callId: state.callId,
    });
    this.server
      .to(`user:${state.receiverUserId}`)
      .emit('call:history-updated', {
        assignmentId: state.assignmentId,
        callId: state.callId,
      });
  }

  private async terminateCall(params: {
    callId: string;
    nextStatus:
      'DECLINED' | 'CANCELLED' | 'MISSED' | 'ENDED' | 'FAILED' | 'DISCONNECTED';
    expectedStatuses?: Array<
      | 'INITIATED'
      | 'RINGING'
      | 'ACCEPTED'
      | 'CONNECTING'
      | 'CONNECTED'
      | 'RECONNECTING'
    >;
    endedByUserId: string | null;
    terminationReason: string;
    message?: string;
    emitTimeoutEvent?: boolean;
    emitFailedEvent?: boolean;
  }): Promise<CallAckResponse> {
    const res = await this.callStateService.transitionCallState({
      callId: params.callId,
      nextStatus: params.nextStatus,
      expectedStatuses: params.expectedStatuses,
      endedByUserId: params.endedByUserId,
      terminationReason: params.terminationReason,
    });

    if (!res.ok || !res.state) {
      return {
        ok: false,
        code: 'NOT_FOUND',
        message: 'Call is already ended.',
      };
    }

    const state = res.state;
    await Promise.all([
      this.cancelJob(`ring-timeout--${state.callId}`),
      this.cancelJob(`media-connect-timeout--${state.callId}`),
      this.cancelJob(`quota-exhausted--${state.callId}`),
      this.cancelJob(
        `disconnect-grace--${state.callId}--${state.callerUserId}`,
      ),
      this.cancelJob(
        `disconnect-grace--${state.callId}--${state.receiverUserId}`,
      ),
    ]);

    if (state.connectedAt && state.endedAt && this.quotaService) {
      const durationSeconds = Math.max(
        1,
        Math.round(
          (new Date(state.endedAt).getTime() -
            new Date(state.connectedAt).getTime()) /
            1000,
        ),
      );
      const updatedQuota = await this.quotaService.consumeSeconds(
        state.assignmentId,
        durationSeconds,
      );
      if (updatedQuota) {
        this.emitQuotaUpdated(updatedQuota);
      }
    }

    const payload = {
      callId: state.callId,
      status: state.status,
      reason: params.terminationReason,
      endedByUserId: params.endedByUserId,
      message: params.message,
      state,
    };

    if (params.emitTimeoutEvent) {
      this.server
        .to(`user:${state.callerUserId}`)
        .emit('call:timeout', payload);
      this.server
        .to(`user:${state.receiverUserId}`)
        .emit('call:timeout', payload);
    }

    if (params.emitFailedEvent) {
      this.server.to(`user:${state.callerUserId}`).emit('call:failed', payload);
      this.server
        .to(`user:${state.receiverUserId}`)
        .emit('call:failed', payload);
    }

    this.server.to(`user:${state.callerUserId}`).emit('call:ended', payload);
    this.server.to(`user:${state.receiverUserId}`).emit('call:ended', payload);
    this.emitCallTimelineUpdate(state);

    return { ok: true, callId: state.callId, status: state.status };
  }

  async handleRingTimeout(callId: string): Promise<void> {
    await this.terminateCall({
      callId,
      nextStatus: 'MISSED',
      expectedStatuses: ['RINGING'],
      endedByUserId: null,
      terminationReason: 'RING_TIMEOUT',
      message: 'No answer. Please try again.',
      emitTimeoutEvent: true,
    });
  }

  async handleMediaConnectTimeout(callId: string): Promise<void> {
    await this.terminateCall({
      callId,
      nextStatus: 'FAILED',
      expectedStatuses: ['ACCEPTED', 'CONNECTING'],
      endedByUserId: null,
      terminationReason: 'MEDIA_CONNECT_TIMEOUT',
      message: 'Unable to establish a connection.',
      emitFailedEvent: true,
    });
  }

  async handleDisconnectGraceExpired(
    callId: string,
    disconnectedUserId: string,
  ): Promise<void> {
    const stillOnline =
      await this.presenceService.isUserOnline(disconnectedUserId);
    if (stillOnline) return;

    await this.terminateCall({
      callId,
      nextStatus: 'DISCONNECTED',
      expectedStatuses: [
        'RINGING',
        'ACCEPTED',
        'CONNECTING',
        'CONNECTED',
        'RECONNECTING',
      ],
      endedByUserId: disconnectedUserId,
      terminationReason: 'NETWORK_DISCONNECT',
      message: 'Call disconnected.',
    });
  }

  async handleQuotaExhausted(callId: string): Promise<void> {
    const existing = await this.callStateService.getCallState(callId);
    if (!existing) return;

    await this.terminateCall({
      callId,
      nextStatus: 'ENDED',
      expectedStatuses: ['ACCEPTED', 'CONNECTING', 'CONNECTED', 'RECONNECTING'],
      endedByUserId: null,
      terminationReason: 'QUOTA_EXCEEDED',
      message: 'Your free time is up. Please take a subscription to continue.',
    });

    const quota = await this.quotaService?.getQuotaByAssignmentId(
      existing.assignmentId,
    );
    if (this.server) {
      const payload = {
        callId,
        quota,
        message:
          'Your free time is up. Please take a subscription to continue.',
      };
      this.server
        .to(`user:${existing.callerUserId}`)
        .emit('call:quota-exceeded', payload);
      this.server
        .to(`user:${existing.receiverUserId}`)
        .emit('call:quota-exceeded', payload);
    }
  }

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @SubscribeMessage('presence:heartbeat')
  async handlePresenceHeartbeat(
    @ConnectedSocket() client: Socket,
  ): Promise<{ ok: boolean }> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false };
    await this.presenceService.heartbeat(userId, client.id);
    return { ok: true };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('messages:enter')
  async handleMessagesEnter(
    @ConnectedSocket() client: Socket,
    @MessageBody() body?: { peerUserId?: string | null },
  ): Promise<{ ok: boolean }> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false };
    await this.presenceService.setMessagesPresence(
      userId,
      client.id,
      true,
      body?.peerUserId ?? null,
    );
    await this.broadcastMessagesPresenceToPeers(userId);
    return { ok: true };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('messages:leave')
  async handleMessagesLeave(
    @ConnectedSocket() client: Socket,
  ): Promise<{ ok: boolean }> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false };
    await this.presenceService.setMessagesPresence(userId, client.id, false);
    await this.broadcastMessagesPresenceToPeers(userId);
    return { ok: true };
  }

  @Throttle({ default: { limit: 12, ttl: 60000 } })
  @SubscribeMessage('call:initiate')
  async handleCallInitiate(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallInitiateDto,
  ): Promise<CallAckResponse> {
    const { userId: callerUserId, role: callerRole } =
      this.getSocketAuth(client);
    if (!callerUserId || !callerRole || callerRole === 'ADMIN') {
      return {
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'Session expired. Please sign in again.',
      };
    }

    if (callerUserId === dto.targetUserId) {
      return {
        ok: false,
        code: 'INVALID_TARGET',
        message: 'You cannot call yourself.',
      };
    }

    const withinLimit = await this.checkInitiateRateLimit(callerUserId);
    if (!withinLimit) {
      return {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many call attempts. Please wait a moment.',
      };
    }

    const assignment = await this.callStateService.verifyAuthorizedPair(
      callerUserId,
      dto.targetUserId,
    );
    if (!assignment) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'You are not authorized to call this participant.',
      };
    }

    if (this.quotaService) {
      const quota = await this.quotaService.getQuotaByAssignmentId(
        assignment.id,
      );
      if (quota && quota.remainingSeconds <= 0) {
        const message =
          'Your free time is up. Please take a subscription to continue.';
        client.emit('call:quota-exceeded', { quota, message });
        return { ok: false, code: 'QUOTA_EXCEEDED', message };
      }
    }

    const receiverOnline = await this.presenceService.isUserOnline(
      dto.targetUserId,
    );
    if (!receiverOnline) {
      const message =
        'The user is currently offline. Please try again when they are available.';
      client.emit('call:unavailable', {
        targetUserId: dto.targetUserId,
        callType: dto.callType,
        message,
      });
      return { ok: false, code: 'OFFLINE', message };
    }

    const callId = randomUUID();
    const lockResult = await this.callStateService.reserveParticipants(
      callerUserId,
      dto.targetUserId,
      callId,
    );

    if (lockResult === 'CALLER_BUSY') {
      const message = 'You are already in another call.';
      client.emit('call:busy', { message });
      return { ok: false, code: 'CALLER_BUSY', message };
    }

    if (lockResult === 'RECEIVER_BUSY') {
      const message = 'The user is currently on another call.';
      client.emit('call:busy', {
        targetUserId: dto.targetUserId,
        callType: dto.callType,
        message,
      });
      return { ok: false, code: 'RECEIVER_BUSY', message };
    }

    const ringTimeoutMs = this.rtcCfg.callRingTimeoutSeconds * 1000;
    const now = new Date();
    const ringExpiresAt = new Date(now.getTime() + ringTimeoutMs);

    const isStudentCaller = callerUserId === assignment.studentUserId;
    const callerName = isStudentCaller
      ? (assignment.student.userProfile?.fullName ?? 'Student')
      : (assignment.counselor.userProfile?.fullName ?? 'Counselor');
    const receiverName = isStudentCaller
      ? (assignment.counselor.userProfile?.fullName ?? 'Counselor')
      : (assignment.student.userProfile?.fullName ?? 'Student');

    const initialState: DistributedCallState = {
      callId,
      assignmentId: assignment.id,
      studentUserId: assignment.studentUserId,
      counselorUserId: assignment.counselorUserId,
      callerUserId,
      receiverUserId: dto.targetUserId,
      callerName,
      callerRole: isStudentCaller ? 'STUDENT' : 'COUNSELOR',
      callerAvatarUrl: isStudentCaller
        ? (assignment.student.userProfile?.profileImageUrl ?? null)
        : (assignment.counselor.userProfile?.profileImageUrl ?? null),
      receiverName,
      receiverRole: isStudentCaller ? 'COUNSELOR' : 'STUDENT',
      receiverAvatarUrl: isStudentCaller
        ? (assignment.counselor.userProfile?.profileImageUrl ?? null)
        : (assignment.student.userProfile?.profileImageUrl ?? null),
      callerSocketId: client.id,
      receiverSocketId: null,
      callType: dto.callType,
      status: 'RINGING',
      initiatedAt: now.toISOString(),
      ringingAt: now.toISOString(),
      ringExpiresAt: ringExpiresAt.toISOString(),
      acceptedAt: null,
      connectedAt: null,
      endedAt: null,
      endedByUserId: null,
      terminationReason: null,
    };

    try {
      await this.callStateService.createCallSession(initialState);
    } catch (err) {
      await this.callStateService.releaseParticipants(
        callerUserId,
        dto.targetUserId,
        callId,
      );
      this.logger.error(
        `Failed to create CallSession ${callId}: ${err instanceof Error ? err.message : 'unknown'}`,
      );
      return {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Unable to initiate call. Please try again.',
      };
    }

    await this.scheduleJob(
      'ring-timeout',
      `ring-timeout--${callId}`,
      { callId },
      ringTimeoutMs,
    );

    client.emit('call:ringing', initialState);
    this.server
      .to(`user:${dto.targetUserId}`)
      .emit('call:incoming', initialState);

    this.logger.log(
      `Call initiated: ${callId} (${callerUserId} -> ${dto.targetUserId}, ${dto.callType})`,
    );

    return {
      ok: true,
      callId,
      status: 'RINGING',
      ringExpiresAt: initialState.ringExpiresAt ?? undefined,
    };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:accept')
  async handleCallAccept(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIdDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (!existing || existing.receiverUserId !== userId) {
      return {
        ok: false,
        code: 'FORBIDDEN',
        message: 'You are not authorized to accept this call.',
      };
    }

    if (this.quotaService) {
      const quota = await this.quotaService.getQuotaByAssignmentId(
        existing.assignmentId,
      );
      if (quota && quota.remainingSeconds <= 0) {
        const message =
          'Your free time is up. Please take a subscription to continue.';
        client.emit('call:quota-exceeded', { quota, message });
        return { ok: false, code: 'QUOTA_EXCEEDED', message };
      }
    }

    const res = await this.callStateService.transitionCallState({
      callId: dto.callId,
      nextStatus: 'ACCEPTED',
      expectedStatuses: ['RINGING'],
      receiverSocketId: client.id,
    });

    if (!res.ok || !res.state) {
      if (res.reason === 'EXPIRED') {
        await this.handleRingTimeout(dto.callId);
        return {
          ok: false,
          code: 'EXPIRED',
          message: 'This call has already expired.',
        };
      }
      return {
        ok: false,
        code: 'NOT_ACTIVE',
        message: 'Call is no longer active.',
      };
    }

    await this.cancelJob(`ring-timeout--${dto.callId}`);
    await this.scheduleJob(
      'media-connect-timeout',
      `media-connect-timeout--${dto.callId}`,
      { callId: dto.callId },
      this.rtcCfg.callMediaConnectTimeoutSeconds * 1000,
    );

    const state = res.state;

    // Notify caller socket and accepting receiver socket
    this.server.to(state.callerSocketId).emit('call:accept', state);
    client.emit('call:accept', state);

    // Dismiss incoming modal on all other tabs/devices of the receiver
    this.server
      .to(`user:${state.receiverUserId}`)
      .except(client.id)
      .emit('call:state-sync', {
        ...state,
        dismissOtherTabs: true,
      });

    return { ok: true, callId: state.callId, status: state.status };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:reject')
  async handleCallReject(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIdDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (!existing || existing.receiverUserId !== userId) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    return this.terminateCall({
      callId: dto.callId,
      nextStatus: 'DECLINED',
      expectedStatuses: ['RINGING'],
      endedByUserId: userId,
      terminationReason: 'DECLINED',
      message: 'Call was declined.',
    });
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:cancel')
  async handleCallCancel(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIdDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (!existing || existing.callerUserId !== userId) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    return this.terminateCall({
      callId: dto.callId,
      nextStatus: 'CANCELLED',
      expectedStatuses: ['INITIATED', 'RINGING'],
      endedByUserId: userId,
      terminationReason: 'CANCELLED',
      message: 'Call was cancelled.',
    });
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:connecting')
  async handleCallConnecting(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIdDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (
      !existing ||
      (existing.callerUserId !== userId && existing.receiverUserId !== userId)
    ) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    const res = await this.callStateService.transitionCallState({
      callId: dto.callId,
      nextStatus: 'CONNECTING',
      expectedStatuses: ['ACCEPTED'],
    });

    if (res.ok && res.state) {
      this.server
        .to(res.state.callerSocketId)
        .emit('call:connecting', res.state);
      if (res.state.receiverSocketId) {
        this.server
          .to(res.state.receiverSocketId)
          .emit('call:connecting', res.state);
      }
      return { ok: true, callId: dto.callId, status: 'CONNECTING' };
    }
    return { ok: true, callId: dto.callId, status: existing.status };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:connected')
  async handleCallConnected(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIdDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (
      !existing ||
      (existing.callerUserId !== userId && existing.receiverUserId !== userId)
    ) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    await Promise.all([
      this.cancelJob(`media-connect-timeout--${dto.callId}`),
      this.cancelJob(
        `disconnect-grace--${dto.callId}--${existing.callerUserId}`,
      ),
      this.cancelJob(
        `disconnect-grace--${dto.callId}--${existing.receiverUserId}`,
      ),
    ]);

    const res = await this.callStateService.transitionCallState({
      callId: dto.callId,
      nextStatus: 'CONNECTED',
      expectedStatuses: ['ACCEPTED', 'CONNECTING', 'RECONNECTING'],
      callerSocketId: existing.callerUserId === userId ? client.id : undefined,
      receiverSocketId:
        existing.receiverUserId === userId ? client.id : undefined,
    });

    const state = res.state ?? existing;
    if (res.ok && res.state) {
      this.server.to(state.callerSocketId).emit('call:connected', state);
      if (state.receiverSocketId) {
        this.server.to(state.receiverSocketId).emit('call:connected', state);
      }
      if (this.quotaService) {
        const quota = await this.quotaService.getQuotaByAssignmentId(
          state.assignmentId,
        );
        if (quota) {
          if (quota.remainingSeconds <= 0) {
            await this.handleQuotaExhausted(state.callId);
          } else {
            await this.scheduleJob(
              'quota-exhausted',
              `quota-exhausted--${state.callId}`,
              { callId: state.callId },
              quota.remainingSeconds * 1000,
            );
          }
        }
      }
    }
    return { ok: true, callId: state.callId, status: state.status };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:reconnecting')
  async handleCallReconnecting(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIdDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (
      !existing ||
      (existing.callerUserId !== userId && existing.receiverUserId !== userId)
    ) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    const res = await this.callStateService.transitionCallState({
      callId: dto.callId,
      nextStatus: 'RECONNECTING',
      expectedStatuses: ['CONNECTED'],
    });

    if (res.ok && res.state) {
      const peerId =
        res.state.callerUserId === userId
          ? res.state.receiverUserId
          : res.state.callerUserId;
      this.server.to(`user:${peerId}`).emit('call:reconnecting', res.state);
      return { ok: true, callId: dto.callId, status: 'RECONNECTING' };
    }
    return { ok: false, code: 'INVALID_TRANSITION' };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:offer')
  async handleCallOffer(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallOfferDto,
  ): Promise<CallAckResponse> {
    return this.relayWebRtcSignal(client, dto.callId, 'call:offer', {
      callId: dto.callId,
      sdp: dto.sdp,
    });
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:answer')
  async handleCallAnswer(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallAnswerDto,
  ): Promise<CallAckResponse> {
    return this.relayWebRtcSignal(client, dto.callId, 'call:answer', {
      callId: dto.callId,
      sdp: dto.sdp,
    });
  }

  @Throttle({ default: { limit: 300, ttl: 60000 } })
  @SubscribeMessage('call:ice-candidate')
  async handleCallIceCandidate(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallIceCandidateDto,
  ): Promise<CallAckResponse> {
    return this.relayWebRtcSignal(client, dto.callId, 'call:ice-candidate', {
      callId: dto.callId,
      candidate: dto.candidate,
    });
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:media-state')
  async handleCallMediaState(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallMediaStateDto,
  ): Promise<CallAckResponse> {
    return this.relayWebRtcSignal(client, dto.callId, 'call:media-state', {
      callId: dto.callId,
      muted: dto.muted,
      cameraOff: dto.cameraOff,
    });
  }

  private async relayWebRtcSignal(
    client: Socket,
    callId: string,
    event: string,
    payload: Record<string, unknown>,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const call = await this.callStateService.getCallState(callId);
    if (
      !call ||
      TERMINAL_CALL_STATUSES.has(call.status) ||
      (call.callerUserId !== userId && call.receiverUserId !== userId)
    ) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    const peerSocketId =
      call.callerUserId === userId
        ? call.receiverSocketId
        : call.callerSocketId;
    const peerUserId =
      call.callerUserId === userId ? call.receiverUserId : call.callerUserId;

    const target = peerSocketId ?? `user:${peerUserId}`;
    this.server.to(target).emit(event, {
      ...payload,
      fromUserId: userId,
    });

    return { ok: true, callId };
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:end')
  async handleCallEnd(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallTerminateDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (
      !existing ||
      (existing.callerUserId !== userId && existing.receiverUserId !== userId)
    ) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    if (existing.status === 'RINGING' || existing.status === 'INITIATED') {
      return this.terminateCall({
        callId: dto.callId,
        nextStatus: existing.callerUserId === userId ? 'CANCELLED' : 'DECLINED',
        endedByUserId: userId,
        terminationReason:
          existing.callerUserId === userId ? 'CANCELLED' : 'DECLINED',
        message:
          existing.callerUserId === userId
            ? 'Call was cancelled.'
            : 'Call was declined.',
      });
    }

    return this.terminateCall({
      callId: dto.callId,
      nextStatus: 'ENDED',
      endedByUserId: userId,
      terminationReason: dto.reason ?? 'ENDED_BY_PARTICIPANT',
      message: 'Call ended.',
    });
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:failed')
  async handleCallFailed(
    @ConnectedSocket() client: Socket,
    @MessageBody() dto: CallTerminateDto,
  ): Promise<CallAckResponse> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { ok: false, code: 'UNAUTHORIZED' };

    const existing = await this.callStateService.getCallState(dto.callId);
    if (
      !existing ||
      (existing.callerUserId !== userId && existing.receiverUserId !== userId)
    ) {
      return { ok: false, code: 'FORBIDDEN' };
    }

    return this.terminateCall({
      callId: dto.callId,
      nextStatus: 'FAILED',
      endedByUserId: userId,
      terminationReason: dto.reason ?? 'MEDIA_FAILED',
      message: 'Unable to establish a connection.',
      emitFailedEvent: true,
    });
  }

  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @SubscribeMessage('call:state-sync')
  async handleCallStateSync(
    @ConnectedSocket() client: Socket,
  ): Promise<{ activeCall: DistributedCallState | null }> {
    const { userId } = this.getSocketAuth(client);
    if (!userId) return { activeCall: null };

    const activeCallId =
      await this.callStateService.getActiveCallIdForUser(userId);
    if (!activeCallId) {
      return { activeCall: null };
    }

    const state = await this.callStateService.getCallState(activeCallId);
    if (!state || TERMINAL_CALL_STATUSES.has(state.status)) {
      return { activeCall: null };
    }

    await this.cancelJob(`disconnect-grace:${activeCallId}:${userId}`);
    const refreshedState =
      (await this.callStateService.refreshParticipantSocketId(
        activeCallId,
        userId,
        client.id,
      )) ?? state;
    return { activeCall: refreshedState };
  }
}
