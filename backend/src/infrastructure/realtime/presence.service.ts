import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';

export interface SocketPresenceMeta {
  sessionId: string;
  connectedAt: number;
  lastHeartbeatAt: number;
}

export interface MessagesPagePresenceMeta {
  peerUserId: string | null;
  updatedAt: number;
}

const USER_SOCKETS_TTL_SECONDS = 120;
const SOCKET_STALE_MS = 90_000;

@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);

  constructor(private readonly redisService: RedisService) {}

  private userSocketsKey(userId: string): string {
    return this.redisService.buildKey('presence:user', `${userId}:sockets`);
  }

  private socketMetaKey(socketId: string): string {
    return this.redisService.buildKey('presence:socket', socketId);
  }

  private userMessagesPageKey(userId: string): string {
    return this.redisService.buildKey('presence:messages', `${userId}:sockets`);
  }

  private async pruneAndListMessagesSockets(
    userId: string,
  ): Promise<Record<string, MessagesPagePresenceMeta>> {
    const client = this.redisService.getClient();
    const key = this.userMessagesPageKey(userId);
    const rawMap = await client.hgetall(key);
    const now = Date.now();
    const active: Record<string, MessagesPagePresenceMeta> = {};
    const staleSocketIds: string[] = [];

    for (const [socketId, raw] of Object.entries(rawMap)) {
      try {
        const parsed = JSON.parse(raw) as MessagesPagePresenceMeta;
        if (
          parsed &&
          typeof parsed.updatedAt === 'number' &&
          now - parsed.updatedAt <= SOCKET_STALE_MS
        ) {
          active[socketId] = parsed;
        } else {
          staleSocketIds.push(socketId);
        }
      } catch {
        staleSocketIds.push(socketId);
      }
    }

    if (staleSocketIds.length > 0) {
      await client.hdel(key, ...staleSocketIds);
    }

    return active;
  }

  private async pruneAndListSockets(
    userId: string,
  ): Promise<Record<string, SocketPresenceMeta>> {
    const client = this.redisService.getClient();
    const key = this.userSocketsKey(userId);
    const rawMap = await client.hgetall(key);
    const now = Date.now();
    const active: Record<string, SocketPresenceMeta> = {};
    const staleSocketIds: string[] = [];

    for (const [socketId, raw] of Object.entries(rawMap)) {
      try {
        const parsed = JSON.parse(raw) as SocketPresenceMeta;
        if (
          parsed &&
          typeof parsed.lastHeartbeatAt === 'number' &&
          now - parsed.lastHeartbeatAt <= SOCKET_STALE_MS
        ) {
          active[socketId] = parsed;
        } else {
          staleSocketIds.push(socketId);
        }
      } catch {
        staleSocketIds.push(socketId);
      }
    }

    if (staleSocketIds.length > 0) {
      await client.hdel(key, ...staleSocketIds);
      await Promise.all(
        staleSocketIds.map((sid) => client.del(this.socketMetaKey(sid))),
      );
    }

    return active;
  }

  async registerSocket(
    userId: string,
    sessionId: string,
    socketId: string,
  ): Promise<{ isOnlineNow: boolean; becameOnline: boolean }> {
    try {
      const client = this.redisService.getClient();
      const existing = await this.pruneAndListSockets(userId);
      const wasOnline = Object.keys(existing).length > 0;

      const now = Date.now();
      const meta: SocketPresenceMeta = {
        sessionId,
        connectedAt: now,
        lastHeartbeatAt: now,
      };

      const userKey = this.userSocketsKey(userId);
      const sockKey = this.socketMetaKey(socketId);

      await client
        .multi()
        .hset(userKey, socketId, JSON.stringify(meta))
        .expire(userKey, USER_SOCKETS_TTL_SECONDS)
        .set(
          sockKey,
          JSON.stringify({ userId, sessionId }),
          'EX',
          USER_SOCKETS_TTL_SECONDS,
        )
        .exec();

      return { isOnlineNow: true, becameOnline: !wasOnline };
    } catch (err) {
      this.logger.warn(
        `Redis registerSocket failed for ${userId}: ${err instanceof Error ? err.message : 'unknown'}`,
      );
      return { isOnlineNow: true, becameOnline: true };
    }
  }

  async heartbeat(userId: string, socketId: string): Promise<void> {
    try {
      const client = this.redisService.getClient();
      const userKey = this.userSocketsKey(userId);
      const sockKey = this.socketMetaKey(socketId);
      const raw = await client.hget(userKey, socketId);
      const now = Date.now();

      let meta: SocketPresenceMeta;
      if (raw) {
        const parsed = JSON.parse(raw) as SocketPresenceMeta;
        meta = { ...parsed, lastHeartbeatAt: now };
      } else {
        meta = {
          sessionId: 'unknown',
          connectedAt: now,
          lastHeartbeatAt: now,
        };
      }

      await client
        .multi()
        .hset(userKey, socketId, JSON.stringify(meta))
        .expire(userKey, USER_SOCKETS_TTL_SECONDS)
        .expire(sockKey, USER_SOCKETS_TTL_SECONDS)
        .exec();

      await this.refreshMessagesHeartbeat(userId, socketId);
    } catch {
      // ignore transient heartbeat failure
    }
  }

  async refreshMessagesHeartbeat(
    userId: string,
    socketId: string,
  ): Promise<void> {
    try {
      const client = this.redisService.getClient();
      const msgKey = this.userMessagesPageKey(userId);
      const raw = await client.hget(msgKey, socketId);
      if (!raw) return;
      const parsed = JSON.parse(raw) as MessagesPagePresenceMeta;
      const updated: MessagesPagePresenceMeta = {
        peerUserId: parsed?.peerUserId ?? null,
        updatedAt: Date.now(),
      };
      await client
        .multi()
        .hset(msgKey, socketId, JSON.stringify(updated))
        .expire(msgKey, USER_SOCKETS_TTL_SECONDS)
        .exec();
    } catch {
      // ignore
    }
  }

  async setMessagesPresence(
    userId: string,
    socketId: string,
    active: boolean,
    peerUserId?: string | null,
  ): Promise<{ inMessagesPageNow: boolean; peerUserIds: string[] }> {
    try {
      const client = this.redisService.getClient();
      const msgKey = this.userMessagesPageKey(userId);
      if (active) {
        const meta: MessagesPagePresenceMeta = {
          peerUserId: peerUserId ?? null,
          updatedAt: Date.now(),
        };
        await client
          .multi()
          .hset(msgKey, socketId, JSON.stringify(meta))
          .expire(msgKey, USER_SOCKETS_TTL_SECONDS)
          .exec();
      } else {
        await client.hdel(msgKey, socketId);
      }
      const remaining = await this.pruneAndListMessagesSockets(userId);
      const entries = Object.values(remaining);
      return {
        inMessagesPageNow: entries.length > 0,
        peerUserIds: entries
          .map((e) => e.peerUserId)
          .filter((id): id is string => Boolean(id)),
      };
    } catch {
      return { inMessagesPageNow: false, peerUserIds: [] };
    }
  }

  async getMessagesPresenceState(userId: string): Promise<{
    inMessagesPage: boolean;
    peerUserIds: string[];
  }> {
    try {
      const active = await this.pruneAndListMessagesSockets(userId);
      const entries = Object.values(active);
      return {
        inMessagesPage: entries.length > 0,
        peerUserIds: entries
          .map((e) => e.peerUserId)
          .filter((id): id is string => Boolean(id)),
      };
    } catch {
      return { inMessagesPage: false, peerUserIds: [] };
    }
  }

  async areBothInMessagesPage(
    studentUserId: string,
    counselorUserId: string,
  ): Promise<boolean> {
    try {
      const [studentOnline, counselorOnline, studentSockets, counselorSockets] =
        await Promise.all([
          this.isUserOnline(studentUserId),
          this.isUserOnline(counselorUserId),
          this.pruneAndListMessagesSockets(studentUserId),
          this.pruneAndListMessagesSockets(counselorUserId),
        ]);

      if (!studentOnline || !counselorOnline) return false;

      const studentMatch = Object.values(studentSockets).some(
        (m) => !m.peerUserId || m.peerUserId === counselorUserId,
      );
      const counselorMatch = Object.values(counselorSockets).some(
        (m) => !m.peerUserId || m.peerUserId === studentUserId,
      );

      return studentMatch && counselorMatch;
    } catch {
      return false;
    }
  }

  async unregisterSocket(
    userId: string,
    socketId: string,
  ): Promise<{ isOnlineNow: boolean; becameOffline: boolean }> {
    try {
      const client = this.redisService.getClient();
      const userKey = this.userSocketsKey(userId);
      const msgKey = this.userMessagesPageKey(userId);
      await client
        .multi()
        .hdel(userKey, socketId)
        .hdel(msgKey, socketId)
        .del(this.socketMetaKey(socketId))
        .exec();

      const remaining = await this.pruneAndListSockets(userId);
      const isOnlineNow = Object.keys(remaining).length > 0;
      return { isOnlineNow, becameOffline: !isOnlineNow };
    } catch {
      return { isOnlineNow: false, becameOffline: true };
    }
  }

  async isUserOnline(userId: string): Promise<boolean> {
    try {
      const active = await this.pruneAndListSockets(userId);
      return Object.keys(active).length > 0;
    } catch {
      return false;
    }
  }

  async removeSessionSockets(
    userId: string,
    sessionId: string,
  ): Promise<{ removedSocketIds: string[]; remainingCount: number }> {
    try {
      const client = this.redisService.getClient();
      const active = await this.pruneAndListSockets(userId);
      const toRemove = Object.entries(active)
        .filter(([, meta]) => meta.sessionId === sessionId)
        .map(([socketId]) => socketId);

      if (toRemove.length > 0) {
        const userKey = this.userSocketsKey(userId);
        const msgKey = this.userMessagesPageKey(userId);
        await client.hdel(userKey, ...toRemove);
        await client.hdel(msgKey, ...toRemove);
        await Promise.all(
          toRemove.map((sid) => client.del(this.socketMetaKey(sid))),
        );
      }

      const remainingCount = Object.keys(active).length - toRemove.length;
      return {
        removedSocketIds: toRemove,
        remainingCount: Math.max(0, remainingCount),
      };
    } catch {
      return { removedSocketIds: [], remainingCount: 0 };
    }
  }

  async removeAllUserSockets(userId: string): Promise<string[]> {
    try {
      const client = this.redisService.getClient();
      const active = await this.pruneAndListSockets(userId);
      const socketIds = Object.keys(active);
      await client.del(this.userSocketsKey(userId));
      await client.del(this.userMessagesPageKey(userId));
      if (socketIds.length > 0) {
        await Promise.all(
          socketIds.map((sid) => client.del(this.socketMetaKey(sid))),
        );
      }
      return socketIds;
    } catch {
      return [];
    }
  }
}
