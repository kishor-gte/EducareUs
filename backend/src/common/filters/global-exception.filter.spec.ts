import { type ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from '../enums/error-code.enum';
import { AppException } from '../exceptions/app.exception';
import { GlobalExceptionFilter } from './global-exception.filter';

describe('GlobalExceptionFilter', () => {
  const filter = new GlobalExceptionFilter();

  function createHost(correlationId = 'corr-123') {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const setHeader = jest.fn();

    const host = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          url: '/api/v1/test',
          correlationId,
          headers: {},
        }),
        getResponse: () => ({
          status,
          setHeader,
        }),
      }),
    } as unknown as ArgumentsHost;

    return { host, status, json, setHeader };
  }

  it('formats AppException with code, errors, and correlationId', () => {
    const { host, status, json, setHeader } = createHost('req-abc');
    const exception = new AppException('Invalid request', {
      statusCode: HttpStatus.BAD_REQUEST,
      code: ErrorCode.VALIDATION_ERROR,
      errors: [{ field: 'email', messages: ['must be an email'] }],
    });

    filter.catch(exception, host);

    expect(setHeader).toHaveBeenCalledWith('x-correlation-id', 'req-abc');
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      success: false,
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Invalid request',
      errors: [{ field: 'email', messages: ['must be an email'] }],
      correlationId: 'req-abc',
    });
  });

  it('sanitizes unexpected internal errors without leaking sensitive details', () => {
    const { host, status, json } = createHost('req-500');
    const exception = new Error('Sensitive DB password leak here');

    filter.catch(exception, host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      success: false,
      statusCode: 500,
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
      errors: [],
      correlationId: 'req-500',
    });
  });

  it('maps standard HttpException status codes accurately', () => {
    const { host, status, json } = createHost('req-429');
    const exception = new HttpException(
      'Too many requests',
      HttpStatus.TOO_MANY_REQUESTS,
    );

    filter.catch(exception, host);

    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith({
      success: false,
      statusCode: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests',
      errors: [],
      correlationId: 'req-429',
    });
  });
});
