import { ComparisonMode } from '../../generated/prisma/client';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  buildComparisonRow,
  computeMedian,
} from './comparison-comparability.util';
import { ComparisonService } from './comparison.service';

describe('ComparisonService & Comparability (Phase 6)', () => {
  let service: ComparisonService;
  let prisma: {
    studentProfile: { findUnique: jest.Mock };
    educationalInstitution: { findMany: jest.Mock };
    studentComparisonSet: {
      findFirst: jest.Mock;
      findMany: jest.Mock;
      deleteMany: jest.Mock;
      count: jest.Mock;
    };
  };
  let auditLogsService: { recordAudit: jest.Mock };

  const id1 = '11111111-1111-4111-8111-111111111111';
  const id2 = '22222222-2222-4222-8222-222222222222';
  const id3 = '33333333-3333-4333-8333-333333333333';
  const id4 = '44444444-4444-4444-8444-444444444444';
  const id5 = '55555555-5555-4555-8555-555555555555';

  beforeEach(() => {
    prisma = {
      studentProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: 'prof-1' }),
      },
      educationalInstitution: { findMany: jest.fn().mockResolvedValue([]) },
      studentComparisonSet: {
        findFirst: jest.fn().mockResolvedValue(null),
        findMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
        count: jest.fn().mockResolvedValue(0),
      },
    };
    auditLogsService = { recordAudit: jest.fn().mockResolvedValue(undefined) };
    service = new ComparisonService(
      prisma as unknown as PrismaService,
      auditLogsService as unknown as AuditLogsService,
    );
  });

  it('reuses exact odd/even median calculation', () => {
    expect(computeMedian([])).toBeNull();
    expect(computeMedian([100, 450, 700])).toBe(450);
    expect(computeMedian([500, 700])).toBe(600);
    expect(computeMedian([100, 400, 600, 900])).toBe(500);
  });

  it('only highlights lower fee when groupKeys are strictly comparable and distinct', () => {
    const comparableRow = buildComparisonRow(
      'annual_fee',
      'Annual Fee',
      [
        {
          display: '₹1,50,000/yr',
          status: 'AVAILABLE',
          numericValue: 150000,
          comparableGroupKey: 'ANNUAL::sess-26::INR',
        },
        {
          display: '₹2,20,000/yr',
          status: 'AVAILABLE',
          numericValue: 220000,
          comparableGroupKey: 'ANNUAL::sess-26::INR',
        },
      ],
      { highlightMode: 'LOWER_FEE', highlightReason: 'Lower comparable fee' },
    );
    expect(comparableRow.cells[0].highlight).toBe('LOWER_FEE');
    expect(comparableRow.cells[1].highlight).toBeUndefined();
    expect(comparableRow.hasDifference).toBe(true);

    const mixedGroupRow = buildComparisonRow(
      'annual_fee',
      'Annual Fee',
      [
        {
          display: '₹1,50,000/yr',
          status: 'AVAILABLE',
          numericValue: 150000,
          comparableGroupKey: 'ANNUAL::sess-25::INR',
        },
        {
          display: '₹2,20,000/yr',
          status: 'AVAILABLE',
          numericValue: 220000,
          comparableGroupKey: 'ANNUAL::sess-26::INR',
        },
      ],
      { highlightMode: 'LOWER_FEE' },
    );
    expect(mixedGroupRow.cells[0].highlight).toBeUndefined();
    expect(mixedGroupRow.cells[1].highlight).toBeUndefined();
  });

  it('rejects <2, >4, and duplicate entity IDs', async () => {
    await expect(
      service.comparePublic({
        mode: ComparisonMode.INSTITUTION,
        entityIds: [id1],
      }),
    ).rejects.toThrow('Select between 2 and 4');

    await expect(
      service.comparePublic({
        mode: ComparisonMode.INSTITUTION,
        entityIds: [id1, id2, id3, id4, id5],
      }),
    ).rejects.toThrow('Select between 2 and 4');

    await expect(
      service.comparePublic({
        mode: ComparisonMode.INSTITUTION,
        entityIds: [id1, id1],
      }),
    ).rejects.toThrow('Duplicate entity selections');
  });

  it('flags non-comparable fee sessions and missing fields honestly without zeroing unknowns', async () => {
    const mkInst = (
      id: string,
      name: string,
      sessionId: string | null,
      sessionName: string | null,
      annual: number | null,
    ) => ({
      id,
      canonicalName: name,
      shortName: name,
      slug: name.toLowerCase().replace(/\s+/g, '-'),
      isActive: true,
      publicationStatus: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
      establishedYear: 2000,
      isInstituteOfNationalImportance: false,
      institutionType: { name: 'Engineering College' },
      ownership: { name: 'Public' },
      state: { name: 'Tamil Nadu' },
      district: { name: 'Chennai' },
      parentUniversity: null,
      addresses: [],
      websites: [],
      approvals: [],
      accreditations: [],
      rankings: [],
      facilities: [],
      hostelFees: [],
      placementStats: [],
      examMappings: [],
      programmeOfferings:
        sessionId && annual !== null
          ? [
              {
                id: `off-${id}`,
                programmeId: 'prog-1',
                totalIntake: null,
                programme: {
                  id: 'prog-1',
                  name: 'B.Tech CSE',
                  shortName: 'B.Tech CSE',
                  educationLevel: { name: 'Undergraduate' },
                  stream: { name: 'Engineering' },
                },
                studyMode: { name: 'Full-Time' },
                admissionMethod: null,
                feeStructures: [
                  {
                    id: `fee-${id}`,
                    academicSessionId: sessionId,
                    academicSession: { id: sessionId, name: sessionName! },
                    quotaId: null,
                    quota: null,
                    reservationCategoryId: null,
                    reservationCategory: null,
                    totalAnnualAmount: annual,
                    totalProgrammeAmount: null,
                    currencyCode: 'INR',
                    components: [],
                  },
                ],
                seatMatrices: [],
                eligibilityRules: [],
                historicalCutoffs: [],
              },
            ]
          : [],
    });

    prisma.educationalInstitution.findMany.mockResolvedValue([
      mkInst(id1, 'College One', 'sess-25', '2025-26', 120000),
      mkInst(id2, 'College Two', 'sess-26', '2026-27', 180000),
    ]);

    const res = await service.comparePublic({
      mode: ComparisonMode.INSTITUTION,
      entityIds: [id1, id2],
    });
    const feeSection = res.sections.find((s) => s.id === 'fees');
    const annualRow = feeSection?.rows.find((r) => r.key === 'annual_fee');
    expect(annualRow?.cells[0].status).toBe('NOT_COMPARABLE');
    expect(annualRow?.cells[0].highlight).toBeUndefined();

    const hostelRow = feeSection?.rows.find((r) => r.key === 'hostel_fee');
    expect(hostelRow?.cells[0].status).toBe('NOT_AVAILABLE');
    expect(hostelRow?.cells[0].display).toBe('Not Available');
  });

  it('enforces student ownership on saved comparison reads and deletes', async () => {
    prisma.studentComparisonSet.findFirst.mockResolvedValue(null);
    await expect(
      service.getSavedComparison('user-b', 'set-owned-by-a'),
    ).rejects.toThrow('Saved comparison not found');

    prisma.studentComparisonSet.deleteMany.mockResolvedValue({ count: 0 });
    await expect(
      service.deleteSavedComparison('user-b', 'set-owned-by-a'),
    ).rejects.toThrow('Saved comparison not found');
  });
});
