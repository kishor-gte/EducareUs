import type { PrismaService } from '../database/prisma.service';
import type { AuditLogsService } from '../../modules/audit-logs/audit-logs.service';
import { CommunicationQuotaService } from './communication-quota.service';

describe('CommunicationQuotaService (5-minute cumulative quota & subscriptions)', () => {
  function createHarness() {
    const assignment = {
      id: 'assign-1',
      studentUserId: 'student-1',
      counselorUserId: 'counselor-1',
      freeQuotaSeconds: 300,
      freeUsedSeconds: 0,
      paidQuotaSeconds: 0,
      paidUsedSeconds: 0,
      lastChatTickAt: null as Date | null,
    };

    const tx = {
      counselorAssignment: {
        findUnique: jest.fn(() => Promise.resolve({ ...assignment })),
        update: jest.fn((args: { data: Partial<typeof assignment> }) => {
          Object.assign(assignment, args.data);
          return Promise.resolve({ ...assignment });
        }),
      },
      studentSubscription: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn((args: { data: Record<string, unknown> }) =>
          Promise.resolve({
            id: 'sub-1',
            ...args.data,
            purchasedAt: new Date(),
          }),
        ),
        updateMany: jest.fn(() => Promise.resolve({ count: 1 })),
      },
    };

    const prisma = {
      counselorAssignment: tx.counselorAssignment,
      subscriptionPackage: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      studentSubscription: tx.studentSubscription,
      runInTransaction: jest.fn((fn: (t: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    } as unknown as PrismaService;

    const auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogsService;

    const service = new CommunicationQuotaService(prisma, auditLogsService);
    return { service, assignment, prisma, auditLogsService };
  }

  it('tracks 5-minute cumulative usage across voice call (2m) and chat/video (3m)', async () => {
    const { service } = createHarness();

    // 2 minutes (120s) used in voice call -> 180s (3m) remaining for chat/voice/video
    const afterVoice = await service.consumeSeconds('assign-1', 120);
    expect(afterVoice?.freeUsedSeconds).toBe(120);
    expect(afterVoice?.remainingSeconds).toBe(180);
    expect(afterVoice?.isExhausted).toBe(false);

    // Remaining 3 minutes (180s) used -> exhausted
    const afterVideo = await service.consumeSeconds('assign-1', 180);
    expect(afterVideo?.freeUsedSeconds).toBe(300);
    expect(afterVideo?.remainingSeconds).toBe(0);
    expect(afterVideo?.isExhausted).toBe(true);
  });

  it('unlocks communication dynamically when subscribing to an active package', async () => {
    const { service, assignment, prisma } = createHarness();
    assignment.freeUsedSeconds = 300;

    (prisma.subscriptionPackage.findUnique as jest.Mock).mockResolvedValue({
      id: 'pkg-1',
      name: 'premium',
      durationMinutes: 30,
      priceInRupees: 499,
      isActive: true,
    });

    const res = await service.subscribeStudentToPackage('student-1', 'pkg-1');
    expect(res.quota.paidQuotaSeconds).toBe(1800);
    expect(res.quota.remainingSeconds).toBe(1800);
    expect(res.quota.isExhausted).toBe(false);
    expect(res.quota.hasPaidPlan).toBe(true);
    expect(res.quota.activePlan?.packageId).toBe('pkg-1');
    expect(res.quota.activePlan?.packageName).toBe('premium');
  });

  it('rejects invalid Razorpay signature and verifies valid HMAC-SHA256 signature', async () => {
    const { service, prisma } = createHarness();
    process.env['razorpay.key.id'] = 'rzp_test_12345';
    process.env['razorpay.key.secret'] = 'rzp_secret_test_abc';

    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        packageId: 'pkg-1',
        razorpayOrderId: 'order_123',
        razorpayPaymentId: 'pay_456',
        razorpaySignature: 'invalid_sig',
      }),
    ).rejects.toThrow('Invalid Razorpay payment signature.');

    const { createHmac } = await import('node:crypto');
    const validSig = createHmac('sha256', 'rzp_secret_test_abc')
      .update('order_123|pay_456')
      .digest('hex');

    (prisma.subscriptionPackage.findUnique as jest.Mock).mockResolvedValue({
      id: 'pkg-1',
      name: 'premium',
      durationMinutes: 30,
      priceInRupees: 499,
      isActive: true,
    });

    const verified = await service.verifyRazorpayPaymentAndActivate({
      studentUserId: 'student-1',
      packageId: 'pkg-1',
      razorpayOrderId: 'order_123',
      razorpayPaymentId: 'pay_456',
      razorpaySignature: validSig,
    });
    expect(verified.quota.activePlan?.packageName).toBe('premium');
    expect(verified.quota.remainingSeconds).toBe(2100);
  });
});
