import { Logger, type INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import type { Server, ServerOptions } from 'socket.io';
import { isOriginAllowed } from '../security/security.config';

export class CorsIoAdapter extends IoAdapter {
  private readonly adapterLogger = new Logger(CorsIoAdapter.name);
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private pubClient?: Redis;
  private subClient?: Redis;

  constructor(
    appOrHttpServer: INestApplicationContext,
    private readonly allowedOrigins: string[],
  ) {
    super(appOrHttpServer);
  }

  async connectToRedis(redisUrl: string): Promise<void> {
    try {
      const pubClient = new Redis(redisUrl, {
        maxRetriesPerRequest: null,
        lazyConnect: true,
      });
      const subClient = pubClient.duplicate({ lazyConnect: true });

      pubClient.on('error', (err) => {
        this.adapterLogger.warn(`Socket.IO Redis pub error: ${err.message}`);
      });
      subClient.on('error', (err) => {
        this.adapterLogger.warn(`Socket.IO Redis sub error: ${err.message}`);
      });

      await Promise.all([pubClient.connect(), subClient.connect()]);
      this.pubClient = pubClient;
      this.subClient = subClient;
      this.adapterConstructor = createAdapter(pubClient, subClient);
      this.adapterLogger.log('Socket.IO Redis adapter connected');
    } catch (err) {
      this.adapterLogger.warn(
        `Socket.IO Redis adapter unavailable (${err instanceof Error ? err.message : 'unknown'}); using in-memory adapter`,
      );
    }
  }

  async closeRedis(): Promise<void> {
    await Promise.allSettled([this.pubClient?.quit(), this.subClient?.quit()]);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const serverOptions: Partial<ServerOptions> = {
      ...options,
      cors: {
        origin: (origin, callback) => {
          if (isOriginAllowed(origin, this.allowedOrigins)) {
            callback(null, true);
            return;
          }
          callback(new Error('Origin not allowed by CORS policy'), false);
        },
        credentials: true,
      },
      pingInterval: 25000,
      pingTimeout: 20000,
    };
    const server = super.createIOServer(port, serverOptions as ServerOptions);
    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }
}
