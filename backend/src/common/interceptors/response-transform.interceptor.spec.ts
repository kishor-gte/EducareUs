import { type ExecutionContext, StreamableFile } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';
import { createPaginatedResult } from '../utils/pagination.util';
import { ResponseTransformInterceptor } from './response-transform.interceptor';

function createMockContext(statusCode = 200): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getResponse: () => ({ statusCode }),
    }),
  } as unknown as ExecutionContext;
}

describe('ResponseTransformInterceptor', () => {
  it('wraps standard data into standard API success envelope', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const interceptor = new ResponseTransformInterceptor(reflector);

    const result = await lastValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of({ status: 'ok' }),
      }),
    );

    expect(result).toEqual({
      success: true,
      message: 'Request completed successfully',
      data: { status: 'ok' },
    });
  });

  it('formats paginated results with meta object', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const interceptor = new ResponseTransformInterceptor(reflector);
    const paginated = createPaginatedResult([{ id: 1 }], 25, 2, 10);

    const result = await lastValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(paginated),
      }),
    );

    expect(result).toEqual({
      success: true,
      data: [{ id: 1 }],
      meta: { page: 2, limit: 10, total: 25, totalPages: 3 },
    });
  });

  it('does not wrap 204 responses, buffers, or StreamableFile', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const interceptor = new ResponseTransformInterceptor(reflector);

    const noContent = await lastValueFrom(
      interceptor.intercept(createMockContext(204), {
        handle: () => of(undefined),
      }),
    );
    expect(noContent).toBeUndefined();

    const buffer = Buffer.from('hello');
    const bufResult = await lastValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(buffer),
      }),
    );
    expect(bufResult).toBe(buffer);

    const streamable = new StreamableFile(Buffer.from('pdf'));
    const streamResult = await lastValueFrom(
      interceptor.intercept(createMockContext(200), {
        handle: () => of(streamable),
      }),
    );
    expect(streamResult).toBe(streamable);
  });
});
