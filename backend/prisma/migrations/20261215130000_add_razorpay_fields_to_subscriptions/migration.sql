-- AlterTable
ALTER TABLE "student_subscriptions"
ADD COLUMN "razorpay_order_id" VARCHAR(80),
ADD COLUMN "razorpay_payment_id" VARCHAR(80),
ADD COLUMN "razorpay_signature" VARCHAR(160);

-- CreateIndex
CREATE UNIQUE INDEX "student_subscriptions_razorpay_order_id_key" ON "student_subscriptions"("razorpay_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_subscriptions_razorpay_payment_id_key" ON "student_subscriptions"("razorpay_payment_id");
