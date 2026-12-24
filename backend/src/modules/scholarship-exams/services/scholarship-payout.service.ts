import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../../common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { CryptoService } from '../../../infrastructure/security/crypto.service';
import { MessagesGateway } from '../../../infrastructure/realtime/messages.gateway';
import type {
  RecordScholarshipPayoutDto,
  ReviewScholarshipClaimDto,
  SubmitScholarshipClaimDto,
} from '../dto/scholarship-exams.dto';
import {
  getEncryptionKeyMaterial,
  maskBankAccount,
  maskIfscCode,
  maskUpiId,
} from '../scholarship-exams.constants';

@Injectable()
export class ScholarshipPayoutService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: CryptoService,
    private readonly messagesGateway: MessagesGateway,
  ) {}

  async submitStudentClaim(
    studentUserId: string,
    examId: string,
    dto: SubmitScholarshipClaimDto,
  ) {
    const winner = await this.prisma.scholarshipWinner.findFirst({
      where: {
        examId,
        studentUserId,
        isDisqualified: false,
        exam: { status: 'RESULTS_PUBLISHED' },
      },
      include: { claim: true, exam: true },
    });

    if (!winner) {
      throw new AppException(
        'No eligible published scholarship winner record found for your account.',
        {
          statusCode: HttpStatus.FORBIDDEN,
          code: ErrorCode.FORBIDDEN,
        },
      );
    }

    if (winner.claim && winner.claim.status === 'PAID') {
      throw new AppException('This scholarship has already been paid.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }

    if (!dto.bankAccountNumber?.trim() && !dto.upiId?.trim()) {
      throw new AppException(
        'Provide either bank account number + IFSC code or a valid UPI ID.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    if (dto.bankAccountNumber?.trim() && !dto.ifscCode?.trim()) {
      throw new AppException(
        'IFSC code is required when providing a bank account number.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    if (
      dto.isMinor &&
      (!dto.guardianName?.trim() || !dto.guardianConsentGiven)
    ) {
      throw new AppException(
        'Guardian name and consent are required for minor scholarship claimants.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }

    const key = getEncryptionKeyMaterial();
    const cleanAcc = dto.bankAccountNumber?.replace(/\s+/g, '') ?? '';
    const cleanIfsc = dto.ifscCode?.trim().toUpperCase() ?? '';
    const cleanUpi = dto.upiId?.trim() ?? '';

    const claim = await this.prisma.scholarshipClaim.upsert({
      where: { winnerId: winner.id },
      update: {
        status: 'CLAIM_SUBMITTED',
        beneficiaryNameEncrypted: this.cryptoService.encryptAesGcm(
          dto.beneficiaryName.trim(),
          key,
        ),
        bankAccountEncrypted: cleanAcc
          ? this.cryptoService.encryptAesGcm(cleanAcc, key)
          : null,
        bankAccountLast4: cleanAcc ? maskBankAccount(cleanAcc) : null,
        ifscEncrypted: cleanIfsc
          ? this.cryptoService.encryptAesGcm(cleanIfsc, key)
          : null,
        ifscMasked: cleanIfsc ? maskIfscCode(cleanIfsc) : null,
        upiIdEncrypted: cleanUpi
          ? this.cryptoService.encryptAesGcm(cleanUpi, key)
          : null,
        upiIdMasked: cleanUpi ? maskUpiId(cleanUpi) : null,
        verificationDocUrl: dto.verificationDocUrl?.trim() || null,
        isMinor: Boolean(dto.isMinor),
        guardianName: dto.guardianName?.trim() || null,
        guardianRelation: dto.guardianRelation?.trim() || null,
        guardianConsentGiven: Boolean(dto.guardianConsentGiven),
        submittedAt: new Date(),
        rejectionReason: null,
      },
      create: {
        winnerId: winner.id,
        studentUserId,
        status: 'CLAIM_SUBMITTED',
        beneficiaryNameEncrypted: this.cryptoService.encryptAesGcm(
          dto.beneficiaryName.trim(),
          key,
        ),
        bankAccountEncrypted: cleanAcc
          ? this.cryptoService.encryptAesGcm(cleanAcc, key)
          : null,
        bankAccountLast4: cleanAcc ? maskBankAccount(cleanAcc) : null,
        ifscEncrypted: cleanIfsc
          ? this.cryptoService.encryptAesGcm(cleanIfsc, key)
          : null,
        ifscMasked: cleanIfsc ? maskIfscCode(cleanIfsc) : null,
        upiIdEncrypted: cleanUpi
          ? this.cryptoService.encryptAesGcm(cleanUpi, key)
          : null,
        upiIdMasked: cleanUpi ? maskUpiId(cleanUpi) : null,
        verificationDocUrl: dto.verificationDocUrl?.trim() || null,
        isMinor: Boolean(dto.isMinor),
        guardianName: dto.guardianName?.trim() || null,
        guardianRelation: dto.guardianRelation?.trim() || null,
        guardianConsentGiven: Boolean(dto.guardianConsentGiven),
        submittedAt: new Date(),
      },
    });

    await this.prisma.scholarshipExamAuditLog.create({
      data: {
        examId,
        actorUserId: studentUserId,
        action: 'SCHOLARSHIP_CLAIM_SUBMITTED',
        targetEntity: 'ScholarshipClaim',
        targetRecordId: claim.id,
        metadataJson: {
          rankNumber: winner.rankNumber,
          hasBank: Boolean(cleanAcc),
          hasUpi: Boolean(cleanUpi),
          isMinor: Boolean(dto.isMinor),
        },
      },
    });

    return {
      id: claim.id,
      status: claim.status,
      bankAccountMasked: claim.bankAccountLast4,
      ifscMasked: claim.ifscMasked,
      upiIdMasked: claim.upiIdMasked,
      submittedAt: claim.submittedAt,
    };
  }

  async listClaimsForExam(examId: string) {
    const claims = await this.prisma.scholarshipClaim.findMany({
      where: { winner: { examId } },
      orderBy: { createdAt: 'desc' },
      include: {
        winner: {
          include: {
            student: {
              select: {
                id: true,
                email: true,
                userProfile: { select: { fullName: true } },
              },
            },
          },
        },
        payouts: { orderBy: { createdAt: 'desc' } },
      },
    });

    return claims.map((c) => ({
      id: c.id,
      winnerId: c.winnerId,
      rankNumber: c.winner.rankNumber,
      amountInr: Number(c.winner.amountInr),
      studentName: c.winner.student.userProfile?.fullName ?? 'Student',
      studentEmail: c.winner.student.email,
      status: c.status,
      bankAccountMasked: c.bankAccountLast4,
      ifscMasked: c.ifscMasked,
      upiIdMasked: c.upiIdMasked,
      verificationDocUrl: c.verificationDocUrl,
      isMinor: c.isMinor,
      guardianName: c.guardianName,
      guardianRelation: c.guardianRelation,
      guardianConsentGiven: c.guardianConsentGiven,
      submittedAt: c.submittedAt,
      rejectionReason: c.rejectionReason,
      payouts: c.payouts.map((p) => ({
        id: p.id,
        amountInr: Number(p.amountInr),
        mode: p.mode,
        status: p.status,
        transactionRef: p.transactionRef,
        paymentProofUrl: p.paymentProofUrl,
        receiptNumber: p.receiptNumber,
        processedAt: p.processedAt,
        failureReason: p.failureReason,
      })),
    }));
  }

  async reviewClaim(
    claimId: string,
    dto: ReviewScholarshipClaimDto,
    actorUserId: string,
  ) {
    const claim = await this.prisma.scholarshipClaim.findUnique({
      where: { id: claimId },
      include: { winner: true },
    });
    if (!claim) {
      throw new AppException('Scholarship claim not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (claim.status === 'PAID') {
      throw new AppException('Cannot modify an already paid claim.', {
        statusCode: HttpStatus.CONFLICT,
        code: ErrorCode.CONFLICT,
      });
    }

    const updated = await this.prisma.scholarshipClaim.update({
      where: { id: claimId },
      data: {
        status: dto.status,
        reviewedByUserId: actorUserId,
        reviewedAt: new Date(),
        rejectionReason: dto.rejectionReason?.trim() || null,
      },
    });

    await this.prisma.scholarshipExamAuditLog.create({
      data: {
        examId: claim.winner.examId,
        actorUserId,
        action: 'SCHOLARSHIP_CLAIM_REVIEWED',
        targetEntity: 'ScholarshipClaim',
        targetRecordId: claimId,
        metadataJson: {
          status: dto.status,
          rejectionReason: dto.rejectionReason,
        },
      },
    });

    if (this.messagesGateway.server) {
      this.messagesGateway.server
        .to(`user:${claim.studentUserId}`)
        .emit('scholarship:notification', {
          type: 'CLAIM_STATUS_UPDATED',
          examId: claim.winner.examId,
          status: dto.status,
          message: `Your scholarship claim status is now ${dto.status.replace(/_/g, ' ')}.`,
        });
    }

    return updated;
  }

  /**
   * Auditable manual bank-transfer / UPI payout workflow.
   * Never marks a payout as PAID without transactionRef and paymentProofUrl.
   * Protected by unique idempotencyKey to prevent duplicate payouts.
   */
  async recordManualPayout(
    claimId: string,
    dto: RecordScholarshipPayoutDto,
    actorUserId: string,
  ) {
    const existingByKey = await this.prisma.scholarshipPayout.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existingByKey) {
      return { payout: existingByKey, idempotentReplay: true };
    }

    const claim = await this.prisma.scholarshipClaim.findUnique({
      where: { id: claimId },
      include: { winner: true },
    });
    if (!claim) {
      throw new AppException('Scholarship claim not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    if (claim.status === 'PAID') {
      throw new AppException(
        'This scholarship claim has already been paid. Duplicate payout blocked.',
        {
          statusCode: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
        },
      );
    }

    if (dto.status === 'PAID') {
      if (!dto.transactionRef?.trim() || !dto.paymentProofUrl?.trim()) {
        throw new AppException(
          'Transaction reference and payment proof URL are strictly required before marking a scholarship as PAID.',
          {
            statusCode: HttpStatus.BAD_REQUEST,
            code: ErrorCode.VALIDATION_ERROR,
          },
        );
      }
    }

    const receiptNumber =
      dto.status === 'PAID'
        ? `EDU-SCH-${new Date().getFullYear()}-${claim.winner.rankNumber}-${Date.now().toString(36).toUpperCase()}`
        : null;

    const payout = await this.prisma.runInTransaction(async (tx) => {
      const created = await tx.scholarshipPayout.create({
        data: {
          claimId,
          idempotencyKey: dto.idempotencyKey,
          amountInr: claim.winner.amountInr,
          mode: dto.mode,
          transactionRef: dto.transactionRef?.trim() || null,
          paymentProofUrl: dto.paymentProofUrl?.trim() || null,
          receiptNumber,
          status: dto.status,
          processedByUserId: actorUserId,
          processedAt: dto.status === 'PAID' ? new Date() : null,
          failureReason: dto.failureReason?.trim() || null,
          notes: dto.notes?.trim() || null,
        },
      });

      await tx.scholarshipClaim.update({
        where: { id: claimId },
        data: { status: dto.status },
      });

      await tx.scholarshipExamAuditLog.create({
        data: {
          examId: claim.winner.examId,
          actorUserId,
          action:
            dto.status === 'PAID'
              ? 'SCHOLARSHIP_PAYOUT_COMPLETED'
              : 'SCHOLARSHIP_PAYOUT_RECORDED',
          targetEntity: 'ScholarshipPayout',
          targetRecordId: created.id,
          metadataJson: {
            mode: dto.mode,
            status: dto.status,
            amountInr: Number(claim.winner.amountInr),
            transactionRef: dto.transactionRef ?? null,
            receiptNumber,
          },
        },
      });

      return created;
    });

    if (this.messagesGateway.server) {
      this.messagesGateway.server
        .to(`user:${claim.studentUserId}`)
        .emit('scholarship:notification', {
          type: dto.status === 'PAID' ? 'PAYOUT_COMPLETED' : 'PAYOUT_UPDATED',
          examId: claim.winner.examId,
          status: dto.status,
          receiptNumber,
          message:
            dto.status === 'PAID'
              ? `Your scholarship payout of ₹${Number(claim.winner.amountInr).toLocaleString('en-IN')} has been completed.`
              : `Your scholarship payout status is now ${dto.status.replace(/_/g, ' ')}.`,
        });
    }

    return { payout, idempotentReplay: false };
  }
}
