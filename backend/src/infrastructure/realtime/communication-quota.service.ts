import { createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { HttpStatus, Injectable } from '@nestjs/common';
import { parse as parseDotenv } from 'dotenv';
import { AppException, ErrorCode } from '../../common';
import { PrismaService } from '../database/prisma.service';
import { AuditLogsService } from '../../modules/audit-logs/audit-logs.service';

export interface ActiveSubscriptionPlanInfo {
  subscriptionId: string;
  packageId: string;
  packageName: string;
  grantedSeconds: number;
  purchasedAt: string;
}

export interface CommunicationQuotaSnapshot {
  assignmentId: string;
  studentUserId: string;
  counselorUserId: string;
  freeQuotaSeconds: number;
  freeUsedSeconds: number;
  paidQuotaSeconds: number;
  paidUsedSeconds: number;
  totalQuotaSeconds: number;
  totalUsedSeconds: number;
  remainingSeconds: number;
  isExhausted: boolean;
  hasPaidPlan: boolean;
  activePlan: ActiveSubscriptionPlanInfo | null;
}

@Injectable()
export class CommunicationQuotaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private getRazorpayCredentials(): { keyId: string; keySecret: string } {
    let keyId = (
      process.env['razorpay.key.id'] ??
      process.env.RAZORPAY_KEY_ID ??
      ''
    ).trim();
    let keySecret = (
      process.env['razorpay.key.secret'] ??
      process.env.RAZORPAY_KEY_SECRET ??
      ''
    ).trim();

    if (!keyId || !keySecret) {
      for (const candidatePath of [
        resolve(process.cwd(), '.env'),
        resolve(process.cwd(), 'backend/.env'),
      ]) {
        if (!existsSync(candidatePath)) {
          continue;
        }
        const parsed = parseDotenv(readFileSync(candidatePath, 'utf8'));
        keyId = (
          keyId ||
          parsed['razorpay.key.id'] ||
          parsed.RAZORPAY_KEY_ID ||
          ''
        ).trim();
        keySecret = (
          keySecret ||
          parsed['razorpay.key.secret'] ||
          parsed.RAZORPAY_KEY_SECRET ||
          ''
        ).trim();
        if (keyId && keySecret) {
          break;
        }
      }
    }

    if (!keyId || !keySecret) {
      throw new AppException('Razorpay payment gateway is not configured.', {
        statusCode: HttpStatus.SERVICE_UNAVAILABLE,
        code: ErrorCode.SERVICE_UNAVAILABLE,
      });
    }

    return { keyId, keySecret };
  }

  private toSnapshot(
    row: {
      id: string;
      studentUserId: string;
      counselorUserId: string;
      freeQuotaSeconds: number;
      freeUsedSeconds: number;
      paidQuotaSeconds: number;
      paidUsedSeconds: number;
    },
    activeSub?: {
      id: string;
      packageId: string;
      packageName: string;
      grantedSeconds: number;
      purchasedAt: Date;
    } | null,
  ): CommunicationQuotaSnapshot {
    const totalQuotaSeconds = row.freeQuotaSeconds + row.paidQuotaSeconds;
    const totalUsedSeconds = row.freeUsedSeconds + row.paidUsedSeconds;
    const remainingSeconds = Math.max(0, totalQuotaSeconds - totalUsedSeconds);
    const hasPaidRemaining = row.paidQuotaSeconds - row.paidUsedSeconds > 0;
    const isExhausted = remainingSeconds <= 0;

    return {
      assignmentId: row.id,
      studentUserId: row.studentUserId,
      counselorUserId: row.counselorUserId,
      freeQuotaSeconds: row.freeQuotaSeconds,
      freeUsedSeconds: row.freeUsedSeconds,
      paidQuotaSeconds: row.paidQuotaSeconds,
      paidUsedSeconds: row.paidUsedSeconds,
      totalQuotaSeconds,
      totalUsedSeconds,
      remainingSeconds,
      isExhausted,
      hasPaidPlan: row.paidQuotaSeconds > 0,
      activePlan:
        !isExhausted && hasPaidRemaining && activeSub
          ? {
              subscriptionId: activeSub.id,
              packageId: activeSub.packageId,
              packageName: activeSub.packageName,
              grantedSeconds: activeSub.grantedSeconds,
              purchasedAt: activeSub.purchasedAt.toISOString(),
            }
          : null,
    };
  }

  private async getActiveSubscription(studentUserId: string) {
    return this.prisma.studentSubscription.findFirst({
      where: { studentUserId, status: 'ACTIVE' },
      orderBy: { purchasedAt: 'desc' },
      select: {
        id: true,
        packageId: true,
        packageName: true,
        grantedSeconds: true,
        purchasedAt: true,
      },
    });
  }

  async getQuotaByAssignmentId(
    assignmentId: string,
  ): Promise<CommunicationQuotaSnapshot | null> {
    const row = await this.prisma.counselorAssignment.findUnique({
      where: { id: assignmentId },
      select: {
        id: true,
        studentUserId: true,
        counselorUserId: true,
        freeQuotaSeconds: true,
        freeUsedSeconds: true,
        paidQuotaSeconds: true,
        paidUsedSeconds: true,
      },
    });
    if (!row) return null;
    const activeSub = await this.getActiveSubscription(row.studentUserId);
    return this.toSnapshot(row, activeSub);
  }

  async getQuotaForStudent(
    studentUserId: string,
  ): Promise<CommunicationQuotaSnapshot | null> {
    const row = await this.prisma.counselorAssignment.findUnique({
      where: { studentUserId },
      select: {
        id: true,
        studentUserId: true,
        counselorUserId: true,
        freeQuotaSeconds: true,
        freeUsedSeconds: true,
        paidQuotaSeconds: true,
        paidUsedSeconds: true,
      },
    });
    if (!row) return null;
    const activeSub = await this.getActiveSubscription(row.studentUserId);
    return this.toSnapshot(row, activeSub);
  }

  async consumeSeconds(
    assignmentId: string,
    requestedSeconds: number,
    options?: { isChatTick?: boolean },
  ): Promise<CommunicationQuotaSnapshot | null> {
    const safeSeconds = Math.max(0, Math.floor(requestedSeconds));

    return this.prisma.runInTransaction(async (tx) => {
      const row = await tx.counselorAssignment.findUnique({
        where: { id: assignmentId },
        select: {
          id: true,
          studentUserId: true,
          counselorUserId: true,
          freeQuotaSeconds: true,
          freeUsedSeconds: true,
          paidQuotaSeconds: true,
          paidUsedSeconds: true,
          lastChatTickAt: true,
        },
      });
      if (!row) return null;

      let toConsume = safeSeconds;
      const now = new Date();

      if (options?.isChatTick) {
        if (
          row.lastChatTickAt &&
          now.getTime() - row.lastChatTickAt.getTime() < 3000
        ) {
          const activeSub = await tx.studentSubscription.findFirst({
            where: { studentUserId: row.studentUserId, status: 'ACTIVE' },
            orderBy: { purchasedAt: 'desc' },
            select: {
              id: true,
              packageId: true,
              packageName: true,
              grantedSeconds: true,
              purchasedAt: true,
            },
          });
          return this.toSnapshot(row, activeSub);
        }
        toConsume = Math.min(10, Math.max(0, safeSeconds));
      }

      const freeRemaining = Math.max(
        0,
        row.freeQuotaSeconds - row.freeUsedSeconds,
      );
      const paidRemaining = Math.max(
        0,
        row.paidQuotaSeconds - row.paidUsedSeconds,
      );

      const addToFree = Math.min(freeRemaining, toConsume);
      const leftover = toConsume - addToFree;
      const addToPaid = Math.min(paidRemaining, leftover);

      const updated = await tx.counselorAssignment.update({
        where: { id: row.id },
        data: {
          freeUsedSeconds: row.freeUsedSeconds + addToFree,
          paidUsedSeconds: row.paidUsedSeconds + addToPaid,
          ...(options?.isChatTick ? { lastChatTickAt: now } : {}),
        },
        select: {
          id: true,
          studentUserId: true,
          counselorUserId: true,
          freeQuotaSeconds: true,
          freeUsedSeconds: true,
          paidQuotaSeconds: true,
          paidUsedSeconds: true,
        },
      });

      const paidExhausted =
        updated.paidQuotaSeconds > 0 &&
        updated.paidUsedSeconds >= updated.paidQuotaSeconds;

      if (paidExhausted) {
        await tx.studentSubscription.updateMany({
          where: {
            studentUserId: row.studentUserId,
            status: 'ACTIVE',
          },
          data: { status: 'EXHAUSTED' },
        });
      }

      const activeSub = paidExhausted
        ? null
        : await tx.studentSubscription.findFirst({
            where: { studentUserId: row.studentUserId, status: 'ACTIVE' },
            orderBy: { purchasedAt: 'desc' },
            select: {
              id: true,
              packageId: true,
              packageName: true,
              grantedSeconds: true,
              purchasedAt: true,
            },
          });

      return this.toSnapshot(updated, activeSub);
    });
  }

  async listActivePackages() {
    return this.prisma.subscriptionPackage.findMany({
      where: { isActive: true },
      orderBy: [
        { isPopular: 'desc' },
        { sortOrder: 'asc' },
        { priceInRupees: 'asc' },
      ],
      select: {
        id: true,
        name: true,
        durationMinutes: true,
        priceInRupees: true,
        descriptionPoints: true,
        isPopular: true,
      },
    });
  }

  async listStudentSubscriptions(studentUserId: string) {
    return this.prisma.studentSubscription.findMany({
      where: { studentUserId },
      orderBy: { purchasedAt: 'desc' },
      select: {
        id: true,
        packageId: true,
        packageName: true,
        grantedSeconds: true,
        priceInRupees: true,
        status: true,
        purchasedAt: true,
      },
    });
  }

  async createRazorpayOrder(studentUserId: string, packageId: string) {
    const { keyId, keySecret } = this.getRazorpayCredentials();

    const [pkg, assignment, student] = await Promise.all([
      this.prisma.subscriptionPackage.findUnique({ where: { id: packageId } }),
      this.prisma.counselorAssignment.findUnique({
        where: { studentUserId },
        select: { id: true },
      }),
      this.prisma.user.findUnique({
        where: { id: studentUserId },
        select: {
          email: true,
          mobileNumber: true,
          userProfile: { select: { fullName: true } },
        },
      }),
    ]);

    if (!pkg || !pkg.isActive) {
      throw new AppException(
        'Selected subscription package is not available.',
        {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        },
      );
    }

    if (!assignment) {
      throw new AppException(
        'No counselor assigned yet. Please wait for counselor assignment before subscribing.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const amountPaise = Math.max(100, pkg.priceInRupees * 100);
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: `edu_${studentUserId.slice(0, 8)}_${Date.now()}`,
        notes: {
          studentUserId,
          packageId: pkg.id,
          packageName: pkg.name,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new AppException(
        `Unable to initialize Razorpay payment order${errText ? `: ${errText}` : '.'}`,
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    const order = (await response.json()) as {
      id: string;
      amount: number;
      currency: string;
    };

    return {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      package: {
        id: pkg.id,
        name: pkg.name,
        durationMinutes: pkg.durationMinutes,
        priceInRupees: pkg.priceInRupees,
      },
      prefill: {
        name: student?.userProfile?.fullName ?? 'Student',
        email: student?.email ?? undefined,
        contact: student?.mobileNumber ?? undefined,
      },
    };
  }

  async verifyRazorpayPaymentAndActivate(params: {
    studentUserId: string;
    packageId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    correlationId?: string;
  }) {
    const { keySecret } = this.getRazorpayCredentials();

    const expectedSig = createHmac('sha256', keySecret)
      .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
      .digest('hex');

    const providedBuf = Buffer.from(params.razorpaySignature, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (
      providedBuf.length !== expectedBuf.length ||
      !timingSafeEqual(providedBuf, expectedBuf)
    ) {
      throw new AppException('Invalid Razorpay payment signature.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    // Idempotency check if payment was already verified
    const existing = await this.prisma.studentSubscription.findUnique({
      where: { razorpayPaymentId: params.razorpayPaymentId },
      select: {
        id: true,
        packageId: true,
        packageName: true,
        grantedSeconds: true,
        priceInRupees: true,
        status: true,
        purchasedAt: true,
      },
    });
    if (existing) {
      const quota = await this.getQuotaForStudent(params.studentUserId);
      return { subscription: existing, quota: quota! };
    }

    return this.subscribeStudentToPackage(
      params.studentUserId,
      params.packageId,
      params.correlationId,
      {
        razorpayOrderId: params.razorpayOrderId,
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature: params.razorpaySignature,
      },
    );
  }

  async subscribeStudentToPackage(
    studentUserId: string,
    packageId: string,
    correlationId?: string,
    paymentMeta?: {
      razorpayOrderId?: string;
      razorpayPaymentId?: string;
      razorpaySignature?: string;
    },
  ) {
    const pkg = await this.prisma.subscriptionPackage.findUnique({
      where: { id: packageId },
    });

    if (!pkg || !pkg.isActive) {
      throw new AppException(
        'Selected subscription package is not available.',
        {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        },
      );
    }

    const grantedSeconds = Math.max(60, pkg.durationMinutes * 60);

    const result = await this.prisma.runInTransaction(async (tx) => {
      const assignment = await tx.counselorAssignment.findUnique({
        where: { studentUserId },
        select: { id: true, paidQuotaSeconds: true },
      });

      if (!assignment) {
        throw new AppException(
          'No counselor assigned yet. Please wait for counselor assignment before subscribing.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.BAD_REQUEST,
          },
        );
      }

      const subscription = await tx.studentSubscription.create({
        data: {
          studentUserId,
          packageId: pkg.id,
          packageName: pkg.name,
          grantedSeconds,
          priceInRupees: pkg.priceInRupees,
          status: 'ACTIVE',
          razorpayOrderId: paymentMeta?.razorpayOrderId,
          razorpayPaymentId: paymentMeta?.razorpayPaymentId,
          razorpaySignature: paymentMeta?.razorpaySignature,
        },
        select: {
          id: true,
          packageId: true,
          packageName: true,
          grantedSeconds: true,
          priceInRupees: true,
          status: true,
          purchasedAt: true,
        },
      });

      const updatedAssignment = await tx.counselorAssignment.update({
        where: { id: assignment.id },
        data: {
          paidQuotaSeconds: assignment.paidQuotaSeconds + grantedSeconds,
        },
        select: {
          id: true,
          studentUserId: true,
          counselorUserId: true,
          freeQuotaSeconds: true,
          freeUsedSeconds: true,
          paidQuotaSeconds: true,
          paidUsedSeconds: true,
        },
      });

      return {
        subscription,
        quota: this.toSnapshot(updatedAssignment, subscription),
      };
    });

    await this.auditLogsService.recordAudit({
      actorId: studentUserId,
      actorRole: 'STUDENT',
      action: paymentMeta?.razorpayPaymentId
        ? 'STUDENT_SUBSCRIPTION_PAID'
        : 'STUDENT_SUBSCRIPTION_ACTIVATED',
      targetEntity: 'StudentSubscription',
      targetRecordId: result.subscription.id,
      correlationId,
      metadata: {
        packageId: pkg.id,
        packageName: pkg.name,
        durationMinutes: pkg.durationMinutes,
        priceInRupees: pkg.priceInRupees,
        razorpayOrderId: paymentMeta?.razorpayOrderId,
        razorpayPaymentId: paymentMeta?.razorpayPaymentId,
      },
    });

    return result;
  }
}
