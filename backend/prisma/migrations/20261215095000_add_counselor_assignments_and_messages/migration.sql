-- CreateTable
CREATE TABLE IF NOT EXISTS "counselor_assignments" (
    "id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "counselor_user_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "counselor_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "counselor_messages" (
    "id" UUID NOT NULL,
    "assignment_id" UUID NOT NULL,
    "sender_user_id" UUID NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "counselor_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "counselor_assignments_student_user_id_key" ON "counselor_assignments"("student_user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "counselor_assignments_counselor_user_id_idx" ON "counselor_assignments"("counselor_user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "counselor_messages_assignment_id_created_at_idx" ON "counselor_messages"("assignment_id", "created_at");

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "counselor_assignments" ADD CONSTRAINT "counselor_assignments_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "counselor_assignments" ADD CONSTRAINT "counselor_assignments_counselor_user_id_fkey" FOREIGN KEY ("counselor_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "counselor_messages" ADD CONSTRAINT "counselor_messages_assignment_id_fkey" FOREIGN KEY ("assignment_id") REFERENCES "counselor_assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AddForeignKey
DO $$ BEGIN
    ALTER TABLE "counselor_messages" ADD CONSTRAINT "counselor_messages_sender_user_id_fkey" FOREIGN KEY ("sender_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;
