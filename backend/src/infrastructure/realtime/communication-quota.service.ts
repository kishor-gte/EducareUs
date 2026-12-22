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

    if (pkg.priceInRupees <= 0) {
      throw new AppException(
        'Free packages do not require a Razorpay order. Use free package activation instead.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const amountPaise = pkg.priceInRupees * 100;
    const currency = 'INR';
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency,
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

    if (order.amount !== amountPaise || order.currency !== currency) {
      throw new AppException(
        'Razorpay returned an unexpected order amount or currency.',
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    await this.prisma.paymentOrder.create({
      data: {
        studentUserId,
        packageId: pkg.id,
        packageName: pkg.name,
        durationMinutes: pkg.durationMinutes,
        priceInRupees: pkg.priceInRupees,
        amountPaise: order.amount,
        currency: order.currency,
        razorpayOrderId: order.id,
        status: 'CREATED',
      },
    });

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

  private async fetchRazorpayPaymentDetails(
    razorpayPaymentId: string,
    keyId: string,
    keySecret: string,
  ): Promise<{
    id: string;
    order_id?: string | null;
    amount: number;
    currency: string;
    status: string;
    error_description?: string | null;
  }> {
    const basicAuth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const response = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Basic ${basicAuth}`,
        },
      },
    );

    if (!response.ok) {
      throw new AppException(
        'Unable to confirm payment status with Razorpay. Please try again.',
        {
          statusCode: HttpStatus.BAD_GATEWAY,
          code: ErrorCode.PROVIDER_UNAVAILABLE,
        },
      );
    }

    return (await response.json()) as {
      id: string;
      order_id?: string | null;
      amount: number;
      currency: string;
      status: string;
      error_description?: string | null;
    };
  }

  async markPaymentOrderStatus(params: {
    studentUserId: string;
    razorpayOrderId: string;
    status: 'FAILED' | 'CANCELLED';
    reason?: string;
    correlationId?: string;
  }) {
    const order = await this.prisma.paymentOrder.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
    });

    if (!order) {
      throw new AppException('Payment order not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (order.studentUserId !== params.studentUserId) {
      throw new AppException(
        'You are not authorized to modify this payment order.',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.FORBIDDEN,
        },
      );
    }

    if (order.status === 'VERIFIED') {
      throw new AppException(
        'Cannot cancel or mark failed an already verified payment order.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    const updated = await this.prisma.paymentOrder.updateMany({
      where: { id: order.id, status: 'CREATED' },
      data: {
        status: params.status,
        failureReason: params.reason?.slice(0, 255) ?? null,
      },
    });

    if (updated.count > 0) {
      await this.auditLogsService.recordAudit({
        actorId: params.studentUserId,
        actorRole: 'STUDENT',
        action:
          params.status === 'FAILED'
            ? 'STUDENT_PAYMENT_FAILED'
            : 'STUDENT_PAYMENT_CANCELLED',
        targetEntity: 'PaymentOrder',
        targetRecordId: order.id,
        correlationId: params.correlationId,
        metadata: {
          razorpayOrderId: order.razorpayOrderId,
          packageId: order.packageId,
          reason: params.reason ?? null,
        },
      });
    }

    return {
      orderId: order.razorpayOrderId,
      status: updated.count > 0 ? params.status : order.status,
    };
  }

  async verifyRazorpayPaymentAndActivate(params: {
    studentUserId: string;
    packageId?: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    correlationId?: string;
  }) {
    const { keyId, keySecret } = this.getRazorpayCredentials();

    // 1. Load trusted server-side payment order bound to student, package, amount & currency
    const paymentOrder = await this.prisma.paymentOrder.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
    });

    if (!paymentOrder) {
      throw new AppException('Payment order not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    if (paymentOrder.studentUserId !== params.studentUserId) {
      throw new AppException(
        'Payment order does not belong to the authenticated student.',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.FORBIDDEN,
        },
      );
    }

    if (params.packageId && params.packageId !== paymentOrder.packageId) {
      throw new AppException(
        'Payment order does not match the requested subscription package.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    // 2. Verify HMAC-SHA256 signature before any state check/transition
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

    // 3. Idempotency / duplicate handling on already-processed orders or payments
    if (paymentOrder.status === 'VERIFIED') {
      if (paymentOrder.razorpayPaymentId === params.razorpayPaymentId) {
        const existingSub = await this.prisma.studentSubscription.findUnique({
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
        if (existingSub) {
          const quota = await this.getQuotaForStudent(params.studentUserId);
          return {
            subscription: existingSub,
            quota: quota!,
            alreadyProcessed: true,
          };
        }
      }
      throw new AppException('This payment order has already been processed.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }

    if (
      paymentOrder.status === 'FAILED' ||
      paymentOrder.status === 'CANCELLED'
    ) {
      throw new AppException(
        `Payment order is ${paymentOrder.status.toLowerCase()} and cannot be verified.`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const existingPaymentSub = await this.prisma.studentSubscription.findUnique(
      {
        where: { razorpayPaymentId: params.razorpayPaymentId },
        select: {
          id: true,
          studentUserId: true,
          packageId: true,
          packageName: true,
          grantedSeconds: true,
          priceInRupees: true,
          status: true,
          purchasedAt: true,
        },
      },
    );
    if (existingPaymentSub) {
      if (existingPaymentSub.studentUserId !== params.studentUserId) {
        throw new AppException(
          'Payment ID is already associated with another account.',
          {
            statusCode: HttpStatus.CONFLICT,
            code: ErrorCode.CONFLICT,
          },
        );
      }
      const quota = await this.getQuotaForStudent(params.studentUserId);
      return {
        subscription: {
          id: existingPaymentSub.id,
          packageId: existingPaymentSub.packageId,
          packageName: existingPaymentSub.packageName,
          grantedSeconds: existingPaymentSub.grantedSeconds,
          priceInRupees: existingPaymentSub.priceInRupees,
          status: existingPaymentSub.status,
          purchasedAt: existingPaymentSub.purchasedAt,
        },
        quota: quota!,
        alreadyProcessed: true,
      };
    }

    // 4. Confirm payment details directly with Razorpay server-side API
    const paymentDetails = await this.fetchRazorpayPaymentDetails(
      params.razorpayPaymentId,
      keyId,
      keySecret,
    );

    if (paymentDetails.order_id !== paymentOrder.razorpayOrderId) {
      throw new AppException(
        'Razorpay payment does not belong to this order.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    if (
      paymentDetails.amount !== paymentOrder.amountPaise ||
      paymentDetails.currency !== paymentOrder.currency
    ) {
      throw new AppException(
        'Razorpay payment amount or currency does not match the order.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    if (paymentDetails.status === 'failed') {
      await this.prisma.paymentOrder.updateMany({
        where: { id: paymentOrder.id, status: 'CREATED' },
        data: {
          status: 'FAILED',
          razorpayPaymentId: params.razorpayPaymentId,
          failureReason:
            paymentDetails.error_description?.slice(0, 255) ?? 'Payment failed',
        },
      });
      throw new AppException('Payment failed at Razorpay. Please try again.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    if (
      paymentDetails.status !== 'captured' &&
      paymentDetails.status !== 'authorized'
    ) {
      throw new AppException(
        `Payment is not completed (current status: ${paymentDetails.status}).`,
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    // 5. Atomically mark PaymentOrder VERIFIED, create StudentSubscription, and credit quota
    const grantedSeconds = Math.max(60, paymentOrder.durationMinutes * 60);

    const txResult = await this.prisma.runInTransaction(async (tx) => {
      const transitioned = await tx.paymentOrder.updateMany({
        where: { id: paymentOrder.id, status: 'CREATED' },
        data: {
          status: 'VERIFIED',
          razorpayPaymentId: params.razorpayPaymentId,
          razorpaySignature: params.razorpaySignature,
          verifiedAt: new Date(),
        },
      });

      if (transitioned.count === 0) {
        const already = await tx.studentSubscription.findUnique({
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
        if (already) {
          const assignment = await tx.counselorAssignment.findUnique({
            where: { studentUserId: params.studentUserId },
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
            subscription: already,
            quota: this.toSnapshot(assignment!, already),
            alreadyProcessed: true,
          };
        }
        throw new AppException(
          'This payment order has already been processed.',
          {
            statusCode: HttpStatus.CONFLICT,
            code: ErrorCode.CONFLICT,
          },
        );
      }

      const assignment = await tx.counselorAssignment.findUnique({
        where: { studentUserId: params.studentUserId },
        select: { id: true },
      });

      if (!assignment) {
        throw new AppException(
          'No counselor assigned yet. Please contact support to assign a counselor and activate your paid plan.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.BAD_REQUEST,
          },
        );
      }

      const subscription = await tx.studentSubscription.create({
        data: {
          studentUserId: params.studentUserId,
          packageId: paymentOrder.packageId,
          paymentOrderId: paymentOrder.id,
          packageName: paymentOrder.packageName,
          grantedSeconds,
          priceInRupees: paymentOrder.priceInRupees,
          status: 'ACTIVE',
          razorpayOrderId: paymentOrder.razorpayOrderId,
          razorpayPaymentId: params.razorpayPaymentId,
          razorpaySignature: params.razorpaySignature,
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
          paidQuotaSeconds: { increment: grantedSeconds },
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
        alreadyProcessed: false,
      };
    });

    if (!txResult.alreadyProcessed) {
      await this.auditLogsService.recordAudit({
        actorId: params.studentUserId,
        actorRole: 'STUDENT',
        action: 'STUDENT_SUBSCRIPTION_PAID',
        targetEntity: 'StudentSubscription',
        targetRecordId: txResult.subscription.id,
        correlationId: params.correlationId,
        metadata: {
          paymentOrderId: paymentOrder.id,
          packageId: paymentOrder.packageId,
          packageName: paymentOrder.packageName,
          durationMinutes: paymentOrder.durationMinutes,
          priceInRupees: paymentOrder.priceInRupees,
          amountPaise: paymentOrder.amountPaise,
          currency: paymentOrder.currency,
          razorpayOrderId: paymentOrder.razorpayOrderId,
          razorpayPaymentId: params.razorpayPaymentId,
        },
      });
    }

    return txResult;
  }

  /**
   * Free package activation ONLY.
   * Paid packages MUST go through createRazorpayOrder -> verifyRazorpayPaymentAndActivate.
   */
  async subscribeStudentToPackage(
    studentUserId: string,
    packageId: string,
    correlationId?: string,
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

    if (pkg.priceInRupees > 0) {
      throw new AppException(
        'Paid subscription packages require verified Razorpay payment.',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.FORBIDDEN,
        },
      );
    }

    const grantedSeconds = Math.max(60, pkg.durationMinutes * 60);

    const result = await this.prisma.runInTransaction(async (tx) => {
      const assignment = await tx.counselorAssignment.findUnique({
        where: { studentUserId },
        select: { id: true },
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

      const duplicateFree = await tx.studentSubscription.findFirst({
        where: {
          studentUserId,
          packageId: pkg.id,
          priceInRupees: 0,
          status: 'ACTIVE',
        },
        select: { id: true },
      });

      if (duplicateFree) {
        throw new AppException('You already have this free package active.', {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        });
      }

      const subscription = await tx.studentSubscription.create({
        data: {
          studentUserId,
          packageId: pkg.id,
          packageName: pkg.name,
          grantedSeconds,
          priceInRupees: 0,
          status: 'ACTIVE',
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
          paidQuotaSeconds: { increment: grantedSeconds },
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
      action: 'STUDENT_SUBSCRIPTION_ACTIVATED',
      targetEntity: 'StudentSubscription',
      targetRecordId: result.subscription.id,
      correlationId,
      metadata: {
        packageId: pkg.id,
        packageName: pkg.name,
        durationMinutes: pkg.durationMinutes,
        priceInRupees: 0,
      },
    });

    return result;
  }
}
