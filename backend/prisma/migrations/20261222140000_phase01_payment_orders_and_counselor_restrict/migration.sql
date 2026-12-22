-- Phase 01: Security, Payments and Data Integrity
-- 1. Create trusted server-side payment_orders table and link student_subscriptions.payment_order_id
-- 2. Replace destructive ON DELETE CASCADE with ON DELETE RESTRICT on counselor/communication relations

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "PaymentOrderStatus" AS ENUM ('CREATED', 'VERIFIED', 'FAILED', 'CANCELLED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "payment_orders" (
    "id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "package_id" UUID NOT NULL,
    "package_name" VARCHAR(160) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "price_in_rupees" INTEGER NOT NULL,
    "amount_paise" INTEGER NOT NULL,
    "currency" VARCHAR(10) NOT NULL DEFAULT 'INR',
    "razorpay_order_id" VARCHAR(80) NOT NULL,
    "razorpay_payment_id" VARCHAR(80),
    "razorpay_signature" VARCHAR(160),
    "status" "PaymentOrderStatus" NOT NULL DEFAULT 'CREATED',
    "failure_reason" VARCHAR(255),
    "verified_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_orders_pkey" PRIMARY KEY ("id")
);

-- Ensure columns exist if payment_orders was created by an earlier migration
ALTER TABLE "payment_orders" ADD COLUMN IF NOT EXISTS "razorpay_order_id" VARCHAR(80);
ALTER TABLE "payment_orders" ADD COLUMN IF NOT EXISTS "razorpay_payment_id" VARCHAR(80);
ALTER TABLE "payment_orders" ADD COLUMN IF NOT EXISTS "razorpay_signature" VARCHAR(160);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "payment_orders_razorpay_order_id_key" ON "payment_orders"("razorpay_order_id");
CREATE UNIQUE INDEX IF NOT EXISTS "payment_orders_razorpay_payment_id_key" ON "payment_orders"("razorpay_payment_id");
CREATE INDEX IF NOT EXISTS "payment_orders_student_user_id_created_at_idx" ON "payment_orders"("student_user_id", "created_at");
CREATE INDEX IF NOT EXISTS "payment_orders_status_idx" ON "payment_orders"("status");

-- AddForeignKey for payment_orders
DO $$ BEGIN
    ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_student_user_id_fkey"
        FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "payment_orders" ADD CONSTRAINT "payment_orders_package_id_fkey"
        FOREIGN KEY ("package_id") REFERENCES "subscription_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable student_subscriptions: add nullable payment_order_id
ALTER TABLE "student_subscriptions" ADD COLUMN IF NOT EXISTS "payment_order_id" UUID;
CREATE UNIQUE INDEX IF NOT EXISTS "student_subscriptions_payment_order_id_key" ON "student_subscriptions"("payment_order_id");

DO $$ BEGIN
    ALTER TABLE "student_subscriptions" ADD CONSTRAINT "student_subscriptions_payment_order_id_fkey"
        FOREIGN KEY ("payment_order_id") REFERENCES "payment_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Replace ON DELETE CASCADE with ON DELETE RESTRICT (BUG-023: prevent permanent data loss on counselor deletion)
ALTER TABLE "counselor_assignments" DROP CONSTRAINT IF EXISTS "counselor_assignments_counselor_user_id_fkey";
ALTER TABLE "counselor_assignments" ADD CONSTRAINT "counselor_assignments_counselor_user_id_fkey"
    FOREIGN KEY ("counselor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "counselor_messages" DROP CONSTRAINT IF EXISTS "counselor_messages_assignment_id_fkey";
ALTER TABLE "counselor_messages" ADD CONSTRAINT "counselor_messages_assignment_id_fkey"
    FOREIGN KEY ("assignment_id") REFERENCES "counselor_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "counselor_messages" DROP CONSTRAINT IF EXISTS "counselor_messages_sender_user_id_fkey";
ALTER TABLE "counselor_messages" ADD CONSTRAINT "counselor_messages_sender_user_id_fkey"
    FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "admin_counselor_messages" DROP CONSTRAINT IF EXISTS "admin_counselor_messages_counselor_user_id_fkey";
ALTER TABLE "admin_counselor_messages" ADD CONSTRAINT "admin_counselor_messages_counselor_user_id_fkey"
    FOREIGN KEY ("counselor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "admin_counselor_messages" DROP CONSTRAINT IF EXISTS "admin_counselor_messages_sender_user_id_fkey";
ALTER TABLE "admin_counselor_messages" ADD CONSTRAINT "admin_counselor_messages_sender_user_id_fkey"
    FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "call_sessions" DROP CONSTRAINT IF EXISTS "call_sessions_assignment_id_fkey";
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_assignment_id_fkey"
    FOREIGN KEY ("assignment_id") REFERENCES "counselor_assignments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "call_sessions" DROP CONSTRAINT IF EXISTS "call_sessions_caller_user_id_fkey";
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_caller_user_id_fkey"
    FOREIGN KEY ("caller_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "call_sessions" DROP CONSTRAINT IF EXISTS "call_sessions_receiver_user_id_fkey";
ALTER TABLE "call_sessions" ADD CONSTRAINT "call_sessions_receiver_user_id_fkey"
    FOREIGN KEY ("receiver_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
