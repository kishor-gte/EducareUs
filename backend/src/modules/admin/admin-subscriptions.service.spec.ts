import type { PrismaService } from '../../infrastructure/database/prisma.service';
import type { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AdminSubscriptionsService } from './admin-subscriptions.service';

describe('AdminSubscriptionsService (Phase 08: BUG-059)', () => {
  function createHarness(overrides?: {
    subscriptionCount?: number;
    paymentOrderCount?: number;
  }) {
    const prisma = {
      subscriptionPackage: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'pkg-1',
          name: 'Gold Plan',
          priceInRupees: 499,
          isActive: true,
        }),
        delete: jest.fn().mockResolvedValue({ id: 'pkg-1' }),
        update: jest.fn(({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({ id: 'pkg-1', name: 'Gold Plan', ...data }),
        ),
      },
      studentSubscription: {
        count: jest.fn().mockResolvedValue(overrides?.subscriptionCount ?? 0),
      },
      paymentOrder: {
        count: jest.fn().mockResolvedValue(overrides?.paymentOrderCount ?? 0),
      },
    } as unknown as PrismaService;

    const auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogsService;

    const service = new AdminSubscriptionsService(prisma, auditLogsService);
    return { service, prisma };
  }

  it('BUG-059: blocks deleting a package that has existing student subscriptions', async () => {
    const { service, prisma } = createHarness({ subscriptionCount: 2 });

    await expect(service.deletePackage('pkg-1', 'admin-1')).rejects.toThrow(
      'This package has existing student subscriptions or payment records and cannot be deleted.',
    );
    expect(prisma.subscriptionPackage.delete).not.toHaveBeenCalled();
  });

  it('BUG-059: blocks deleting a package that has existing payment orders', async () => {
    const { service, prisma } = createHarness({ paymentOrderCount: 1 });

    await expect(service.deletePackage('pkg-1', 'admin-1')).rejects.toThrow(
      'cannot be deleted',
    );
    expect(prisma.subscriptionPackage.delete).not.toHaveBeenCalled();
  });

  it('BUG-059: allows deleting an unused package', async () => {
    const { service, prisma } = createHarness();

    const res = await service.deletePackage('pkg-1', 'admin-1');
    expect(res).toEqual({ id: 'pkg-1', deleted: true });
    expect(prisma.subscriptionPackage.delete).toHaveBeenCalledWith({
      where: { id: 'pkg-1' },
    });
  });

  it('BUG-059: allows safe deactivation without deleting subscriptions', async () => {
    const { service, prisma } = createHarness({ subscriptionCount: 5 });

    const res = await service.updatePackage(
      'pkg-1',
      { isActive: false },
      'admin-1',
    );
    expect(res.isActive).toBe(false);
    expect(prisma.subscriptionPackage.delete).not.toHaveBeenCalled();
  });
});
