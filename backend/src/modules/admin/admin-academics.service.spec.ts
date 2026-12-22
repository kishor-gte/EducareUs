import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AuditOutcome } from '../../generated/prisma/client';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminAcademicsService } from './admin-academics.service';
import {
  CreateProgrammeDto,
  UpdateProgrammeDto,
} from './dto/admin-academics.dto';

describe('AdminAcademicsService & Programme DTOs (Phase 02: BUG-001 & BUG-002)', () => {
  const UUID_1 = '11111111-1111-4111-8111-111111111111';
  const UUID_2 = '22222222-2222-4222-8222-222222222222';
  const UUID_3 = '33333333-3333-4333-8333-333333333333';
  const UUID_4 = '44444444-4444-4444-8444-444444444444';
  const UUID_5 = '55555555-5555-4555-8555-555555555555';
  const UUID_6 = '66666666-6666-4666-8666-666666666666';
  const UUID_7 = '77777777-7777-4777-8777-777777777777';
  const UUID_8 = '88888888-8888-4888-8888-888888888888';
  const UUID_9 = '99999999-9999-4999-8999-999999999999';
  const UUID_10 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

  function createHarness() {
    const prisma = {
      programme: {
        create: jest.fn(({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({ id: UUID_1, ...data }),
        ),
        findUnique: jest.fn().mockResolvedValue({
          id: UUID_1,
          code: 'BTECH_CS',
          name: 'B.Tech Computer Science',
          lastVerifiedAt: null,
        }),
        update: jest.fn(({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({
            id: UUID_1,
            verificationStatus: 'UNVERIFIED',
            publicationStatus: 'DRAFT',
            ...data,
          }),
        ),
      },
    } as unknown as PrismaService;

    const auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogsService;

    const service = new AdminAcademicsService(prisma, auditLogsService);
    return { service, prisma, auditLogsService };
  }

  it('BUG-001: CreateProgrammeDto accepts description and all optional academic fields under forbidNonWhitelisted', async () => {
    const dto = plainToInstance(CreateProgrammeDto, {
      code: 'BTECH_AI',
      name: 'B.Tech Artificial Intelligence',
      shortName: 'B.Tech AI',
      description: 'Four-year undergraduate programme in AI and ML.',
      educationLevelId: UUID_1,
      qualificationId: UUID_2,
      streamId: UUID_3,
      disciplineId: UUID_4,
      branchId: UUID_5,
      specialisationId: UUID_6,
      defaultDurationId: UUID_7,
      defaultStudyModeId: UUID_8,
      defaultLearningModeId: UUID_9,
      creditSystemId: UUID_10,
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(errors).toHaveLength(0);
  });

  it('BUG-001: createProgramme persists description and all supported optional fields', async () => {
    const { service, prisma, auditLogsService } = createHarness();
    const dto = plainToInstance(CreateProgrammeDto, {
      code: 'btech_ai',
      name: '  B.Tech Artificial Intelligence  ',
      shortName: 'B.Tech AI',
      description: '  Four-year AI programme.  ',
      educationLevelId: UUID_1,
      qualificationId: UUID_2,
      streamId: UUID_3,
      disciplineId: UUID_4,
      branchId: UUID_5,
      specialisationId: UUID_6,
      defaultDurationId: UUID_7,
      defaultStudyModeId: UUID_8,
      defaultLearningModeId: UUID_9,
      creditSystemId: UUID_10,
    });

    await service.createProgramme(dto, 'admin-1', 'corr-1');

    expect(prisma.programme.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: 'BTECH_AI',
          name: 'B.Tech Artificial Intelligence',
          description: 'Four-year AI programme.',
          educationLevelId: UUID_1,
          qualificationId: UUID_2,
          streamId: UUID_3,
          disciplineId: UUID_4,
          branchId: UUID_5,
          specialisationId: UUID_6,
          defaultDurationId: UUID_7,
          defaultStudyModeId: UUID_8,
          defaultLearningModeId: UUID_9,
          creditSystemId: UUID_10,
        }),
      }),
    );
    expect(auditLogsService.recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'admin.programme.created',
        outcome: AuditOutcome.SUCCESS,
      }),
    );
  });

  it('BUG-002: UpdateProgrammeDto accepts updates and null/empty clearing while rejecting unknown fields', async () => {
    const validUpdate = plainToInstance(UpdateProgrammeDto, {
      description: '',
      educationLevelId: UUID_1,
      qualificationId: UUID_2,
      streamId: null,
      disciplineId: '',
      branchId: UUID_5,
      specialisationId: null,
      defaultDurationId: UUID_7,
      defaultStudyModeId: '',
      defaultLearningModeId: null,
      creditSystemId: UUID_10,
    });
    const validErrors = await validate(validUpdate, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(validErrors).toHaveLength(0);
    expect(validUpdate.description).toBeNull();
    expect(validUpdate.disciplineId).toBeNull();
    expect(validUpdate.defaultStudyModeId).toBeNull();

    const invalidUpdate = plainToInstance(UpdateProgrammeDto, {
      nonExistentField: 'should-fail',
    });
    const invalidErrors = await validate(invalidUpdate, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(invalidErrors.length).toBeGreaterThan(0);
  });

  it('BUG-002: updateProgramme updates and clears all supported programme fields', async () => {
    const { service, prisma } = createHarness();
    const dto = plainToInstance(UpdateProgrammeDto, {
      description: 'Updated description',
      educationLevelId: UUID_1,
      qualificationId: UUID_2,
      streamId: null,
      disciplineId: UUID_4,
      branchId: null,
      specialisationId: UUID_6,
      defaultDurationId: UUID_7,
      defaultStudyModeId: UUID_8,
      defaultLearningModeId: null,
      creditSystemId: UUID_10,
    });

    await service.updateProgramme(UUID_1, dto, 'admin-1', 'corr-2');

    expect(prisma.programme.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: UUID_1 },
        data: expect.objectContaining({
          description: 'Updated description',
          educationLevelId: UUID_1,
          qualificationId: UUID_2,
          streamId: null,
          disciplineId: UUID_4,
          branchId: null,
          specialisationId: UUID_6,
          defaultDurationId: UUID_7,
          defaultStudyModeId: UUID_8,
          defaultLearningModeId: null,
          creditSystemId: UUID_10,
        }),
      }),
    );
  });
});
