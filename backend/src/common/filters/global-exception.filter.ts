import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import type { Request, Response } from 'express';
import type { Socket } from 'socket.io';
import { CORRELATION_ID_HEADER } from '../constants/app.constants';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';
import type { ApiErrorResponse } from '../interfaces/api-response.interface';

function mapStatusToErrorCode(statusCode: number): ErrorCode {
  switch (statusCode) {
    case Number(HttpStatus.BAD_REQUEST):
      return ErrorCode.BAD_REQUEST;
    case Number(HttpStatus.UNAUTHORIZED):
      return ErrorCode.UNAUTHORIZED;
    case Number(HttpStatus.FORBIDDEN):
      return ErrorCode.FORBIDDEN;
    case Number(HttpStatus.NOT_FOUND):
      return ErrorCode.NOT_FOUND;
    case Number(HttpStatus.CONFLICT):
      return ErrorCode.CONFLICT;
    case Number(HttpStatus.TOO_MANY_REQUESTS):
      return ErrorCode.RATE_LIMIT_EXCEEDED;
    case Number(HttpStatus.SERVICE_UNAVAILABLE):
      return ErrorCode.SERVICE_UNAVAILABLE;
    default:
      return ErrorCode.INTERNAL_SERVER_ERROR;
  }
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const hostType =
      typeof host.getType === 'function' ? host.getType() : 'http';
    if (hostType === 'ws') {
      const client = host.switchToWs().getClient<Socket>();
      const errObj =
        exception instanceof WsException
          ? exception.getError()
          : exception instanceof Error
            ? { code: 'WS_ERROR', message: exception.message }
            : { code: 'WS_ERROR', message: 'WebSocket request failed' };
      this.logger.warn(
        `WS exception (${typeof errObj === 'string' ? errObj : JSON.stringify(errObj)})`,
      );
      if (typeof client?.emit === 'function') {
        client.emit('exception', errObj);
      }
      return;
    }

    if (hostType !== 'http') {
      return;
    }

    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const correlationId =
      request.correlationId ??
      (typeof request.headers[CORRELATION_ID_HEADER] === 'string'
        ? request.headers[CORRELATION_ID_HEADER]
        : 'unknown');

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCode.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected error occurred';
    let errors: unknown[] = [];

    if (exception instanceof AppException) {
      statusCode = exception.getStatus();
      code = exception.code;
      message = exception.message;
      errors = exception.errors;
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      code = mapStatusToErrorCode(statusCode);
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (exceptionResponse && typeof exceptionResponse === 'object') {
        const body = exceptionResponse as Record<string, unknown>;
        if (typeof body.code === 'string') {
          code = body.code;
        }
        if (Array.isArray(body.message)) {
          message = 'Invalid request';
          errors = body.message;
        } else if (typeof body.message === 'string') {
          message = body.message;
        } else {
          message = exception.message;
        }
        if (Array.isArray(body.errors)) {
          errors = body.errors;
        }
      }
    }

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const errorMessage =
        exception instanceof Error ? exception.message : 'Unknown error';
      const errorStack =
        exception instanceof Error ? exception.stack : undefined;
      this.logger.error(
        `[${correlationId}] ${request.method} ${request.url} -> ${statusCode}: ${errorMessage}`,
        errorStack,
      );
    } else {
      this.logger.warn(
        `[${correlationId}] ${request.method} ${request.url} -> ${statusCode} (${code}): ${message}`,
      );
    }

    const payload: ApiErrorResponse = {
      success: false,
      statusCode,
      code,
      message,
      errors,
      correlationId,
    };

    response.setHeader(CORRELATION_ID_HEADER, correlationId);
    response.status(statusCode).json(payload);
  }
}
