-- CreateTable
CREATE TABLE IF NOT EXISTS "admin_counselor_messages" (
    "id" UUID NOT NULL,
    "admin_user_id" UUID NOT NULL,
    "counselor_user_id" UUID NOT NULL,
    "sender_user_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "reply_to_message_id" UUID,
    "attachment_name" VARCHAR(255),
    "attachment_mime_type" VARCHAR(160),
    "attachment_size_bytes" BIGINT,
    "attachment_storage_key" VARCHAR(255),
    "deleted_for_admin" BOOLEAN NOT NULL DEFAULT false,
    "deleted_for_counselor" BOOLEAN NOT NULL DEFAULT false,
    "deleted_for_everyone_at" TIMESTAMPTZ(6),
    "deleted_by_user_id" UUID,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_counselor_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "admin_counselor_messages_admin_user_id_counselor_user_id_created_at_idx" ON "admin_counselor_messages"("admin_user_id", "counselor_user_id", "created_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "admin_counselor_messages_counselor_user_id_read_at_idx" ON "admin_counselor_messages"("counselor_user_id", "read_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "admin_counselor_messages_admin_user_id_read_at_idx" ON "admin_counselor_messages"("admin_user_id", "read_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "admin_counselor_messages_reply_to_message_id_idx" ON "admin_counselor_messages"("reply_to_message_id");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "admin_counselor_messages" ADD CONSTRAINT "admin_counselor_messages_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "admin_counselor_messages" ADD CONSTRAINT "admin_counselor_messages_counselor_user_id_fkey" FOREIGN KEY ("counselor_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "admin_counselor_messages" ADD CONSTRAINT "admin_counselor_messages_sender_user_id_fkey" FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "admin_counselor_messages" ADD CONSTRAINT "admin_counselor_messages_reply_to_message_id_fkey" FOREIGN KEY ("reply_to_message_id") REFERENCES "admin_counselor_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
