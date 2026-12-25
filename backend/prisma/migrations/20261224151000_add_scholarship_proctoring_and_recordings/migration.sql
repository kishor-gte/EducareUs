-- AlterEnum
ALTER TYPE "ScholarshipAttemptStatus" ADD VALUE 'TERMINATED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ScholarshipViolationType" ADD VALUE 'MULTIPLE_PERSONS';
ALTER TYPE "ScholarshipViolationType" ADD VALUE 'FACE_NOT_VISIBLE';
ALTER TYPE "ScholarshipViolationType" ADD VALUE 'CAMERA_OBSTRUCTED';
ALTER TYPE "ScholarshipViolationType" ADD VALUE 'CAMERA_DISCONNECTED';
ALTER TYPE "ScholarshipViolationType" ADD VALUE 'MIC_DISCONNECTED';
ALTER TYPE "ScholarshipViolationType" ADD VALUE 'UNUSUAL_AUDIO';

-- DropIndex
DROP INDEX "scholarship_exam_attempts_exam_id_student_user_id_attempt_n_key";

-- AlterTable
ALTER TABLE "scholarship_exam_attempts" ADD COLUMN     "last_violation_at" TIMESTAMPTZ(6),
ADD COLUMN     "max_warnings" INTEGER NOT NULL DEFAULT 3,
ADD COLUMN     "terminated_at" TIMESTAMPTZ(6),
ADD COLUMN     "termination_reason" TEXT,
ADD COLUMN     "warning_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "scholarship_exam_violations" ADD COLUMN     "confidence" DECIMAL(5,3),
ADD COLUMN     "evidence_ref" VARCHAR(256),
ADD COLUMN     "is_confirmed" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "person_count" INTEGER,
ADD COLUMN     "warning_number" INTEGER;

-- CreateTable
CREATE TABLE "scholarship_exam_consents" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "policy_version" VARCHAR(32) NOT NULL DEFAULT '1.0',
    "recording_consent" BOOLEAN NOT NULL DEFAULT false,
    "proctoring_consent" BOOLEAN NOT NULL DEFAULT false,
    "single_attempt_ack" BOOLEAN NOT NULL DEFAULT false,
    "is_minor" BOOLEAN NOT NULL DEFAULT false,
    "guardian_name" VARCHAR(160),
    "guardian_consent" BOOLEAN NOT NULL DEFAULT false,
    "accommodation_request" TEXT,
    "consented_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_exam_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_proctoring_sessions" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "camera_status" VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN',
    "mic_status" VARCHAR(32) NOT NULL DEFAULT 'UNKNOWN',
    "recording_status" VARCHAR(32) NOT NULL DEFAULT 'IDLE',
    "connection_status" VARCHAR(32) NOT NULL DEFAULT 'ONLINE',
    "person_count" INTEGER NOT NULL DEFAULT 1,
    "last_violation_type" VARCHAR(48),
    "last_heartbeat_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_proctoring_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_recordings" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "storage_driver" VARCHAR(32) NOT NULL DEFAULT 'LOCAL_PRIVATE',
    "mime_type" VARCHAR(96) NOT NULL DEFAULT 'video/webm',
    "status" VARCHAR(32) NOT NULL DEFAULT 'RECORDING',
    "total_chunks" INTEGER NOT NULL DEFAULT 0,
    "total_bytes" INTEGER NOT NULL DEFAULT 0,
    "gap_count" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(6),
    "retention_expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "scholarship_exam_recordings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_recording_chunks" (
    "id" UUID NOT NULL,
    "recording_id" UUID NOT NULL,
    "sequence_number" INTEGER NOT NULL,
    "storage_key" VARCHAR(512) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "duration_ms" INTEGER,
    "sha256" VARCHAR(64) NOT NULL,
    "uploaded_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_exam_recording_chunks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_integrity_reviews" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING_REVIEW',
    "reason" TEXT,
    "student_appeal" TEXT,
    "reviewed_by_user_id" UUID,
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_integrity_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_consents_exam_id_student_user_id_key" ON "scholarship_exam_consents"("exam_id", "student_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_proctoring_sessions_attempt_id_key" ON "scholarship_exam_proctoring_sessions"("attempt_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_recordings_attempt_id_key" ON "scholarship_exam_recordings"("attempt_id");

-- CreateIndex
CREATE INDEX "scholarship_exam_recording_chunks_recording_id_sequence_num_idx" ON "scholarship_exam_recording_chunks"("recording_id", "sequence_number");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_recording_chunks_recording_id_sequence_num_key" ON "scholarship_exam_recording_chunks"("recording_id", "sequence_number");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_integrity_reviews_attempt_id_key" ON "scholarship_exam_integrity_reviews"("attempt_id");

-- CreateIndex
CREATE INDEX "scholarship_exam_integrity_reviews_status_created_at_idx" ON "scholarship_exam_integrity_reviews"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_attempts_exam_id_student_user_id_key" ON "scholarship_exam_attempts"("exam_id", "student_user_id");

-- AddForeignKey
ALTER TABLE "scholarship_exam_proctoring_sessions" ADD CONSTRAINT "scholarship_exam_proctoring_sessions_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "scholarship_exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_recordings" ADD CONSTRAINT "scholarship_exam_recordings_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "scholarship_exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_recording_chunks" ADD CONSTRAINT "scholarship_exam_recording_chunks_recording_id_fkey" FOREIGN KEY ("recording_id") REFERENCES "scholarship_exam_recordings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_integrity_reviews" ADD CONSTRAINT "scholarship_exam_integrity_reviews_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "scholarship_exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
