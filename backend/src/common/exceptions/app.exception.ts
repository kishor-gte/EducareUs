import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../enums/error-code.enum';

export interface AppExceptionOptions {
  code?: ErrorCode | string;
  statusCode?: HttpStatus;
  errors?: unknown[];
  cause?: unknown;
}

export class AppException extends HttpException {
  public readonly code: string;
  public readonly errors: unknown[];

  constructor(message: string, options: AppExceptionOptions = {}) {
    const statusCode = options.statusCode ?? HttpStatus.BAD_REQUEST;
    const code = options.code ?? ErrorCode.BAD_REQUEST;
    const errors = options.errors ?? [];

    super(
      {
        message,
        code,
        errors,
      },
      statusCode,
      { cause: options.cause },
    );

    this.code = code;
    this.errors = errors;
  }
}
