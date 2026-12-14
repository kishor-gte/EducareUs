import { InstitutionIntelligenceService } from '../services/institution-intelligence.service';
import { UrlSecurityService } from '../services/url-security.service';

interface MockPrisma {
  educationalInstitution: {
    count: jest.Mock;
    findUnique: jest.Mock;
    findMany: jest.Mock;
    update: jest.Mock;
  };
  university: { count: jest.Mock };
  educationBoard: { count: jest.Mock };
  institutionChangeProposal: {
    count: jest.Mock;
    findUnique: jest.Mock;
    create: jest.Mock;
    update: jest.Mock;
  };
  institutionDuplicateGroup: {
    count: jest.Mock;
    upsert: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
  };
  institutionVerificationHistory: {
    findFirst: jest.Mock;
    create: jest.Mock;
  };
  country: { findUnique: jest.Mock };
  stateUnionTerritory: { findUnique: jest.Mock };
  institutionType: { findUnique: jest.Mock };
  referenceAlias: { upsert: jest.Mock };
  $transaction: jest.Mock;
}

describe('InstitutionIntelligenceService', () => {
  const createService = () => {
    const mockPrisma: MockPrisma = {
      educationalInstitution: {
        count: jest.fn().mockResolvedValue(10),
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        update: jest.fn(),
      },
      university: { count: jest.fn().mockResolvedValue(4) },
      educationBoard: { count: jest.fn().mockResolvedValue(3) },
      institutionChangeProposal: {
        count: jest.fn().mockResolvedValue(2),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      institutionDuplicateGroup: {
        count: jest.fn().mockResolvedValue(1),
        upsert: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      institutionVerificationHistory: {
        findFirst: jest.fn().mockResolvedValue({ createdAt: new Date() }),
        create: jest.fn(),
      },
      country: { findUnique: jest.fn() },
      stateUnionTerritory: { findUnique: jest.fn() },
      institutionType: { findUnique: jest.fn() },
      referenceAlias: { upsert: jest.fn() },
      $transaction: jest.fn((fnOrArr: unknown) => {
        if (typeof fnOrArr === 'function') {
          return (fnOrArr as (tx: MockPrisma) => unknown)(mockPrisma);
        }
        return Promise.all(fnOrArr as Array<Promise<unknown>>);
      }),
    };

    const mockGemini = {
      discoverSourcesWithGrounding: jest.fn(),
      extractStructured: jest.fn(),
    };

    const urlSecurity = new UrlSecurityService();
    const mockAiUsage = { recordUsage: jest.fn().mockResolvedValue(undefined) };
    const mockAuditLogs = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    };

    const service = new InstitutionIntelligenceService(
      mockPrisma as never,
      mockGemini as never,
      urlSecurity,
      mockAiUsage as never,
      mockAuditLogs as never,
    );

    return { service, mockPrisma, mockGemini, mockAiUsage, mockAuditLogs };
  };

  it('computes completeness score and missing fields deterministically', () => {
    const { service } = createService();
    const report = service.computeCompleteness({
      establishedYear: 1963,
      description: 'Autonomous engineering college',
      websites: [{ url: 'https://www.rvce.edu.in' }],
      addresses: [{ addressLine1: 'Mysore Road', pincode: '560059' }],
      contacts: [{ email: 'principal@rvce.edu.in', phone: null }],
      identifiers: [{ identifierType: 'AISHE' }],
      accreditations: [],
      programmeOfferings: [],
    });

    expect(report.score).toBe(67);
    expect(report.missingFields).toEqual([
      'officialPhone',
      'accreditation',
      'programmes',
    ]);
  });

  it('aggregates real dashboard statistics from Prisma counts', async () => {
    const { service } = createService();
    const stats = await service.getDashboardStats();

    expect(stats.totalInstitutions).toBe(10);
    expect(stats.universitiesCount).toBe(4);
    expect(stats.boardsCount).toBe(3);
    expect(stats.pendingAiReview).toBe(3);
    expect(stats.lastDataSyncAt).toBeInstanceOf(Date);
  });

  it('rejects private/SSRF URLs in single institution discovery', async () => {
    const { service, mockPrisma } = createService();
    mockPrisma.country.findUnique.mockResolvedValue({
      id: 'country-1',
      name: 'India',
    });

    await expect(
      service.discoverSingleInstitution(
        {
          institutionName: 'Test College',
          countryId: 'country-1',
          officialWebsite: 'http://127.0.0.1/admin',
        },
        'admin-1',
      ),
    ).rejects.toThrow();
  });

  it('discovers single institution candidates via Gemini grounding + structured output', async () => {
    const { service, mockPrisma, mockGemini, mockAiUsage } = createService();
    mockPrisma.country.findUnique.mockResolvedValue({
      id: 'country-1',
      name: 'India',
    });
    mockGemini.discoverSourcesWithGrounding.mockResolvedValue({
      text: 'RV College of Engineering, Bengaluru',
      groundingChunks: [
        { title: 'RVCE Official', uri: 'https://www.rvce.edu.in' },
      ],
      webSearchQueries: ['RV College of Engineering official'],
      model: 'gemini-3.8-flash',
      usage: { inputTokens: 100, outputTokens: 50, totalTokens: 150 },
    });
    mockGemini.extractStructured.mockResolvedValue({
      data: {
        matches: [
          {
            officialName: 'R.V. College of Engineering',
            stateName: 'Karnataka',
            officialWebsite: 'https://www.rvce.edu.in',
          },
        ],
      },
      model: 'gemini-3.8-flash',
      usage: { inputTokens: 120, outputTokens: 80, totalTokens: 200 },
    });

    const result = await service.discoverSingleInstitution(
      { institutionName: 'RV College of Engineering', countryId: 'country-1' },
      'admin-1',
    );

    expect(result.matches).toHaveLength(1);
    expect(result.groundingSources).toHaveLength(1);
    expect(mockAiUsage.recordUsage).toHaveBeenCalledWith(
      expect.objectContaining({
        operation: 'INSTITUTION_SINGLE_DISCOVERY',
        status: 'SUCCESS',
      }),
    );
  });

  it('scans and upserts duplicate institution groups for normalized name matches', async () => {
    const { service, mockPrisma } = createService();
    mockPrisma.educationalInstitution.findMany.mockResolvedValue([
      {
        id: 'inst-1',
        canonicalName: 'RV College of Engineering',
        stateId: 'st-ka',
        identifiers: [{ identifierType: 'AISHE', identifierValue: 'C-1234' }],
      },
      {
        id: 'inst-2',
        canonicalName: 'The RV College of Engineering',
        stateId: 'st-ka',
        identifiers: [{ identifierType: 'AISHE', identifierValue: 'C-1234' }],
      },
    ]);

    const res = await service.scanDuplicates('admin-1');
    expect(res.detected).toBe(1);
    expect(mockPrisma.institutionDuplicateGroup.upsert).toHaveBeenCalledTimes(
      1,
    );
  });

  it('merges duplicate institution transactionally and records alias + audit', async () => {
    const { service, mockPrisma, mockAuditLogs } = createService();
    mockPrisma.institutionDuplicateGroup.findUnique.mockResolvedValue({
      id: 'grp-1',
      primaryInstitutionId: 'inst-1',
      duplicateInstitutionId: 'inst-2',
      status: 'PENDING',
    });
    mockPrisma.educationalInstitution.findUnique.mockResolvedValue({
      canonicalName: 'RVCE Duplicate',
    });
    mockPrisma.institutionDuplicateGroup.update.mockResolvedValue({
      id: 'grp-1',
      status: 'MERGED',
    });

    const resolved = await service.resolveDuplicateGroup(
      'grp-1',
      { action: 'MERGE', primaryInstitutionId: 'inst-1', createAlias: true },
      'admin-1',
    );

    expect(resolved.status).toBe('MERGED');
    expect(mockPrisma.educationalInstitution.update).toHaveBeenCalledWith({
      where: { id: 'inst-2' },
      data: { isActive: false, publicationStatus: 'ARCHIVED' },
    });
    expect(mockPrisma.referenceAlias.upsert).toHaveBeenCalledTimes(1);
    expect(mockAuditLogs.recordAudit).toHaveBeenCalledTimes(1);
  });
});
