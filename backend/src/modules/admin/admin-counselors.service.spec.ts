import { AccountStatus } from '../../generated/prisma/client';
import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { PasswordService } from '../../infrastructure/security/password.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import type { SessionsService } from '../sessions/sessions.service';
import { AdminCounselorsService } from './admin-counselors.service';

describe('AdminCounselorsService (Phase 01: BUG-023)', () => {
  function createHarness(overrides?: {
    targetStatus?: AccountStatus;
    assignedStudents?: number;
    counselorMessages?: number;
    adminMessages?: number;
    callsAsCaller?: number;
    callsAsReceiver?: number;
  }) {
    const prisma = {
      user: {
        findUnique: jest.fn(({ where }: { where: { id: string } }) =>
          Promise.resolve({
            id: where.id,
            email: `${where.id}@educareus.in`,
            mobileNumber: '+919876543210',
            accountStatus: overrides?.targetStatus ?? AccountStatus.ACTIVE,
            deletedAt: null,
            role: { code: 'COUNSELOR' },
            userProfile: { fullName: 'Counselor Name' },
            _count: { sessions: 1 },
          }),
        ),
        update: jest.fn(
          ({
            where,
            data,
          }: {
            where: { id: string };
            data: Record<string, unknown>;
          }) => Promise.resolve({ id: where.id, ...data }),
        ),
        delete: jest.fn().mockResolvedValue({ id: 'counselor-1' }),
      },
      counselorAssignment: {
        count: jest.fn().mockResolvedValue(overrides?.assignedStudents ?? 0),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      counselorMessage: {
        count: jest.fn().mockResolvedValue(overrides?.counselorMessages ?? 0),
      },
      adminCounselorMessage: {
        count: jest.fn().mockResolvedValue(overrides?.adminMessages ?? 0),
      },
      callSession: {
        count: jest
          .fn()
          .mockResolvedValueOnce(overrides?.callsAsCaller ?? 0)
          .mockResolvedValueOnce(overrides?.callsAsReceiver ?? 0),
      },
    } as unknown as PrismaService;

    const passwordService = {} as PasswordService;
    const sessionsService = {
      revokeAllUserSessions: jest.fn().mockResolvedValue(2),
    } as unknown as SessionsService;
    const auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
      recordSecurityEvent: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogsService;

    const service = new AdminCounselorsService(
      prisma,
      passwordService,
      sessionsService,
      auditLogsService,
    );

    return { service, prisma, sessionsService, auditLogsService };
  }

  it('blocks permanent deletion when counselor has assigned students, messages, or calls', async () => {
    const { service, prisma } = createHarness({
      assignedStudents: 3,
      counselorMessages: 12,
      adminMessages: 2,
      callsAsCaller: 4,
      callsAsReceiver: 1,
    });

    await expect(
      service.deleteCounselor('counselor-1', 'admin-1', 'corr-1'),
    ).rejects.toThrow('Cannot permanently delete this counselor');

    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('allows permanent deletion when counselor has zero dependent records', async () => {
    const { service, prisma, sessionsService } = createHarness();

    const result = await service.deleteCounselor(
      'counselor-1',
      'admin-1',
      'corr-2',
    );
    expect(result).toEqual({ userId: 'counselor-1', deleted: true });
    expect(sessionsService.revokeAllUserSessions).toHaveBeenCalled();
    expect(prisma.user.delete).toHaveBeenCalledWith({
      where: { id: 'counselor-1' },
    });
  });

  it('safely deactivates counselor and revokes sessions without deleting data', async () => {
    const { service, prisma, sessionsService, auditLogsService } =
      createHarness({ assignedStudents: 5 });

    const result = await service.deactivateCounselor(
      'counselor-1',
      { reason: 'Leaving team' },
      'admin-1',
      'corr-3',
    );

    expect(result.accountStatus).toBe(AccountStatus.DEACTIVATED);
    expect(result.revokedSessions).toBe(2);
    expect(sessionsService.revokeAllUserSessions).toHaveBeenCalled();
    expect(prisma.user.delete).not.toHaveBeenCalled();
    expect(auditLogsService.recordAudit).toHaveBeenCalled();
  });

  it('reassigns students to another ACTIVE counselor while preserving quotas and history', async () => {
    const { service, prisma } = createHarness();

    const result = await service.reassignStudents(
      'counselor-1',
      { targetCounselorUserId: 'counselor-2', reason: 'Coverage handover' },
      'admin-1',
      'corr-4',
    );

    expect(result).toEqual({
      sourceCounselorUserId: 'counselor-1',
      targetCounselorUserId: 'counselor-2',
      reassignedCount: 2,
    });
    expect(prisma.counselorAssignment.updateMany).toHaveBeenCalledWith({
      where: { counselorUserId: 'counselor-1' },
      data: { counselorUserId: 'counselor-2' },
    });
  });

  it('rejects self-reassignment', async () => {
    const { service } = createHarness();

    await expect(
      service.reassignStudents(
        'counselor-1',
        { targetCounselorUserId: 'counselor-1' },
        'admin-1',
      ),
    ).rejects.toThrow(
      'Target counselor must be different from the source counselor.',
    );
  });
});
