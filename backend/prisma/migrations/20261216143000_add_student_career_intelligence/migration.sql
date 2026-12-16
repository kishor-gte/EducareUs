-- CreateEnum
CREATE TYPE "CareerActionTaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED');

-- CreateTable
CREATE TABLE "student_career_conversations" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "career_slug" VARCHAR(160),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_career_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_career_messages" (
    "id" UUID NOT NULL,
    "conversation_id" UUID NOT NULL,
    "role" VARCHAR(24) NOT NULL,
    "content" TEXT NOT NULL,
    "structured_json" JSONB,
    "model" VARCHAR(64),
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_career_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_career_assessments" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "answers_json" JSONB NOT NULL,
    "result_json" JSONB NOT NULL,
    "model" VARCHAR(64),
    "profile_version_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_career_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_career_recommendations" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "profile_version_at" TIMESTAMPTZ(6),
    "recommendation_json" JSONB NOT NULL,
    "model" VARCHAR(64),
    "is_stale" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_career_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_saved_careers" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "career_role_id" UUID,
    "career_slug" VARCHAR(160) NOT NULL,
    "career_title" VARCHAR(180) NOT NULL,
    "category_name" VARCHAR(128),
    "is_verified_record" BOOLEAN NOT NULL DEFAULT false,
    "snapshot_json" JSONB,
    "notes" VARCHAR(1000),
    "saved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_saved_careers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_career_roadmaps" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "career_role_id" UUID,
    "career_slug" VARCHAR(160) NOT NULL,
    "career_title" VARCHAR(180) NOT NULL,
    "current_stage" VARCHAR(120) NOT NULL,
    "roadmap_json" JSONB NOT NULL,
    "model" VARCHAR(64),
    "is_saved" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_career_roadmaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_career_action_plans" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "roadmap_id" UUID,
    "career_role_id" UUID,
    "career_slug" VARCHAR(160) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_career_action_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_career_action_tasks" (
    "id" UUID NOT NULL,
    "action_plan_id" UUID NOT NULL,
    "title" VARCHAR(220) NOT NULL,
    "category" VARCHAR(64) NOT NULL,
    "description" TEXT,
    "status" "CareerActionTaskStatus" NOT NULL DEFAULT 'PENDING',
    "target_date" DATE,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_career_action_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_career_conversations_student_profile_id_updated_at_idx" ON "student_career_conversations"("student_profile_id", "updated_at");

-- CreateIndex
CREATE INDEX "student_career_messages_conversation_id_created_at_idx" ON "student_career_messages"("conversation_id", "created_at");

-- CreateIndex
CREATE INDEX "student_career_assessments_student_profile_id_created_at_idx" ON "student_career_assessments"("student_profile_id", "created_at");

-- CreateIndex
CREATE INDEX "student_career_recommendations_student_profile_id_created_at_idx" ON "student_career_recommendations"("student_profile_id", "created_at");

-- CreateIndex
CREATE INDEX "student_saved_careers_student_profile_id_saved_at_idx" ON "student_saved_careers"("student_profile_id", "saved_at");

-- CreateIndex
CREATE UNIQUE INDEX "student_saved_careers_student_profile_id_career_slug_key" ON "student_saved_careers"("student_profile_id", "career_slug");

-- CreateIndex
CREATE INDEX "student_career_roadmaps_student_profile_id_updated_at_idx" ON "student_career_roadmaps"("student_profile_id", "updated_at");

-- CreateIndex
CREATE INDEX "student_career_roadmaps_student_profile_id_career_slug_idx" ON "student_career_roadmaps"("student_profile_id", "career_slug");

-- CreateIndex
CREATE INDEX "student_career_action_plans_student_profile_id_updated_at_idx" ON "student_career_action_plans"("student_profile_id", "updated_at");

-- CreateIndex
CREATE INDEX "student_career_action_tasks_action_plan_id_sort_order_idx" ON "student_career_action_tasks"("action_plan_id", "sort_order");

-- AddForeignKey
ALTER TABLE "student_career_conversations" ADD CONSTRAINT "student_career_conversations_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_messages" ADD CONSTRAINT "student_career_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "student_career_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_assessments" ADD CONSTRAINT "student_career_assessments_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_recommendations" ADD CONSTRAINT "student_career_recommendations_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_saved_careers" ADD CONSTRAINT "student_saved_careers_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_saved_careers" ADD CONSTRAINT "student_saved_careers_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_roadmaps" ADD CONSTRAINT "student_career_roadmaps_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_roadmaps" ADD CONSTRAINT "student_career_roadmaps_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_action_plans" ADD CONSTRAINT "student_career_action_plans_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_action_plans" ADD CONSTRAINT "student_career_action_plans_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "student_career_roadmaps"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_action_plans" ADD CONSTRAINT "student_career_action_plans_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_career_action_tasks" ADD CONSTRAINT "student_career_action_tasks_action_plan_id_fkey" FOREIGN KEY ("action_plan_id") REFERENCES "student_career_action_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
