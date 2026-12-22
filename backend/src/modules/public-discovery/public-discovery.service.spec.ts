import { PublicDiscoveryService } from './public-discovery.service';
import type { PrismaService } from '../../infrastructure/database/prisma.service';

describe('PublicDiscoveryService', () => {
  let service: PublicDiscoveryService;
  let prisma: {
    stateUnionTerritory: { findMany: jest.Mock };
    institutionType: { findMany: jest.Mock };
    institutionOwnership: { findMany: jest.Mock };
    stream: { findMany: jest.Mock; findFirst: jest.Mock };
    studyMode: { findMany: jest.Mock };
    educationLevel: { findMany: jest.Mock };
    regulatoryAuthority: { findMany: jest.Mock };
    university: { findMany: jest.Mock };
    educationBoard: { findMany: jest.Mock };
    discipline: { findMany: jest.Mock };
    qualification: { findMany: jest.Mock };
    district: { findMany: jest.Mock };
    educationalInstitution: {
      findMany: jest.Mock;
      count: jest.Mock;
      findFirst: jest.Mock;
    };
    programme: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      count: jest.Mock;
    };
    examinationCategory: { findMany: jest.Mock };
    examinationAuthority: { findMany: jest.Mock };
    examination: {
      findMany: jest.Mock;
      count: jest.Mock;
      findFirst: jest.Mock;
    };
    examinationSchedule: { findMany: jest.Mock };
    academicSession: { findMany: jest.Mock };
    admissionAuthority: { findMany: jest.Mock };
    admissionQuota: { findMany: jest.Mock };
    reservationCategory: { findMany: jest.Mock };
    admissionCycle: { findMany: jest.Mock; count: jest.Mock };
    historicalCutoff: { findMany: jest.Mock; count: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      stateUnionTerritory: { findMany: jest.fn().mockResolvedValue([]) },
      institutionType: { findMany: jest.fn().mockResolvedValue([]) },
      institutionOwnership: { findMany: jest.fn().mockResolvedValue([]) },
      stream: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
      },
      studyMode: { findMany: jest.fn().mockResolvedValue([]) },
      educationLevel: { findMany: jest.fn().mockResolvedValue([]) },
      regulatoryAuthority: { findMany: jest.fn().mockResolvedValue([]) },
      university: { findMany: jest.fn().mockResolvedValue([]) },
      educationBoard: { findMany: jest.fn().mockResolvedValue([]) },
      discipline: { findMany: jest.fn().mockResolvedValue([]) },
      qualification: { findMany: jest.fn().mockResolvedValue([]) },
      district: { findMany: jest.fn().mockResolvedValue([]) },
      educationalInstitution: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        findFirst: jest.fn().mockResolvedValue(null),
      },
      programme: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
        count: jest.fn().mockResolvedValue(0),
      },
      examinationCategory: { findMany: jest.fn().mockResolvedValue([]) },
      examinationAuthority: { findMany: jest.fn().mockResolvedValue([]) },
      examination: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        findFirst: jest.fn().mockResolvedValue(null),
      },
      examinationSchedule: { findMany: jest.fn().mockResolvedValue([]) },
      academicSession: { findMany: jest.fn().mockResolvedValue([]) },
      admissionAuthority: { findMany: jest.fn().mockResolvedValue([]) },
      admissionQuota: { findMany: jest.fn().mockResolvedValue([]) },
      reservationCategory: { findMany: jest.fn().mockResolvedValue([]) },
      admissionCycle: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      historicalCutoff: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
    };
    service = new PublicDiscoveryService(prisma as unknown as PrismaService);
  });

  it('returns all dynamic filter options including authorities and universities', async () => {
    const res = await service.getFilterOptions();
    expect(res).toHaveProperty('states');
    expect(res).toHaveProperty('institutionTypes');
    expect(res).toHaveProperty('ownerships');
    expect(res).toHaveProperty('streams');
    expect(res).toHaveProperty('studyModes');
    expect(res).toHaveProperty('educationLevels');
    expect(res).toHaveProperty('regulatoryAuthorities');
    expect(res).toHaveProperty('universities');
  });

  it('enforces published & verified visibility and global search in listInstitutions', async () => {
    prisma.educationalInstitution.findMany.mockResolvedValue([{ id: '1' }]);
    prisma.educationalInstitution.count.mockResolvedValue(1);

    const res = await service.listInstitutions({ search: 'Madras' });

    expect(res.total).toBe(1);
    const calls = prisma.educationalInstitution.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    const callArg = calls[0][0];
    expect(callArg.where.isActive).toBe(true);
    expect(callArg.where.publicationStatus).toBe('PUBLISHED');
    expect(callArg.where.verificationStatus).toBe('VERIFIED');
    expect(Array.isArray(callArg.where.OR)).toBe(true);
    expect((callArg.where.OR as unknown[]).length).toBe(7);
  });

  it('combines educationLevelId, streamId, and studyModeId into a single programmeOfferings.some filter', async () => {
    await service.listInstitutions({
      educationLevelId: 'lvl-1',
      streamId: 'str-1',
      studyModeId: 'mode-1',
      authorityId: 'auth-1',
      universityId: 'univ-1',
    });

    const calls = prisma.educationalInstitution.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    const callArg = calls[0][0];
    expect(callArg.where.parentUniversityId).toBe('univ-1');
    expect(callArg.where.AND).toBeDefined();
    expect(callArg.where.programmeOfferings).toEqual({
      some: {
        isActive: true,
        studyModeId: 'mode-1',
        programme: {
          streamId: 'str-1',
          educationLevelId: 'lvl-1',
        },
      },
    });
  });

  it('handles invalid pagination parameters safely', async () => {
    prisma.educationalInstitution.count.mockResolvedValue(25);
    const res = await service.listInstitutions({ page: '-5', limit: '999' });
    expect(res.page).toBe(1);
    expect(res.limit).toBe(100);
    expect(res.totalPages).toBe(1);
  });

  it('throws NOT_FOUND when getInstitutionBySlug finds no published/verified record', async () => {
    prisma.educationalInstitution.findFirst.mockResolvedValue(null);
    await expect(service.getInstitutionBySlug('draft-college')).rejects.toThrow(
      'Institution not found.',
    );
  });

  it('filters active programmes by search, taxonomy, and studyModeId with server-side pagination', async () => {
    prisma.programme.findMany.mockResolvedValue([
      { id: 'prog-1', name: 'B.Tech' },
    ]);
    prisma.programme.count.mockResolvedValue(1);
    const res = await service.listProgrammes({
      search: 'Tech',
      educationLevelId: 'lvl-1',
      streamId: 'str-1',
      disciplineId: 'disc-1',
      qualificationId: 'qual-1',
      studyModeId: 'mode-1',
      page: 2,
      limit: 12,
    });

    expect(res.items).toHaveLength(1);
    expect(res.total).toBe(1);
    expect(res.page).toBe(2);
    expect(res.limit).toBe(12);
    expect(res.totalPages).toBe(1);
    const calls = prisma.programme.findMany.mock.calls as Array<
      [{ where: Record<string, unknown>; skip: number; take: number }]
    >;
    const where = calls[0][0].where;
    expect(calls[0][0].skip).toBe(12);
    expect(calls[0][0].take).toBe(12);
    expect(where.isActive).toBe(true);
    expect(where.publicationStatus).toBe('PUBLISHED');
    expect(where.verificationStatus).toBe('VERIFIED');
    expect(where.educationLevelId).toBe('lvl-1');
    expect(where.streamId).toBe('str-1');
    expect(where.disciplineId).toBe('disc-1');
    expect(where.qualificationId).toBe('qual-1');
    expect(where.offerings).toBeDefined();
  });

  it('BUG-003: resolves level=ug, level=pg, and level=prof to corresponding education level codes', async () => {
    await service.listProgrammes({ level: 'ug' });
    await service.listProgrammes({ level: 'pg' });
    await service.listProgrammes({ level: 'prof' });

    const calls = prisma.programme.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    expect(calls[0][0].where.educationLevel).toEqual({
      code: { in: ['UNDERGRADUATE'] },
    });
    expect(calls[1][0].where.educationLevel).toEqual({
      code: { in: ['POSTGRADUATE'] },
    });
    expect(calls[2][0].where.educationLevel).toEqual({
      code: { in: ['PROFESSIONAL_QUALIFICATION'] },
    });
  });

  it('BUG-004/005/006/007/008: enforces published+verified on getProgrammeBySlug, listStreams, and getStreamBySlug and includes academic fields', async () => {
    prisma.programme.findFirst.mockResolvedValue({
      id: 'prog-1',
      slug: 'btech-cs',
      offerings: [{ id: 'off-1', totalIntake: 120 }],
    });
    await service.getProgrammeBySlug('btech-cs');
    const progCall = prisma.programme.findFirst.mock.calls[0][0] as {
      where: Record<string, unknown>;
      include: Record<string, unknown>;
    };
    expect(progCall.where.isActive).toBe(true);
    expect(progCall.where.publicationStatus).toBe('PUBLISHED');
    expect(progCall.where.verificationStatus).toBe('VERIFIED');
    expect(progCall.include.defaultDuration).toBeDefined();
    expect(progCall.include.defaultStudyMode).toBeDefined();
    expect(progCall.include.defaultLearningMode).toBeDefined();
    expect(progCall.include.creditSystem).toBeDefined();

    await service.listStreams();
    const listStreamsCall = prisma.stream.findMany.mock.calls[0][0] as {
      select: {
        _count: { select: { programmes: { where: Record<string, unknown> } } };
      };
    };
    expect(listStreamsCall.select._count.select.programmes.where).toEqual({
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    });

    prisma.stream.findFirst.mockResolvedValue({
      id: 'str-1',
      name: 'Engineering',
      disciplines: [],
    });
    prisma.programme.findMany.mockClear();
    prisma.programme.findMany.mockResolvedValue([{ id: 'prog-1' }]);
    prisma.programme.count.mockResolvedValue(65);
    const streamRes = await service.getStreamBySlug('engineering', {
      page: 2,
      limit: 24,
    });
    expect(streamRes.programmesTotal).toBe(65);
    expect(streamRes.programmesPage).toBe(2);
    expect(streamRes.programmesTotalPages).toBe(3);
    const streamProgCall = prisma.programme.findMany.mock.calls[0][0] as {
      where: Record<string, unknown>;
      skip: number;
      take: number;
    };
    expect(streamProgCall.skip).toBe(24);
    expect(streamProgCall.take).toBe(24);
    expect(streamProgCall.where).toMatchObject({
      streamId: 'str-1',
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
    });
  });

  it('queries getProgrammeBySlug by slug or code without UUID parsing', async () => {
    prisma.programme.findFirst.mockResolvedValue({
      id: 'prog-1',
      slug: 'scdd-mxn77uf0',
    });
    const res = await service.getProgrammeBySlug('scdd-mxn77uf0');
    expect(res).toHaveProperty('slug', 'scdd-mxn77uf0');
    const calls = prisma.programme.findFirst.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    expect(calls[0][0].where.OR).toEqual([
      { slug: 'scdd-mxn77uf0' },
      { code: 'scdd-mxn77uf0' },
    ]);
  });

  it('throws NOT_FOUND when getProgrammeBySlug finds no active programme', async () => {
    prisma.programme.findFirst.mockResolvedValue(null);
    await expect(service.getProgrammeBySlug('unknown-course')).rejects.toThrow(
      'Programme not found.',
    );
  });

  it('BUG-024: listEducationBoards selects boardScope instead of nonexistent boardType', async () => {
    prisma.educationBoard.findMany.mockResolvedValue([
      { id: 'b-1', code: 'CBSE', name: 'CBSE', boardScope: 'NATIONAL' },
    ]);
    const boards = await service.listEducationBoards();
    expect(boards).toHaveLength(1);
    const call = prisma.educationBoard.findMany.mock.calls[0][0] as {
      select: Record<string, unknown>;
    };
    expect(call.select.boardScope).toBe(true);
    expect(call.select.boardType).toBeUndefined();
  });

  it('enforces published & verified visibility and filters in listExaminations', async () => {
    prisma.examination.findMany.mockResolvedValue([{ id: 'ex-1' }]);
    prisma.examination.count.mockResolvedValue(1);

    const res = await service.listExaminations({
      search: 'JEE',
      categoryId: 'cat-1',
      authorityId: 'auth-1',
      scopeLevel: 'NATIONAL',
    });

    expect(res.total).toBe(1);
    const calls = prisma.examination.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    const where = calls[0][0].where;
    expect(where.isActive).toBe(true);
    expect(where.publicationStatus).toBe('PUBLISHED');
    expect(where.verificationStatus).toBe('VERIFIED');
    expect(where.categoryId).toBe('cat-1');
    expect(where.authorityId).toBe('auth-1');
    expect(where.scopeLevel).toBe('NATIONAL');
  });

  it('throws NOT_FOUND when getExaminationBySlug finds no published/verified exam', async () => {
    prisma.examination.findFirst.mockResolvedValue(null);
    await expect(service.getExaminationBySlug('draft-exam')).rejects.toThrow(
      'Examination not found.',
    );
  });

  it('filters calendar events by published examinations, eventType, and month', async () => {
    prisma.examinationSchedule.findMany.mockResolvedValue([{ id: 'sch-1' }]);
    const res = await service.listExamCalendar({
      month: '2026-12',
      eventType: 'EXAMINATION',
    });
    expect(res).toHaveLength(1);
    const calls = prisma.examinationSchedule.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    const where = calls[0][0].where;
    expect(where.eventType).toEqual({ in: ['EXAMINATION', 'EXAM_DATE'] });
    expect(Array.isArray(where.OR)).toBe(true);
  });

  it('BUG-049: filters listExaminations by competitive classifications when competitiveOnly=true', async () => {
    prisma.examination.findMany.mockResolvedValue([{ id: 'comp-1' }]);
    prisma.examination.count.mockResolvedValue(1);
    await service.listExaminations({ competitiveOnly: 'true' });
    const where = (
      prisma.examination.findMany.mock.calls[0][0] as {
        where: Record<string, unknown>;
      }
    ).where;
    expect(where.isActive).toBe(true);
    expect(where.publicationStatus).toBe('PUBLISHED');
    expect(where.verificationStatus).toBe('VERIFIED');
    expect(Array.isArray(where.AND)).toBe(true);
  });

  it('lists active admission cycles with session, authority, and state filters', async () => {
    prisma.admissionCycle.findMany.mockResolvedValue([{ id: 'cyc-1' }]);
    prisma.admissionCycle.count.mockResolvedValue(1);
    const res = await service.listAdmissions({
      search: 'JoSAA',
      academicSessionId: 'sess-1',
      authorityId: 'auth-1',
      stateId: 'st-1',
    });
    expect(res.total).toBe(1);
    const calls = prisma.admissionCycle.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    const where = calls[0][0].where;
    expect(where.isActive).toBe(true);
    expect(where.academicSessionId).toBe('sess-1');
    expect(where.authorityId).toBe('auth-1');
    expect(where.stateId).toBe('st-1');
  });

  it('enforces published institution visibility and filters in listCutoffs', async () => {
    prisma.historicalCutoff.findMany.mockResolvedValue([{ id: 'cut-1' }]);
    prisma.historicalCutoff.count.mockResolvedValue(1);
    const res = await service.listCutoffs({
      examinationId: 'ex-1',
      quotaId: 'q-1',
      reservationCategoryId: 'rc-1',
      cutoffType: 'ALL_INDIA_RANK',
    });
    expect(res.total).toBe(1);
    const calls = prisma.historicalCutoff.findMany.mock.calls as Array<
      [{ where: Record<string, unknown> }]
    >;
    const where = calls[0][0].where;
    expect(where.examinationId).toBe('ex-1');
    expect(where.quotaId).toBe('q-1');
    expect(where.reservationCategoryId).toBe('rc-1');
    expect(where.cutoffType).toBe('ALL_INDIA_RANK');
    expect(where.offering).toMatchObject({
      isActive: true,
      institution: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
    });
  });

  it('aggregates comparable cutoff trends with true median for even and odd sample sizes', async () => {
    prisma.historicalCutoff.findMany.mockResolvedValue([
      {
        openingRank: 100,
        closingRank: 400,
        cutoffType: 'ALL_INDIA_RANK',
        academicSession: { id: 's1', name: '2026-27' },
      },
      {
        openingRank: 150,
        closingRank: 600,
        cutoffType: 'ALL_INDIA_RANK',
        academicSession: { id: 's1', name: '2026-27' },
      },
      {
        openingRank: 120,
        closingRank: 700,
        cutoffType: 'ALL_INDIA_RANK',
        academicSession: { id: 's2', name: '2025-26' },
      },
      {
        openingRank: 80,
        closingRank: 100,
        cutoffType: 'ALL_INDIA_RANK',
        academicSession: { id: 's2', name: '2025-26' },
      },
      {
        openingRank: 100,
        closingRank: 450,
        cutoffType: 'ALL_INDIA_RANK',
        academicSession: { id: 's2', name: '2025-26' },
      },
    ]);
    const trends = await service.getCutoffTrends({ examinationId: 'ex-1' });
    expect(trends).toHaveLength(2);
    expect(trends[0]).toMatchObject({
      session: '2026-27',
      cutoffType: 'ALL_INDIA_RANK',
      sampleSize: 2,
      minClosingRank: 400,
      medianClosingRank: 500,
      maxClosingRank: 600,
    });
    expect(trends[1]).toMatchObject({
      session: '2025-26',
      cutoffType: 'ALL_INDIA_RANK',
      sampleSize: 3,
      minClosingRank: 100,
      medianClosingRank: 450,
      maxClosingRank: 700,
    });
  });
});
