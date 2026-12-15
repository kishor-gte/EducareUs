import { NotFoundException } from '@nestjs/common';
import { ExaminationIntelligenceService } from '../services/examination-intelligence.service';

describe('ExaminationIntelligenceService', () => {
  let service: ExaminationIntelligenceService;
  let prisma: {
    examination: {
      count: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
    examinationSession: { count: jest.Mock };
    examinationSchedule: { count: jest.Mock; findMany: jest.Mock };
  };
  let gemini: { extractStructured: jest.Mock };
  let auditLogsService: { recordAudit: jest.Mock };

  beforeEach(() => {
    prisma = {
      examination: {
        count: jest.fn().mockResolvedValue(10),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
      },
      examinationSession: { count: jest.fn().mockResolvedValue(12) },
      examinationSchedule: {
        count: jest.fn().mockResolvedValue(24),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    gemini = { extractStructured: jest.fn() };
    auditLogsService = { recordAudit: jest.fn().mockResolvedValue(undefined) };

    service = new ExaminationIntelligenceService(
      prisma as never,
      gemini as never,
      auditLogsService as never,
    );
  });

  it('returns examination AI dashboard stats', async () => {
    const stats = await service.getDashboardStats();
    expect(stats).toEqual({
      totalExaminations: 10,
      activeExaminations: 10,
      publishedExaminations: 10,
      sessionsCount: 12,
      schedulesCount: 24,
      missingWebsiteCount: 10,
      unverifiedCount: 10,
    });
  });

  it('handles Gemini quota exhaustion gracefully during examination discovery', async () => {
    gemini.extractStructured.mockRejectedValue(
      new Error('429 RESOURCE_EXHAUSTED'),
    );

    const res = await service.discoverSingleExamination(
      { examinationName: 'KCET', country: 'India', state: 'Karnataka' },
      'admin-1',
    );

    expect(res.providerStatus).toBe('PROVIDER_UNAVAILABLE');
    expect(res.providerMessage).toContain('429 RESOURCE_EXHAUSTED');
    expect(res.aiProposal).toBeNull();
    expect(auditLogsService.recordAudit).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException when running AI action on missing examination', async () => {
    prisma.examination.findUnique.mockResolvedValue(null);

    await expect(
      service.runExaminationAiAction('missing-id', 'ENRICH', 'admin-1'),
    ).rejects.toThrow(NotFoundException);
  });
});
