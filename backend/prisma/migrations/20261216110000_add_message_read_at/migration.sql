-- AlterTable
ALTER TABLE "counselor_messages"
ADD COLUMN IF NOT EXISTS "read_at" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "counselor_messages_assignment_id_read_at_idx" ON "counselor_messages"("assignment_id", "read_at");
