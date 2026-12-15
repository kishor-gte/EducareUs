import { NotFoundException } from '@nestjs/common';
import { AcademicIntelligenceService } from '../services/academic-intelligence.service';

describe('AcademicIntelligenceService', () => {
  let service: AcademicIntelligenceService;
  let prisma: {
    educationLevel: { count: jest.Mock };
    stream: { count: jest.Mock };
    discipline: { count: jest.Mock };
    qualification: { count: jest.Mock };
    programme: {
      count: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
    importRow: { count: jest.Mock };
    programmeOffering: { count: jest.Mock; findMany: jest.Mock };
  };
  let gemini: { extractStructured: jest.Mock };
  let auditLogsService: { recordAudit: jest.Mock };

  beforeEach(() => {
    prisma = {
      educationLevel: { count: jest.fn().mockResolvedValue(4) },
      stream: { count: jest.fn().mockResolvedValue(6) },
      discipline: { count: jest.fn().mockResolvedValue(12) },
      qualification: { count: jest.fn().mockResolvedValue(8) },
      programme: {
        count: jest.fn().mockResolvedValue(20),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
      },
      importRow: { count: jest.fn().mockResolvedValue(3) },
      programmeOffering: {
        count: jest.fn().mockResolvedValue(15),
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    gemini = {
      extractStructured: jest.fn(),
    };
    auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    };

    service = new AcademicIntelligenceService(
      prisma as never,
      gemini as never,
      auditLogsService as never,
    );
  });

  it('returns academic AI overview stats', async () => {
    const stats = await service.getDashboardStats();
    expect(stats).toEqual({
      educationLevels: 4,
      streams: 6,
      disciplines: 12,
      qualifications: 8,
      totalProgrammes: 20,
      publishedProgrammes: 20,
      pendingAiReview: 3,
      unmappedOfferings: 15,
      potentialDuplicates: 0,
    });
  });

  it('handles Gemini provider unavailability gracefully during single programme discovery', async () => {
    gemini.extractStructured.mockRejectedValue(
      new Error('429 RESOURCE_EXHAUSTED'),
    );

    const result = await service.discoverSingleProgramme(
      {
        programmeName: 'B.Tech Computer Science',
        country: 'India',
      },
      'admin-1',
      'corr-1',
    );

    expect(result.providerStatus).toBe('PROVIDER_UNAVAILABLE');
    expect(result.providerMessage).toContain('429 RESOURCE_EXHAUSTED');
    expect(result.aiProposal).toBeNull();
    expect(auditLogsService.recordAudit).toHaveBeenCalledTimes(1);
  });

  it('throws NotFoundException when running AI action on missing programme', async () => {
    prisma.programme.findUnique.mockResolvedValue(null);

    await expect(
      service.runProgrammeAiAction('missing-id', 'ENRICH', 'admin-1', 'corr-1'),
    ).rejects.toThrow(NotFoundException);
  });
});
