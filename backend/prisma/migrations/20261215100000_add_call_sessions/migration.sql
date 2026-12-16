-- CreateEnum
CREATE TYPE "CallType" AS ENUM ('VOICE', 'VIDEO');

-- CreateEnum
CREATE TYPE "CallStatus" AS ENUM (
    'INITIATED',
    'RINGING',
    'ACCEPTED',
    'CONNECTING',
    'CONNECTED',
    'RECONNECTING',
    'DECLINED',
    'CANCELLED',
    'MISSED',
    'ENDED',
    'FAILED',
    'DISCONNECTED'
);

-- CreateTable
CREATE TABLE "call_sessions" (
    "id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "caller_user_id" UUID NOT NULL,
    "receiver_user_id" UUID NOT NULL,
    "call_type" "CallType" NOT NULL,
    "status" "CallStatus" NOT NULL DEFAULT 'INITIATED',
    "initiated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ringing_at" TIMESTAMPTZ(6),
    "ring_expires_at" TIMESTAMPTZ(6),
    "accepted_at" TIMESTAMPTZ(6),
    "connected_at" TIMESTAMPTZ(6),
    "ended_at" TIMESTAMPTZ(6),
    "duration_seconds" INTEGER NOT NULL DEFAULT 0,
    "ended_by_user_id" UUID,
    "termination_reason" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "call_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "call_sessions_assignment_id_initiated_at_idx" ON "call_sessions"("assignment_id", "initiated_at");

-- CreateIndex
CREATE INDEX "call_sessions_caller_user_id_status_idx" ON "call_sessions"("caller_user_id", "status");

-- CreateIndex
CREATE INDEX "call_sessions_receiver_user_id_status_idx" ON "call_sessions"("receiver_user_id", "status");

-- CreateIndex
CREATE INDEX "call_sessions_status_ring_expires_at_idx" ON "call_sessions"("status", "ring_expires_at");

-- AddForeignKey
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "counselor_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_caller_user_id_fkey" FOREIGN KEY ("caller_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_receiver_user_id_fkey" FOREIGN KEY ("receiver_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_ended_by_user_id_fkey" FOREIGN KEY ("ended_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
