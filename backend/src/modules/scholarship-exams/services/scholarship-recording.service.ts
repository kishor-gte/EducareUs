import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException, ErrorCode } from '../../../common';
import { PrismaService } from '../../../infrastructure/database/prisma.service';
import { CryptoService } from '../../../infrastructure/security/crypto.service';
import { getEncryptionKeyMaterial } from '../scholarship-exams.constants';

const STORAGE_ROOT = resolve(
  process.env.SCHOLARSHIP_RECORDING_STORAGE_DIR?.trim() ||
    join(process.cwd(), 'storage', 'scholarship-recordings'),
);
const RETENTION_DAYS = Math.max(
  7,
  Number(process.env.SCHOLARSHIP_RECORDING_RETENTION_DAYS) || 30,
);

@Injectable()
export class ScholarshipRecordingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cryptoService: CryptoService,
  ) {
    this.ensureStorageRoot();
  }

  private ensureStorageRoot(): void {
    if (!existsSync(STORAGE_ROOT)) {
      mkdirSync(STORAGE_ROOT, { recursive: true });
    }
  }

  checkStorageHealth() {
    try {
      this.ensureStorageRoot();
      return {
        available: true,
        driver: 'LOCAL_PRIVATE',
        retentionDays: RETENTION_DAYS,
      };
    } catch {
      return {
        available: false,
        driver: 'LOCAL_PRIVATE',
        retentionDays: RETENTION_DAYS,
      };
    }
  }

  async uploadChunk(params: {
    attemptId: string;
    studentUserId: string;
    sequenceNumber: number;
    mimeType: string;
    durationMs?: number;
    buffer: Buffer;
  }) {
    if (!params.buffer || params.buffer.length === 0) {
      throw new AppException('Empty recording chunk.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }

    const attempt = await this.prisma.scholarshipExamAttempt.findFirst({
      where: {
        id: params.attemptId,
        studentUserId: params.studentUserId,
      },
      select: { id: true, examId: true, status: true },
    });

    if (!attempt) {
      throw new AppException('Attempt not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const retentionExpiresAt = new Date(
      Date.now() + RETENTION_DAYS * 86400_000,
    );

    const recording = await this.prisma.scholarshipExamRecording.upsert({
      where: { attemptId: attempt.id },
      update: {},
      create: {
        attemptId: attempt.id,
        storageDriver: 'LOCAL_PRIVATE',
        mimeType: params.mimeType || 'video/webm',
        status: 'RECORDING',
        retentionExpiresAt,
      },
    });

    // Deduplicate chunk by sequenceNumber
    const existing = await this.prisma.scholarshipExamRecordingChunk.findUnique(
      {
        where: {
          recordingId_sequenceNumber: {
            recordingId: recording.id,
            sequenceNumber: params.sequenceNumber,
          },
        },
      },
    );
    if (existing) {
      return {
        chunkId: existing.id,
        recordingId: recording.id,
        sequenceNumber: existing.sequenceNumber,
        duplicate: true,
      };
    }

    this.ensureStorageRoot();
    const attemptDir = join(STORAGE_ROOT, attempt.id);
    if (!existsSync(attemptDir)) {
      mkdirSync(attemptDir, { recursive: true });
    }

    const ext = params.mimeType.includes('mp4') ? 'mp4' : 'webm';
    const fileName = `chunk-${String(params.sequenceNumber).padStart(6, '0')}.${ext}`;
    const fullPath = join(attemptDir, fileName);
    const storageKey = `${attempt.id}/${fileName}`;
    const sha256 = createHash('sha256').update(params.buffer).digest('hex');

    writeFileSync(fullPath, params.buffer);

    const chunk = await this.prisma.runInTransaction(async (tx) => {
      const created = await tx.scholarshipExamRecordingChunk.create({
        data: {
          recordingId: recording.id,
          sequenceNumber: params.sequenceNumber,
          storageKey,
          sizeBytes: params.buffer.length,
          durationMs: params.durationMs ?? null,
          sha256,
        },
      });

      const lastChunk = await tx.scholarshipExamRecordingChunk.count({
        where: { recordingId: recording.id },
      });
      const expectedSeq = params.sequenceNumber + 1;
      const gapIncrement = expectedSeq > lastChunk ? 1 : 0;

      await tx.scholarshipExamRecording.update({
        where: { id: recording.id },
        data: {
          totalChunks: { increment: 1 },
          totalBytes: { increment: params.buffer.length },
          ...(gapIncrement > 0
            ? { gapCount: { increment: gapIncrement } }
            : {}),
        },
      });

      return created;
    });

    await this.prisma.scholarshipExamProctoringSession.upsert({
      where: { attemptId: attempt.id },
      update: { recordingStatus: 'RECORDING', lastHeartbeatAt: new Date() },
      create: {
        attemptId: attempt.id,
        recordingStatus: 'RECORDING',
        cameraStatus: 'ACTIVE',
        micStatus: 'ACTIVE',
      },
    });

    return {
      chunkId: chunk.id,
      recordingId: recording.id,
      sequenceNumber: chunk.sequenceNumber,
      sizeBytes: chunk.sizeBytes,
      duplicate: false,
    };
  }

  async finalizeRecording(attemptId: string, studentUserId?: string) {
    const attempt = await this.prisma.scholarshipExamAttempt.findFirst({
      where: {
        id: attemptId,
        ...(studentUserId ? { studentUserId } : {}),
      },
      include: { recording: true },
    });
    if (!attempt?.recording) {
      return { finalized: false };
    }

    await this.prisma.scholarshipExamRecording.update({
      where: { id: attempt.recording.id },
      data: {
        status: 'COMPLETED',
        endedAt: new Date(),
      },
    });

    await this.prisma.scholarshipExamProctoringSession.updateMany({
      where: { attemptId },
      data: { recordingStatus: 'STOPPED' },
    });

    return { finalized: true, recordingId: attempt.recording.id };
  }

  /**
   * Generates a short-lived HMAC-signed private stream URL for authorized ADMIN playback.
   * Logs every access in ScholarshipExamAuditLog.
   */
  async createAuthorizedStreamUrl(recordingId: string, adminUserId: string) {
    const recording = await this.prisma.scholarshipExamRecording.findUnique({
      where: { id: recordingId },
      include: { attempt: { select: { examId: true } } },
    });
    if (!recording) {
      throw new AppException('Recording not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5 min TTL
    const payload = `${recordingId}:${expiresAt}`;
    const sig = this.cryptoService.hmacSha256(
      payload,
      getEncryptionKeyMaterial(),
    );

    await this.prisma.scholarshipExamAuditLog.create({
      data: {
        examId: recording.attempt.examId,
        actorUserId: adminUserId,
        action: 'RECORDING_ACCESS_SIGNED',
        targetEntity: 'ScholarshipExamRecording',
        targetRecordId: recordingId,
        metadataJson: { expiresAt },
      },
    });

    return {
      recordingId,
      mimeType: recording.mimeType,
      totalChunks: recording.totalChunks,
      totalBytes: recording.totalBytes,
      gapCount: recording.gapCount,
      expiresAt,
      streamPath: `/admin/scholarship-exams/recordings/${recordingId}/play?exp=${expiresAt}&sig=${sig}`,
    };
  }

  async readCombinedRecordingBuffer(
    recordingId: string,
    exp: string,
    sig: string,
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const expNum = Number(exp);
    if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) {
      throw new AppException('Recording playback link has expired.', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }

    const expectedSig = this.cryptoService.hmacSha256(
      `${recordingId}:${exp}`,
      getEncryptionKeyMaterial(),
    );
    if (!this.cryptoService.timingSafeEqualHex(expectedSig, sig)) {
      throw new AppException('Invalid recording signature.', {
        statusCode: HttpStatus.FORBIDDEN,
        code: ErrorCode.FORBIDDEN,
      });
    }

    const recording = await this.prisma.scholarshipExamRecording.findUnique({
      where: { id: recordingId },
      include: { chunks: { orderBy: { sequenceNumber: 'asc' } } },
    });
    if (!recording || recording.chunks.length === 0) {
      throw new AppException('Recording chunks not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const buffers: Buffer[] = [];
    for (const chunk of recording.chunks) {
      const fullPath = join(STORAGE_ROOT, chunk.storageKey);
      if (existsSync(fullPath)) {
        buffers.push(readFileSync(fullPath));
      }
    }

    return {
      buffer: Buffer.concat(buffers),
      mimeType: recording.mimeType || 'video/webm',
    };
  }
}
