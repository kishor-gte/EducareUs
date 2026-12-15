import {
  ShortlistEntityType,
  ShortlistPriority,
} from '../../generated/prisma/client';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ShortlistService } from './shortlist.service';

describe('ShortlistService (Phase 5)', () => {
  let service: ShortlistService;
  let prisma: {
    studentProfile: { findUnique: jest.Mock };
    educationalInstitution: { findFirst: jest.Mock };
    studentShortlistItem: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      deleteMany: jest.Mock;
    };
    studentShortlistCollection: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      deleteMany: jest.Mock;
    };
  };
  let auditLogsService: { recordAudit: jest.Mock };

  beforeEach(() => {
    prisma = {
      studentProfile: {
        findUnique: jest.fn().mockResolvedValue({ id: 'prof-a' }),
      },
      educationalInstitution: {
        findFirst: jest.fn().mockResolvedValue({ id: 'inst-1' }),
      },
      studentShortlistItem: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      studentShortlistCollection: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
        update: jest.fn(),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
    };
    auditLogsService = { recordAudit: jest.fn().mockResolvedValue(undefined) };
    service = new ShortlistService(
      prisma as unknown as PrismaService,
      auditLogsService as unknown as AuditLogsService,
    );
  });

  it('rejects saving an unpublished/draft institution', async () => {
    prisma.educationalInstitution.findFirst.mockResolvedValue(null);
    await expect(
      service.saveItem('user-a', {
        entityType: ShortlistEntityType.INSTITUTION,
        entityId: '11111111-1111-1111-1111-111111111111',
      }),
    ).rejects.toThrow('not found or is not currently published');
  });

  it('prevents duplicate shortlist items idempotently', async () => {
    const hydratedRow = {
      id: 'item-1',
      entityType: ShortlistEntityType.INSTITUTION,
      institutionId: 'inst-1',
      universityId: null,
      programmeId: null,
      offeringId: null,
      examinationId: null,
      admissionCycleId: null,
      historicalCutoffId: null,
      collectionId: null,
      collection: null,
      priority: ShortlistPriority.HIGH,
      notes: 'Dream college',
      savedAt: new Date('2026-12-15T00:00:00Z'),
      updatedAt: new Date('2026-12-15T00:00:00Z'),
      institution: {
        id: 'inst-1',
        canonicalName: 'IIT Madras',
        shortName: 'IITM',
        slug: 'iitm',
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        institutionType: { name: 'INI' },
        ownership: { name: 'Central Government' },
        state: { name: 'Tamil Nadu' },
        district: { name: 'Chennai' },
        programmeOfferings: [],
      },
      university: null,
      programme: null,
      offering: null,
      examination: null,
      admissionCycle: null,
      historicalCutoff: null,
    };
    prisma.studentShortlistItem.findFirst.mockResolvedValue(hydratedRow);

    const res = await service.saveItem('user-a', {
      entityType: ShortlistEntityType.INSTITUTION,
      entityId: 'inst-1',
    });

    expect(res.created).toBe(false);
    expect(res.item.title).toBe('IIT Madras');
    expect(prisma.studentShortlistItem.create).not.toHaveBeenCalled();
  });

  it('masks unpublished/draft entity fields when hydrating unavailable saved items', async () => {
    prisma.studentShortlistItem.findMany.mockResolvedValue([
      {
        id: 'item-draft',
        entityType: ShortlistEntityType.INSTITUTION,
        institutionId: 'inst-unpub',
        universityId: null,
        programmeId: null,
        offeringId: null,
        examinationId: null,
        admissionCycleId: null,
        historicalCutoffId: null,
        collectionId: null,
        collection: null,
        priority: null,
        notes: 'Personal note preserved',
        savedAt: new Date('2026-12-15T00:00:00Z'),
        updatedAt: new Date('2026-12-15T00:00:00Z'),
        institution: {
          id: 'inst-unpub',
          canonicalName: 'SECRET DRAFT NAME',
          shortName: 'SDN',
          slug: 'secret-draft',
          isActive: true,
          publicationStatus: 'DRAFT',
          verificationStatus: 'UNVERIFIED',
          institutionType: { name: 'Private' },
          ownership: { name: 'Private' },
          state: { name: 'Karnataka' },
          district: { name: 'Bengaluru' },
          programmeOfferings: [],
        },
        university: null,
        programme: null,
        offering: null,
        examination: null,
        admissionCycle: null,
        historicalCutoff: null,
      },
    ]);

    const res = await service.listItems('user-a', {
      page: 1,
      limit: 10,
    } as never);
    expect(res.data).toHaveLength(1);
    expect(res.data[0].availability).toBe('UNAVAILABLE');
    expect(res.data[0].title).toBe('Unavailable Institution');
    expect(res.data[0].detailUrl).toBeNull();
    expect(res.data[0].notes).toBe('Personal note preserved');
  });

  it('enforces student ownership when updating or deleting items', async () => {
    prisma.studentShortlistItem.findFirst.mockResolvedValue(null);
    await expect(
      service.updateItem('user-a', 'other-student-item', { notes: 'hack' }),
    ).rejects.toThrow('Shortlist item not found');

    prisma.studentShortlistItem.deleteMany.mockResolvedValue({ count: 0 });
    await expect(
      service.removeItem('user-a', 'other-student-item'),
    ).rejects.toThrow('Shortlist item not found');
  });
});
