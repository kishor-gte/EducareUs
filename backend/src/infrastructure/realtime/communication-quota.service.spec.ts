import { createHmac } from 'node:crypto';
import type { PrismaService } from '../database/prisma.service';
import type { AuditLogsService } from '../../modules/audit-logs/audit-logs.service';
import { CommunicationQuotaService } from './communication-quota.service';

describe('CommunicationQuotaService (Phase 01: BUG-021 & BUG-022)', () => {
  const ORIGINAL_FETCH = global.fetch;

  beforeEach(() => {
    process.env['razorpay.key.id'] = 'rzp_test_12345';
    process.env['razorpay.key.secret'] = 'rzp_secret_test_abc';
  });

  afterEach(() => {
    global.fetch = ORIGINAL_FETCH;
    jest.restoreAllMocks();
  });

  function sign(
    orderId: string,
    paymentId: string,
    secret = 'rzp_secret_test_abc',
  ) {
    return createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
  }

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

    const paymentOrders = new Map<string, Record<string, unknown>>();
    const subscriptions: Array<Record<string, unknown>> = [];

    const tx = {
      counselorAssignment: {
        findUnique: jest.fn(
          (args: { where: { id?: string; studentUserId?: string } }) => {
            if (args.where.id && args.where.id !== assignment.id) {
              return Promise.resolve(null);
            }
            if (
              args.where.studentUserId &&
              args.where.studentUserId !== assignment.studentUserId
            ) {
              return Promise.resolve(null);
            }
            return Promise.resolve({ ...assignment });
          },
        ),
        update: jest.fn(
          (args: {
            data: {
              freeUsedSeconds?: number;
              paidUsedSeconds?: number;
              paidQuotaSeconds?: number | { increment: number };
              lastChatTickAt?: Date;
            };
          }) => {
            if (args.data.freeUsedSeconds !== undefined) {
              assignment.freeUsedSeconds = args.data.freeUsedSeconds;
            }
            if (args.data.paidUsedSeconds !== undefined) {
              assignment.paidUsedSeconds = args.data.paidUsedSeconds;
            }
            if (typeof args.data.paidQuotaSeconds === 'number') {
              assignment.paidQuotaSeconds = args.data.paidQuotaSeconds;
            } else if (args.data.paidQuotaSeconds?.increment !== undefined) {
              assignment.paidQuotaSeconds +=
                args.data.paidQuotaSeconds.increment;
            }
            if (args.data.lastChatTickAt !== undefined) {
              assignment.lastChatTickAt = args.data.lastChatTickAt;
            }
            return Promise.resolve({ ...assignment });
          },
        ),
      },
      paymentOrder: {
        create: jest.fn((args: { data: Record<string, unknown> }) => {
          const row: Record<string, unknown> = {
            id: `po-${paymentOrders.size + 1}`,
            ...args.data,
            createdAt: new Date(),
            updatedAt: new Date(),
          };
          paymentOrders.set(String(row.razorpayOrderId), row);
          return Promise.resolve({ ...row });
        }),
        findUnique: jest.fn((args: { where: { razorpayOrderId?: string } }) => {
          if (!args.where.razorpayOrderId) return Promise.resolve(null);
          const found = paymentOrders.get(args.where.razorpayOrderId);
          return Promise.resolve(found ? { ...found } : null);
        }),
        updateMany: jest.fn(
          (args: {
            where: { id: string; status: string };
            data: Record<string, unknown>;
          }) => {
            let count = 0;
            for (const row of paymentOrders.values()) {
              if (
                row.id === args.where.id &&
                row.status === args.where.status
              ) {
                Object.assign(row, args.data);
                count += 1;
              }
            }
            return Promise.resolve({ count });
          },
        ),
      },
      studentSubscription: {
        findFirst: jest.fn((args?: { where?: Record<string, unknown> }) => {
          const match = subscriptions.find((s) => {
            if (!args?.where) return true;
            return Object.entries(args.where).every(([k, v]) => s[k] === v);
          });
          return Promise.resolve(match ? { ...match } : null);
        }),
        findUnique: jest.fn(
          (args: { where: { razorpayPaymentId?: string } }) => {
            const match = subscriptions.find(
              (s) => s.razorpayPaymentId === args.where.razorpayPaymentId,
            );
            return Promise.resolve(match ? { ...match } : null);
          },
        ),
        create: jest.fn((args: { data: Record<string, unknown> }) => {
          const row = {
            id: `sub-${subscriptions.length + 1}`,
            ...args.data,
            purchasedAt: new Date(),
          };
          subscriptions.push(row);
          return Promise.resolve({ ...row });
        }),
        updateMany: jest.fn(() => Promise.resolve({ count: 1 })),
      },
    };

    const prisma = {
      counselorAssignment: tx.counselorAssignment,
      paymentOrder: tx.paymentOrder,
      subscriptionPackage: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      studentSubscription: tx.studentSubscription,
      user: {
        findUnique: jest.fn().mockResolvedValue({
          email: 'student@example.com',
          mobileNumber: '+919876543210',
          userProfile: { fullName: 'Test Student' },
        }),
      },
      runInTransaction: jest.fn((fn: (t: typeof tx) => Promise<unknown>) =>
        fn(tx),
      ),
    } as unknown as PrismaService;

    const auditLogsService = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditLogsService;

    const service = new CommunicationQuotaService(prisma, auditLogsService);
    return {
      service,
      assignment,
      paymentOrders,
      subscriptions,
      prisma,
      auditLogsService,
    };
  }

  function mockRazorpayFetch(responses: Array<{ ok: boolean; json: unknown }>) {
    let idx = 0;
    global.fetch = jest.fn(() => {
      const next = responses[idx] ?? responses[responses.length - 1];
      idx += 1;
      return Promise.resolve({
        ok: next.ok,
        json: () => Promise.resolve(next.json),
        text: () => Promise.resolve(JSON.stringify(next.json)),
      } as Response);
    });
  }

  it('tracks 5-minute cumulative usage across voice call (2m) and chat/video (3m)', async () => {
    const { service } = createHarness();

    const afterVoice = await service.consumeSeconds('assign-1', 120);
    expect(afterVoice?.freeUsedSeconds).toBe(120);
    expect(afterVoice?.remainingSeconds).toBe(180);
    expect(afterVoice?.isExhausted).toBe(false);

    const afterVideo = await service.consumeSeconds('assign-1', 180);
    expect(afterVideo?.freeUsedSeconds).toBe(300);
    expect(afterVideo?.remainingSeconds).toBe(0);
    expect(afterVideo?.isExhausted).toBe(true);
  });

  it('BUG-021: blocks direct activation of a paid package without Razorpay verification', async () => {
    const { service, prisma, subscriptions, assignment } = createHarness();

    (prisma.subscriptionPackage.findUnique as jest.Mock).mockResolvedValue({
      id: 'pkg-paid',
      name: 'premium',
      durationMinutes: 30,
      priceInRupees: 499,
      isActive: true,
    });

    await expect(
      service.subscribeStudentToPackage('student-1', 'pkg-paid'),
    ).rejects.toThrow(
      'Paid subscription packages require verified Razorpay payment.',
    );

    expect(subscriptions).toHaveLength(0);
    expect(assignment.paidQuotaSeconds).toBe(0);
  });

  it('BUG-021: allows free package activation once and blocks duplicate free activation', async () => {
    const { service, prisma, assignment } = createHarness();
    assignment.freeUsedSeconds = 300;

    (prisma.subscriptionPackage.findUnique as jest.Mock).mockResolvedValue({
      id: 'pkg-free',
      name: 'starter-free',
      durationMinutes: 10,
      priceInRupees: 0,
      isActive: true,
    });

    const first = await service.subscribeStudentToPackage(
      'student-1',
      'pkg-free',
    );
    expect(first.quota.paidQuotaSeconds).toBe(600);
    expect(first.subscription.priceInRupees).toBe(0);

    await expect(
      service.subscribeStudentToPackage('student-1', 'pkg-free'),
    ).rejects.toThrow('You already have this free package active.');
  });

  it('BUG-021: rejects creating a Razorpay order for a free (₹0) package', async () => {
    const { service, prisma } = createHarness();

    (prisma.subscriptionPackage.findUnique as jest.Mock).mockResolvedValue({
      id: 'pkg-free',
      name: 'starter-free',
      durationMinutes: 10,
      priceInRupees: 0,
      isActive: true,
    });

    await expect(
      service.createRazorpayOrder('student-1', 'pkg-free'),
    ).rejects.toThrow('Free packages do not require a Razorpay order.');
  });

  it('BUG-022: creates server-side PaymentOrder and activates idempotently on valid captured payment', async () => {
    const { service, prisma, assignment, subscriptions, paymentOrders } =
      createHarness();
    assignment.freeUsedSeconds = 300;

    (prisma.subscriptionPackage.findUnique as jest.Mock).mockResolvedValue({
      id: 'pkg-paid',
      name: 'premium',
      durationMinutes: 30,
      priceInRupees: 499,
      isActive: true,
    });

    mockRazorpayFetch([
      {
        ok: true,
        json: { id: 'order_123', amount: 49900, currency: 'INR' },
      },
      {
        ok: true,
        json: {
          id: 'pay_456',
          order_id: 'order_123',
          amount: 49900,
          currency: 'INR',
          status: 'captured',
        },
      },
    ]);

    const order = await service.createRazorpayOrder('student-1', 'pkg-paid');
    expect(order.orderId).toBe('order_123');
    expect(order.amount).toBe(49900);
    expect(paymentOrders.get('order_123')?.status).toBe('CREATED');

    const validSig = sign('order_123', 'pay_456');

    const first = await service.verifyRazorpayPaymentAndActivate({
      studentUserId: 'student-1',
      razorpayOrderId: 'order_123',
      razorpayPaymentId: 'pay_456',
      razorpaySignature: validSig,
    });
    expect(first.quota.paidQuotaSeconds).toBe(1800);
    expect(first.quota.activePlan?.packageId).toBe('pkg-paid');
    expect(first.alreadyProcessed).toBe(false);
    expect(paymentOrders.get('order_123')?.status).toBe('VERIFIED');
    expect(subscriptions).toHaveLength(1);

    // Duplicate replay must be idempotent and MUST NOT double-credit quota
    const replay = await service.verifyRazorpayPaymentAndActivate({
      studentUserId: 'student-1',
      razorpayOrderId: 'order_123',
      razorpayPaymentId: 'pay_456',
      razorpaySignature: validSig,
    });
    expect(replay.alreadyProcessed).toBe(true);
    expect(assignment.paidQuotaSeconds).toBe(1800);
    expect(subscriptions).toHaveLength(1);
  });

  it('BUG-022: rejects unknown order, wrong student, package substitution, and invalid signature', async () => {
    const { service, paymentOrders } = createHarness();
    paymentOrders.set('order_abc', {
      id: 'po-1',
      studentUserId: 'student-1',
      packageId: 'pkg-basic',
      packageName: 'basic',
      durationMinutes: 15,
      priceInRupees: 199,
      amountPaise: 19900,
      currency: 'INR',
      razorpayOrderId: 'order_abc',
      status: 'CREATED',
    });

    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_missing',
        razorpayPaymentId: 'pay_1',
        razorpaySignature: sign('order_missing', 'pay_1'),
      }),
    ).rejects.toThrow('Payment order not found.');

    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-other',
        razorpayOrderId: 'order_abc',
        razorpayPaymentId: 'pay_1',
        razorpaySignature: sign('order_abc', 'pay_1'),
      }),
    ).rejects.toThrow(
      'Payment order does not belong to the authenticated student.',
    );

    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        packageId: 'pkg-expensive',
        razorpayOrderId: 'order_abc',
        razorpayPaymentId: 'pay_1',
        razorpaySignature: sign('order_abc', 'pay_1'),
      }),
    ).rejects.toThrow(
      'Payment order does not match the requested subscription package.',
    );

    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_abc',
        razorpayPaymentId: 'pay_1',
        razorpaySignature: 'bad_signature',
      }),
    ).rejects.toThrow('Invalid Razorpay payment signature.');
  });

  it('BUG-022: rejects amount mismatch, pending payment, and failed payment (marks order FAILED)', async () => {
    const { service, paymentOrders, assignment } = createHarness();
    paymentOrders.set('order_amt', {
      id: 'po-1',
      studentUserId: 'student-1',
      packageId: 'pkg-paid',
      packageName: 'premium',
      durationMinutes: 30,
      priceInRupees: 499,
      amountPaise: 49900,
      currency: 'INR',
      razorpayOrderId: 'order_amt',
      status: 'CREATED',
    });

    mockRazorpayFetch([
      {
        ok: true,
        json: {
          id: 'pay_wrong_amt',
          order_id: 'order_amt',
          amount: 10000,
          currency: 'INR',
          status: 'captured',
        },
      },
    ]);
    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_amt',
        razorpayPaymentId: 'pay_wrong_amt',
        razorpaySignature: sign('order_amt', 'pay_wrong_amt'),
      }),
    ).rejects.toThrow(
      'Razorpay payment amount or currency does not match the order.',
    );

    mockRazorpayFetch([
      {
        ok: true,
        json: {
          id: 'pay_pending',
          order_id: 'order_amt',
          amount: 49900,
          currency: 'INR',
          status: 'created',
        },
      },
    ]);
    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_amt',
        razorpayPaymentId: 'pay_pending',
        razorpaySignature: sign('order_amt', 'pay_pending'),
      }),
    ).rejects.toThrow('Payment is not completed');

    mockRazorpayFetch([
      {
        ok: true,
        json: {
          id: 'pay_failed',
          order_id: 'order_amt',
          amount: 49900,
          currency: 'INR',
          status: 'failed',
          error_description: 'Insufficient funds',
        },
      },
    ]);
    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_amt',
        razorpayPaymentId: 'pay_failed',
        razorpaySignature: sign('order_amt', 'pay_failed'),
      }),
    ).rejects.toThrow('Payment failed at Razorpay.');

    expect(paymentOrders.get('order_amt')?.status).toBe('FAILED');
    expect(assignment.paidQuotaSeconds).toBe(0);
  });

  it('BUG-022: handles cancelled status updates and blocks cancelling verified orders', async () => {
    const { service, paymentOrders } = createHarness();
    paymentOrders.set('order_c', {
      id: 'po-c',
      studentUserId: 'student-1',
      packageId: 'pkg-paid',
      razorpayOrderId: 'order_c',
      status: 'CREATED',
    });

    const cancelled = await service.markPaymentOrderStatus({
      studentUserId: 'student-1',
      razorpayOrderId: 'order_c',
      status: 'CANCELLED',
      reason: 'User closed modal',
    });
    expect(cancelled.status).toBe('CANCELLED');

    await expect(
      service.verifyRazorpayPaymentAndActivate({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_c',
        razorpayPaymentId: 'pay_late',
        razorpaySignature: sign('order_c', 'pay_late'),
      }),
    ).rejects.toThrow('Payment order is cancelled and cannot be verified.');

    paymentOrders.set('order_v', {
      id: 'po-v',
      studentUserId: 'student-1',
      packageId: 'pkg-paid',
      razorpayOrderId: 'order_v',
      status: 'VERIFIED',
    });
    await expect(
      service.markPaymentOrderStatus({
        studentUserId: 'student-1',
        razorpayOrderId: 'order_v',
        status: 'CANCELLED',
      }),
    ).rejects.toThrow(
      'Cannot cancel or mark failed an already verified payment order.',
    );
  });
});
