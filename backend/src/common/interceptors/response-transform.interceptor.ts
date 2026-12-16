import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Response } from 'express';
import { Observable, map } from 'rxjs';
import { SKIP_RESPONSE_WRAP_KEY } from '../constants/app.constants';
import type {
  ApiPaginatedResponse,
  ApiSuccessResponse,
  PaginatedResult,
} from '../interfaces/api-response.interface';

function isPaginatedResult(value: unknown): value is PaginatedResult<unknown> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const record = value as Record<string, unknown>;
  if (
    !Array.isArray(record.data) ||
    !record.meta ||
    typeof record.meta !== 'object'
  ) {
    return false;
  }

  const meta = record.meta as Record<string, unknown>;
  return (
    typeof meta.page === 'number' &&
    typeof meta.limit === 'number' &&
    typeof meta.total === 'number' &&
    typeof meta.totalPages === 'number'
  );
}

function isAlreadyWrapped(value: unknown): boolean {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const record = value as Record<string, unknown>;
  return typeof record.success === 'boolean';
}

@Injectable()
export class ResponseTransformInterceptor<T> implements NestInterceptor<
  T,
  ApiSuccessResponse<T> | ApiPaginatedResponse<unknown> | T
> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiSuccessResponse<T> | ApiPaginatedResponse<unknown> | T> {
    const ctxType =
      typeof context.getType === 'function' ? context.getType() : 'http';
    if (ctxType !== 'http') {
      return next.handle();
    }

    const skipWrap = this.reflector.getAllAndOverride<boolean>(
      SKIP_RESPONSE_WRAP_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (skipWrap) {
      return next.handle();
    }

    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((data) => {
        if (response.statusCode === Number(HttpStatus.NO_CONTENT)) {
          return data;
        }

        if (data instanceof StreamableFile || Buffer.isBuffer(data)) {
          return data;
        }

        if (isAlreadyWrapped(data)) {
          return data;
        }

        if (isPaginatedResult(data)) {
          return {
            success: true,
            data: data.data,
            meta: data.meta,
          };
        }

        return {
          success: true,
          message: 'Request completed successfully',
          data: (data === undefined ? null : data) as T,
        };
      }),
    );
  }
}
