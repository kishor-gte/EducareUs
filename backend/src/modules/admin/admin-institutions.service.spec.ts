import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AuditOutcome } from '../../generated/prisma/client';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminInstitutionsService } from './admin-institutions.service';
import { CreateUniversityDto } from './dto/admin-institutions.dto';

describe('AdminInstitutionsService (Phase 04: BUG-029 & BUG-032)', () => {
  const COUNTRY_ID = '11111111-1111-4111-8111-111111111111';
  const STATE_ID = '22222222-2222-4222-8222-222222222222';
  const OTHER_STATE_ID = '33333333-3333-4333-8333-333333333333';
  const DISTRICT_ID = '44444444-4444-4444-8444-444444444444';

  function createHarness() {
    const prisma = {
      country: { findMany: jest.fn().mockResolvedValue([]) },
      stateUnionTerritory: { findMany: jest.fn().mockResolvedValue([]) },
      district: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue({
          id: DISTRICT_ID,
          stateId: STATE_ID,
        }),
      },
      regulatoryAuthority: { findMany: jest.fn().mockResolvedValue([]) },
      university: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'u1',
            name: 'QA Sample University',
            shortName: 'QSU',
            stateId: STATE_ID,
          },
        ]),
        create: jest.fn(({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({ id: 'u-new', ...data }),
        ),
      },
      academicSession: { findMany: jest.fn().mockResolvedValue([]) },
      institutionType: { findMany: jest.fn().mockResolvedValue([]) },
      institutionOwnership: { findMany: jest.fn().mockResolvedValue([]) },
      educationBoard: { findMany: jest.fn().mockResolvedValue([]) },
      programme: { findMany: jest.fn().mockResolvedValue([]) },
      studyMode: { findMany: jest.fn().mockResolvedValue([]) },
      learningMode: { findMany: jest.fn().mockResolvedValue([]) },
      programmeDuration: { findMany: jest.fn().mockResolvedValue([]) },
      educationalInstitution: { findMany: jest.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;

    const auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogsService;

    const service = new AdminInstitutionsService(prisma, auditLogsService);
    return { service, prisma, auditLogsService };
  }

  it('BUG-029: CreateUniversityDto accepts ugcId and districtId under forbidNonWhitelisted', async () => {
    const dto = plainToInstance(CreateUniversityDto, {
      name: 'QA Sample University',
      universityCategory: 'STATE_PUBLIC',
      ugcId: 'UGC-12345',
      countryId: COUNTRY_ID,
      stateId: STATE_ID,
      districtId: DISTRICT_ID,
    });
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors).toHaveLength(0);
  });

  it('BUG-029: createUniversity persists ugcId/districtId and rejects mismatched district/state', async () => {
    const { service, prisma, auditLogsService } = createHarness();
    const dto = plainToInstance(CreateUniversityDto, {
      name: 'State Public University',
      universityCategory: 'STATE_PUBLIC',
      ugcId: 'UGC-999',
      countryId: COUNTRY_ID,
      stateId: STATE_ID,
      districtId: DISTRICT_ID,
    });

    await service.createUniversity(dto, 'admin-1', 'corr-1');

    expect(prisma.university.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ugcId: 'UGC-999',
          districtId: DISTRICT_ID,
          stateId: STATE_ID,
        }),
      }),
    );
    expect(auditLogsService.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.university.created',
        outcome: AuditOutcome.SUCCESS,
      }),
    );

    await expect(
      service.createUniversity(
        {
          ...dto,
          stateId: OTHER_STATE_ID,
        },
        'admin-1',
      ),
    ).rejects.toThrow(
      'Selected district does not belong to the selected state.',
    );
  });

  it('BUG-032: getLookups does not exclude QA or Test University records by name', async () => {
    const { service, prisma } = createHarness();
    const lookups = await service.getLookups();
    expect(prisma.university.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isActive: true },
      }),
    );
    expect(lookups.universities).toHaveLength(1);
    expect(lookups.universities[0].name).toBe('QA Sample University');
  });
});
