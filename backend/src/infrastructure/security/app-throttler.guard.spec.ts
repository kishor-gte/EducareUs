import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import {
  ThrottlerException,
  ThrottlerModule,
  Throttle,
} from '@nestjs/throttler';
import { WsException } from '@nestjs/websockets';
import { AppThrottlerGuard } from './app-throttler.guard';

class ProbeGateway {
  @Throttle({ default: { limit: 2, ttl: 60000 } })
  handleHeartbeat() {
    return { ok: true };
  }

  @Throttle({ default: { limit: 300, ttl: 60000 } })
  handleIceCandidate() {
    return { ok: true };
  }
}

class ProbeController {
  handleGet() {
    return { ok: true };
  }
}

function createWsContext(
  handlerName: keyof ProbeGateway,
  userId?: string,
  clientId = 'sock-1',
): ExecutionContext {
  const client = {
    id: clientId,
    data: userId ? { userId, sessionId: 'sess-1', role: 'STUDENT' } : {},
    handshake: {
      address: '127.0.0.1',
      headers: { 'user-agent': 'Playwright' },
    },
  };
  const handler = Object.getOwnPropertyDescriptor(
    ProbeGateway.prototype,
    handlerName,
  )?.value as () => unknown;
  return {
    getType: () => 'ws',
    getClass: () => ProbeGateway,
    getHandler: () => handler,
    switchToWs: () => ({
      getClient: () => client,
      getData: () => ({}),
      getPattern: () => handlerName,
    }),
    switchToHttp: () => ({
      getRequest: () => undefined,
      getResponse: () => undefined,
      getNext: () => undefined,
    }),
    getArgs: () => [client],
    getArgByIndex: () => client,
    switchToRpc: () => ({}) as never,
  } as unknown as ExecutionContext;
}

function createHttpContext(ip = '127.0.0.1') {
  const headers: Record<string, string | number> = {};
  const req = {
    ip,
    headers: { 'user-agent': 'Jest' },
  };
  const res = {
    header: jest.fn((name: string, val: string | number) => {
      headers[name] = val;
    }),
  };
  const handler = Object.getOwnPropertyDescriptor(
    ProbeController.prototype,
    'handleGet',
  )?.value as () => unknown;
  const context = {
    getType: () => 'http',
    getClass: () => ProbeController,
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => res,
      getNext: () => undefined,
    }),
    switchToWs: () => ({}) as never,
    switchToRpc: () => ({}) as never,
    getArgs: () => [req, res],
    getArgByIndex: (i: number) => (i === 0 ? req : res),
  } as unknown as ExecutionContext;

  return { context, res, headers };
}

describe('AppThrottlerGuard (HTTP + WebSocket compatibility)', () => {
  let guard: AppThrottlerGuard;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ name: 'default', ttl: 60000, limit: 2 }],
        }),
      ],
      providers: [AppThrottlerGuard, Reflector],
    }).compile();

    guard = moduleRef.get(AppThrottlerGuard);
    await guard.onModuleInit();
  });

  it('allows WebSocket events without accessing res.header and throws WsException when limit exceeded', async () => {
    const wsCtx = createWsContext('handleHeartbeat', 'user-student-1');

    // Limit is 2 per 60s
    await expect(guard.canActivate(wsCtx)).resolves.toBe(true);
    await expect(guard.canActivate(wsCtx)).resolves.toBe(true);

    // Third call should throw WsException (never TypeError: Cannot read properties of undefined (reading 'header'))
    await expect(guard.canActivate(wsCtx)).rejects.toBeInstanceOf(WsException);
  });

  it('tracks WebSocket limits per authenticated userId and respects high @Throttle limits for ICE candidates', async () => {
    const user1Ctx = createWsContext('handleHeartbeat', 'user-1', 'sock-a');
    const user2Ctx = createWsContext('handleHeartbeat', 'user-2', 'sock-b');
    const iceCtx = createWsContext('handleIceCandidate', 'user-1', 'sock-a');

    await expect(guard.canActivate(user1Ctx)).resolves.toBe(true);
    await expect(guard.canActivate(user1Ctx)).resolves.toBe(true);
    await expect(guard.canActivate(user1Ctx)).rejects.toBeInstanceOf(
      WsException,
    );

    // Independent user is unaffected
    await expect(guard.canActivate(user2Ctx)).resolves.toBe(true);

    // ICE candidate burst (limit 300) is not blocked by heartbeat exhaustion
    for (let i = 0; i < 15; i += 1) {
      await expect(guard.canActivate(iceCtx)).resolves.toBe(true);
    }
  });

  it('preserves HTTP rate limiting and X-RateLimit response headers', async () => {
    const { context, res, headers } = createHttpContext('10.0.0.42');

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(res.header).toHaveBeenCalled();
    expect(headers['X-RateLimit-Limit']).toBe(2);
    expect(headers['X-RateLimit-Remaining']).toBe(1);

    await expect(guard.canActivate(context)).resolves.toBe(true);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      ThrottlerException,
    );
  });
});
