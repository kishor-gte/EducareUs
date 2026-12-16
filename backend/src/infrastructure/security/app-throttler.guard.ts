import { type ExecutionContext, Injectable } from '@nestjs/common';
import {
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  type ThrottlerRequest,
} from '@nestjs/throttler';
import { WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

interface SocketAuthData {
  userId?: string;
  sessionId?: string;
  role?: string;
}

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected override getRequestResponse(context: ExecutionContext): {
    req: Record<string, unknown>;
    res: Record<string, unknown>;
  } {
    if (context.getType() === 'ws') {
      const client = context.switchToWs().getClient<Socket>();
      const auth = (client?.data ?? {}) as SocketAuthData;
      return {
        req: {
          ip:
            client?.handshake?.address ??
            (client?.conn as { remoteAddress?: string } | undefined)
              ?.remoteAddress ??
            'ws-unknown',
          headers: client?.handshake?.headers ?? {},
          wsUserId: auth.userId,
          wsClientId: client?.id,
        },
        res: undefined as unknown as Record<string, unknown>,
      };
    }

    return super.getRequestResponse(context);
  }

  protected override async getTracker(
    req: Record<string, unknown>,
  ): Promise<string> {
    if (typeof req?.wsUserId === 'string' && req.wsUserId.length > 0) {
      return `ws:user:${req.wsUserId}`;
    }
    if (typeof req?.wsClientId === 'string' && req.wsClientId.length > 0) {
      return `ws:sock:${req.wsClientId}`;
    }
    return super.getTracker(req);
  }

  protected override setResponseHeader(
    res: Record<string, unknown> | undefined,
    name: string,
    value: string | number,
  ): void {
    if (!res) {
      return;
    }
    super.setResponseHeader(res, name, value);
  }

  protected override async handleRequest(
    requestProps: ThrottlerRequest,
  ): Promise<boolean> {
    if (requestProps.context.getType() === 'ws') {
      return super.handleRequest({
        ...requestProps,
        throttler: {
          ...requestProps.throttler,
          setHeaders: false,
        },
      });
    }
    return super.handleRequest(requestProps);
  }

  protected override async throwThrottlingException(
    context: ExecutionContext,
    throttlerLimitDetail: ThrottlerLimitDetail,
  ): Promise<void> {
    if (context.getType() === 'ws') {
      throw new WsException({
        code: 'RATE_LIMITED',
        message: 'Too many real-time requests. Please slow down.',
        retryAfterSeconds: throttlerLimitDetail.timeToBlockExpire,
      });
    }
    return super.throwThrottlingException(context, throttlerLimitDetail);
  }
}
