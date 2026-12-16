-- CreateEnum
CREATE TYPE "StudentSubscriptionStatus" AS ENUM ('ACTIVE', 'EXHAUSTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "subscription_packages" (
    "id" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "price_in_rupees" INTEGER NOT NULL,
    "description_points" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_popular" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscription_packages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscription_packages_is_active_is_popular_idx" ON "subscription_packages"("is_active", "is_popular");

-- AlterTable
ALTER TABLE "counselor_assignments"
ADD COLUMN "free_quota_seconds" INTEGER NOT NULL DEFAULT 300,
ADD COLUMN "free_used_seconds" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "paid_quota_seconds" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "paid_used_seconds" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "last_chat_tick_at" TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "student_subscriptions" (
    "id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "package_id" UUID NOT NULL,
    "package_name" VARCHAR(160) NOT NULL,
    "granted_seconds" INTEGER NOT NULL,
    "price_in_rupees" INTEGER NOT NULL,
    "status" "StudentSubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
    "purchased_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_subscriptions_student_user_id_purchased_at_idx" ON "student_subscriptions"("student_user_id", "purchased_at");

-- AddForeignKey
ALTER TABLE "student_subscriptions" ADD CONSTRAINT "student_subscriptions_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_subscriptions" ADD CONSTRAINT "student_subscriptions_package_id_fkey" FOREIGN KEY ("package_id") REFERENCES "subscription_packages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
