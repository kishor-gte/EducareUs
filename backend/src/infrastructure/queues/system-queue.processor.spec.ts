import type { Job } from 'bullmq';
import { SYSTEM_PING_JOB_NAME } from '../../common/constants/app.constants';
import {
  type SystemPingJobPayload,
  type SystemPingJobResult,
  SystemQueueProcessor,
} from './system-queue.processor';

describe('SystemQueueProcessor', () => {
  const processor = new SystemQueueProcessor();

  it('processes system.ping jobs successfully', async () => {
    const mockJob = {
      id: 'job-1',
      name: SYSTEM_PING_JOB_NAME,
      attemptsMade: 0,
      data: {
        source: 'unit-test',
        correlationId: 'corr-1',
        requestedAt: '2026-12-11T00:00:00.000Z',
      },
    } as unknown as Job<SystemPingJobPayload, SystemPingJobResult>;

    const result = await processor.process(mockJob);

    expect(result.processed).toBe(true);
    expect(result.source).toBe('unit-test');
    expect(result.correlationId).toBe('corr-1');
    expect(typeof result.processedAt).toBe('string');
  });

  it('rejects unsupported job names', async () => {
    const mockJob = {
      id: 'job-2',
      name: 'unknown.job',
      attemptsMade: 0,
      data: {
        source: 'unit-test',
        requestedAt: '2026-12-11T00:00:00.000Z',
      },
    } as unknown as Job<SystemPingJobPayload, SystemPingJobResult>;

    await expect(processor.process(mockJob)).rejects.toThrow(
      /Unsupported system queue job name/,
    );
  });
});
