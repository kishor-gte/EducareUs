import { randomUUID } from 'node:crypto';
import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { CORRELATION_ID_HEADER } from '../constants/app.constants';
import '../types/express-request.type';

const SAFE_CORRELATION_ID_REGEX = /^[a-zA-Z0-9._-]{1,128}$/;

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const incomingHeader = req.headers[CORRELATION_ID_HEADER];
    const candidate = Array.isArray(incomingHeader)
      ? incomingHeader[0]
      : incomingHeader;

    const correlationId =
      typeof candidate === 'string' && SAFE_CORRELATION_ID_REGEX.test(candidate)
        ? candidate
        : randomUUID();

    req.correlationId = correlationId;
    res.setHeader(CORRELATION_ID_HEADER, correlationId);
    next();
  }
}
