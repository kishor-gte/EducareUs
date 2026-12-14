import type { NextFunction, Request, Response } from 'express';
import { CorrelationIdMiddleware } from './correlation-id.middleware';

describe('CorrelationIdMiddleware', () => {
  const middleware = new CorrelationIdMiddleware();

  it('generates a UUID when x-correlation-id header is absent', () => {
    const req = { headers: {} } as Request;
    const setHeader = jest.fn();
    const res = { setHeader } as unknown as Response;
    const next: NextFunction = jest.fn();

    middleware.use(req, res, next);

    expect(req.correlationId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    );
    expect(setHeader).toHaveBeenCalledWith(
      'x-correlation-id',
      req.correlationId,
    );
    expect(next).toHaveBeenCalled();
  });

  it('reuses valid incoming x-correlation-id header', () => {
    const req = {
      headers: { 'x-correlation-id': 'trace-id-001' },
    } as unknown as Request;
    const setHeader = jest.fn();
    const res = { setHeader } as unknown as Response;
    const next: NextFunction = jest.fn();

    middleware.use(req, res, next);

    expect(req.correlationId).toBe('trace-id-001');
    expect(setHeader).toHaveBeenCalledWith('x-correlation-id', 'trace-id-001');
  });

  it('replaces unsafe incoming x-correlation-id header values', () => {
    const req = {
      headers: { 'x-correlation-id': 'bad\r\nheader-injection' },
    } as unknown as Request;
    const setHeader = jest.fn();
    const res = { setHeader } as unknown as Response;
    const next: NextFunction = jest.fn();

    middleware.use(req, res, next);

    expect(req.correlationId).not.toBe('bad\r\nheader-injection');
    expect(setHeader).toHaveBeenCalledWith(
      'x-correlation-id',
      req.correlationId,
    );
  });
});
