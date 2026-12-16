-- AlterTable
ALTER TABLE "counselor_messages"
ADD COLUMN IF NOT EXISTS "reply_to_message_id" UUID,
ADD COLUMN IF NOT EXISTS "attachment_name" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "attachment_mime_type" VARCHAR(160),
ADD COLUMN IF NOT EXISTS "attachment_size_bytes" BIGINT,
ADD COLUMN IF NOT EXISTS "attachment_storage_key" VARCHAR(255),
ADD COLUMN IF NOT EXISTS "deleted_for_student" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "deleted_for_counselor" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS "deleted_for_everyone_at" TIMESTAMPTZ(6),
ADD COLUMN IF NOT EXISTS "deleted_by_user_id" UUID;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "counselor_messages_reply_to_message_id_idx" ON "counselor_messages"("reply_to_message_id");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "counselor_messages" ADD CONSTRAINT "counselor_messages_reply_to_message_id_fkey" FOREIGN KEY ("reply_to_message_id") REFERENCES "counselor_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
