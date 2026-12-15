import { AdmissionIntelligenceService } from '../services/admission-intelligence.service';

describe('AdmissionIntelligenceService', () => {
  let service: AdmissionIntelligenceService;
  let prisma: {
    historicalCutoff: { count: jest.Mock; findMany: jest.Mock };
    seatMatrix: { count: jest.Mock };
    admissionAuthority: { count: jest.Mock };
    admissionCycle: { count: jest.Mock };
    counsellingRound: { count: jest.Mock };
    feeStructure: { count: jest.Mock };
    importRow: { count: jest.Mock };
  };
  let gemini: { extractStructured: jest.Mock };
  let auditLogsService: { recordAudit: jest.Mock };

  beforeEach(() => {
    prisma = {
      historicalCutoff: {
        count: jest.fn().mockResolvedValue(25),
        findMany: jest.fn().mockResolvedValue([
          { id: '1', openingRank: 100, closingRank: 500 },
          { id: '2', openingRank: 200, closingRank: 1200 },
          { id: '3', openingRank: 300, closingRank: 800 },
        ]),
      },
      seatMatrix: { count: jest.fn().mockResolvedValue(14) },
      admissionAuthority: { count: jest.fn().mockResolvedValue(3) },
      admissionCycle: { count: jest.fn().mockResolvedValue(4) },
      counsellingRound: { count: jest.fn().mockResolvedValue(8) },
      feeStructure: { count: jest.fn().mockResolvedValue(6) },
      importRow: { count: jest.fn().mockResolvedValue(2) },
    };
    gemini = { extractStructured: jest.fn() };
    auditLogsService = { recordAudit: jest.fn().mockResolvedValue(undefined) };

    service = new AdmissionIntelligenceService(
      prisma as never,
      gemini as never,
      auditLogsService as never,
    );
  });

  it('returns admission AI dashboard stats', async () => {
    const stats = await service.getDashboardStats();
    expect(stats).toEqual({
      totalCutoffs: 25,
      totalSeatMatrices: 14,
      admissionAuthorities: 3,
      activeCycles: 4,
      counsellingRounds: 8,
      feeStructures: 6,
      pendingReviewRows: 2,
    });
  });

  it('computes deterministic cutoff trends (min, max, median)', async () => {
    const trends = await service.getCutoffTrends({});
    expect(trends).toEqual({
      observations: 3,
      minClosingRank: 500,
      maxClosingRank: 1200,
      medianClosingRank: 800,
    });
  });

  it('handles Gemini quota exhaustion gracefully during admission discovery', async () => {
    gemini.extractStructured.mockRejectedValue(
      new Error('429 RESOURCE_EXHAUSTED'),
    );

    const res = await service.discoverAdmissionData(
      { examinationName: 'KCET', academicYear: '2026' },
      'admin-1',
    );

    expect(res.providerStatus).toBe('PROVIDER_UNAVAILABLE');
    expect(res.providerMessage).toContain('429 RESOURCE_EXHAUSTED');
    expect(res.aiProposal).toBeNull();
    expect(auditLogsService.recordAudit).toHaveBeenCalledTimes(1);
  });
});
