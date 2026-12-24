-- CreateEnum
CREATE TYPE "ScholarshipExamStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'UPCOMING', 'LIVE', 'COMPLETED', 'UNDER_EVALUATION', 'RESULTS_PUBLISHED', 'CANCELLED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ScholarshipDifficultyLevel" AS ENUM ('EASY', 'MEDIUM', 'HARD', 'EXPERT');

-- CreateEnum
CREATE TYPE "ScholarshipQuestionType" AS ENUM ('MCQ_SINGLE', 'MCQ_MULTI', 'TRUE_FALSE', 'NUMERICAL', 'SHORT_ANSWER', 'DESCRIPTIVE', 'IMAGE_BASED', 'PASSAGE_BASED');

-- CreateEnum
CREATE TYPE "ScholarshipAttemptStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'AUTO_SUBMITTED', 'UNDER_REVIEW', 'DISQUALIFIED', 'EVALUATED');

-- CreateEnum
CREATE TYPE "ScholarshipViolationType" AS ENUM ('TAB_SWITCH', 'WINDOW_BLUR', 'FULLSCREEN_EXIT', 'COPY_ATTEMPT', 'PASTE_ATTEMPT', 'RIGHT_CLICK', 'DUPLICATE_SESSION', 'NETWORK_DISCONNECT', 'SUSPICIOUS_ACTIVITY');

-- CreateEnum
CREATE TYPE "ScholarshipClaimStatus" AS ENUM ('WINNER_SELECTED', 'VERIFICATION_PENDING', 'CLAIM_SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'PAYMENT_PROCESSING', 'PAID', 'PAYMENT_FAILED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ScholarshipPayoutMode" AS ENUM ('MANUAL_BANK_TRANSFER', 'MANUAL_UPI');

-- CreateEnum
CREATE TYPE "ScholarshipLeaderboardVisibility" AS ENUM ('WINNERS_ONLY', 'FULL_LEADERBOARD', 'HIDDEN');

-- CreateTable
CREATE TABLE "scholarship_exam_categories" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_subjects" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_topics" (
    "id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "name" VARCHAR(140) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_topics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exams" (
    "id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "description" TEXT NOT NULL,
    "category_id" UUID NOT NULL,
    "subject_id" UUID,
    "topic_id" UUID,
    "difficulty_level" "ScholarshipDifficultyLevel" NOT NULL DEFAULT 'MEDIUM',
    "instructions" TEXT NOT NULL,
    "banner_image_url" VARCHAR(512),
    "language" VARCHAR(60) NOT NULL DEFAULT 'English',
    "organising_authority" VARCHAR(180) NOT NULL DEFAULT 'EducareUs',
    "terms_and_conditions" TEXT,
    "status" "ScholarshipExamStatus" NOT NULL DEFAULT 'DRAFT',
    "scheduled_publish_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "open_to_all_students" BOOLEAN NOT NULL DEFAULT true,
    "eligible_education_levels" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "eligible_streams" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "eligible_states" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "min_age" INTEGER,
    "max_age" INTEGER,
    "require_verified_email" BOOLEAN NOT NULL DEFAULT false,
    "require_verified_mobile" BOOLEAN NOT NULL DEFAULT false,
    "require_complete_profile" BOOLEAN NOT NULL DEFAULT false,
    "max_participants" INTEGER,
    "registration_open_at" TIMESTAMPTZ(6),
    "registration_close_at" TIMESTAMPTZ(6),
    "exam_start_at" TIMESTAMPTZ(6) NOT NULL,
    "exam_end_at" TIMESTAMPTZ(6) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "total_questions" INTEGER NOT NULL DEFAULT 0,
    "total_marks" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "passing_marks" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "max_attempts_per_user" INTEGER NOT NULL DEFAULT 1,
    "negative_marking_enabled" BOOLEAN NOT NULL DEFAULT false,
    "negative_marks_per_wrong" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "marks_per_correct" DECIMAL(8,2) NOT NULL DEFAULT 1,
    "allow_prev_navigation" BOOLEAN NOT NULL DEFAULT true,
    "randomise_questions" BOOLEAN NOT NULL DEFAULT true,
    "randomise_options" BOOLEAN NOT NULL DEFAULT true,
    "auto_submit_on_timeout" BOOLEAN NOT NULL DEFAULT true,
    "allow_late_entry" BOOLEAN NOT NULL DEFAULT false,
    "late_entry_grace_minutes" INTEGER NOT NULL DEFAULT 0,
    "result_publish_at" TIMESTAMPTZ(6),
    "results_published_at" TIMESTAMPTZ(6),
    "first_prize_amount_inr" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "second_prize_amount_inr" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_prize_pool_inr" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "scholarship_description" TEXT,
    "scholarship_eligibility" TEXT,
    "winner_verification_reqs" TEXT,
    "distribution_deadline_at" TIMESTAMPTZ(6),
    "tie_breaking_rules" TEXT,
    "prize_pool_funded_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "prize_pool_confirmed_by_id" UUID,
    "prize_pool_confirmed_at" TIMESTAMPTZ(6),
    "require_fullscreen" BOOLEAN NOT NULL DEFAULT true,
    "detect_tab_switch" BOOLEAN NOT NULL DEFAULT true,
    "detect_window_blur" BOOLEAN NOT NULL DEFAULT true,
    "block_copy_paste" BOOLEAN NOT NULL DEFAULT true,
    "block_right_click" BOOLEAN NOT NULL DEFAULT true,
    "max_violations_before_auto_end" INTEGER NOT NULL DEFAULT 5,
    "prevent_multiple_devices" BOOLEAN NOT NULL DEFAULT true,
    "warning_limit" INTEGER NOT NULL DEFAULT 3,
    "leaderboard_visibility" "ScholarshipLeaderboardVisibility" NOT NULL DEFAULT 'WINNERS_ONLY',
    "show_solutions_on_result" BOOLEAN NOT NULL DEFAULT false,
    "config_locked_at" TIMESTAMPTZ(6),
    "created_by_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_prizes" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "rank_number" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "amount_inr" DECIMAL(12,2) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_exam_prizes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_questions" (
    "id" UUID NOT NULL,
    "exam_id" UUID,
    "category_name" VARCHAR(120),
    "subject_name" VARCHAR(120),
    "topic_name" VARCHAR(140),
    "question_type" "ScholarshipQuestionType" NOT NULL DEFAULT 'MCQ_SINGLE',
    "question_text" TEXT NOT NULL,
    "passage_text" TEXT,
    "image_url" VARCHAR(512),
    "code_snippet" TEXT,
    "correct_answer_json" JSONB,
    "explanation" TEXT,
    "marks" DECIMAL(8,2) NOT NULL DEFAULT 1,
    "negative_marks" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "difficulty_level" "ScholarshipDifficultyLevel" NOT NULL DEFAULT 'MEDIUM',
    "is_bank_question" BOOLEAN NOT NULL DEFAULT false,
    "is_ai_generated" BOOLEAN NOT NULL DEFAULT false,
    "ai_approved" BOOLEAN NOT NULL DEFAULT true,
    "content_hash" VARCHAR(64) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_options" (
    "id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "label" VARCHAR(16) NOT NULL,
    "option_text" TEXT NOT NULL,
    "image_url" VARCHAR(512),
    "is_correct" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "scholarship_exam_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_registrations" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "eligibility_snapshot" JSONB,
    "status" VARCHAR(32) NOT NULL DEFAULT 'REGISTERED',
    "reminder_sent_at" TIMESTAMPTZ(6),
    "registered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_exam_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_attempts" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "attempt_number" INTEGER NOT NULL DEFAULT 1,
    "status" "ScholarshipAttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "session_token_hash" VARCHAR(128) NOT NULL,
    "device_fingerprint" VARCHAR(256),
    "rules_accepted_at" TIMESTAMPTZ(6) NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadline_at" TIMESTAMPTZ(6) NOT NULL,
    "submitted_at" TIMESTAMPTZ(6),
    "completion_time_seconds" INTEGER,
    "question_order_json" JSONB NOT NULL,
    "option_order_json" JSONB NOT NULL,
    "exam_snapshot_json" JSONB NOT NULL,
    "violation_count" INTEGER NOT NULL DEFAULT 0,
    "is_disqualified" BOOLEAN NOT NULL DEFAULT false,
    "disqualification_reason" TEXT,
    "idempotency_submit_key" VARCHAR(128),
    "last_heartbeat_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_answers" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "selected_option_ids" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "text_answer" TEXT,
    "numeric_answer" DECIMAL(16,4),
    "is_marked_for_review" BOOLEAN NOT NULL DEFAULT false,
    "is_correct" BOOLEAN,
    "marks_awarded" DECIMAL(8,2),
    "is_evaluated" BOOLEAN NOT NULL DEFAULT false,
    "evaluated_by_user_id" UUID,
    "evaluator_note" TEXT,
    "evaluated_at" TIMESTAMPTZ(6),
    "saved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_exam_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_violations" (
    "id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "type" "ScholarshipViolationType" NOT NULL,
    "severity" VARCHAR(16) NOT NULL DEFAULT 'LOW',
    "details" TEXT,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_by_id" UUID,
    "review_decision" VARCHAR(32),
    "review_note" TEXT,
    "reviewed_at" TIMESTAMPTZ(6),
    "appeal_text" TEXT,
    "appeal_status" VARCHAR(32),

    CONSTRAINT "scholarship_exam_violations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_results" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "attempt_id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "total_questions" INTEGER NOT NULL,
    "attempted_questions" INTEGER NOT NULL,
    "correct_count" INTEGER NOT NULL,
    "incorrect_count" INTEGER NOT NULL,
    "unanswered_count" INTEGER NOT NULL,
    "positive_marks" DECIMAL(10,2) NOT NULL,
    "negative_marks" DECIMAL(10,2) NOT NULL,
    "final_score" DECIMAL(10,2) NOT NULL,
    "total_marks" DECIMAL(10,2) NOT NULL,
    "percentage" DECIMAL(6,2) NOT NULL,
    "accuracy" DECIMAL(6,2) NOT NULL,
    "completion_time_seconds" INTEGER NOT NULL,
    "rank" INTEGER,
    "is_tie_flagged" BOOLEAN NOT NULL DEFAULT false,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "is_scholarship_eligible" BOOLEAN NOT NULL DEFAULT false,
    "is_finalized" BOOLEAN NOT NULL DEFAULT false,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_exam_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_winners" (
    "id" UUID NOT NULL,
    "exam_id" UUID NOT NULL,
    "result_id" UUID NOT NULL,
    "prize_id" UUID,
    "student_user_id" UUID NOT NULL,
    "rank_number" INTEGER NOT NULL,
    "amount_inr" DECIMAL(12,2) NOT NULL,
    "is_approved" BOOLEAN NOT NULL DEFAULT false,
    "approved_by_user_id" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "is_disqualified" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_winners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_claims" (
    "id" UUID NOT NULL,
    "winner_id" UUID NOT NULL,
    "student_user_id" UUID NOT NULL,
    "status" "ScholarshipClaimStatus" NOT NULL DEFAULT 'WINNER_SELECTED',
    "beneficiary_name_encrypted" TEXT,
    "bank_account_encrypted" TEXT,
    "bank_account_last4" VARCHAR(8),
    "ifsc_encrypted" TEXT,
    "ifsc_masked" VARCHAR(16),
    "upi_id_encrypted" TEXT,
    "upi_id_masked" VARCHAR(64),
    "verification_doc_url" VARCHAR(512),
    "is_minor" BOOLEAN NOT NULL DEFAULT false,
    "guardian_name" VARCHAR(160),
    "guardian_relation" VARCHAR(64),
    "guardian_consent_given" BOOLEAN NOT NULL DEFAULT false,
    "submitted_at" TIMESTAMPTZ(6),
    "reviewed_by_user_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "rejection_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_payouts" (
    "id" UUID NOT NULL,
    "claim_id" UUID NOT NULL,
    "idempotency_key" VARCHAR(128) NOT NULL,
    "amount_inr" DECIMAL(12,2) NOT NULL,
    "mode" "ScholarshipPayoutMode" NOT NULL DEFAULT 'MANUAL_BANK_TRANSFER',
    "transaction_ref" VARCHAR(128),
    "payment_proof_url" VARCHAR(512),
    "receipt_number" VARCHAR(64),
    "status" "ScholarshipClaimStatus" NOT NULL DEFAULT 'PAYMENT_PROCESSING',
    "processed_by_user_id" UUID,
    "processed_at" TIMESTAMPTZ(6),
    "failure_reason" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_exam_audit_logs" (
    "id" UUID NOT NULL,
    "exam_id" UUID,
    "actor_user_id" UUID NOT NULL,
    "action" VARCHAR(80) NOT NULL,
    "target_entity" VARCHAR(80) NOT NULL,
    "target_record_id" VARCHAR(128),
    "metadata_json" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_exam_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_categories_name_key" ON "scholarship_exam_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_categories_slug_key" ON "scholarship_exam_categories"("slug");

-- CreateIndex
CREATE INDEX "scholarship_exam_categories_is_active_sort_order_idx" ON "scholarship_exam_categories"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "scholarship_exam_subjects_category_id_is_active_idx" ON "scholarship_exam_subjects"("category_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_subjects_category_id_slug_key" ON "scholarship_exam_subjects"("category_id", "slug");

-- CreateIndex
CREATE INDEX "scholarship_exam_topics_subject_id_is_active_idx" ON "scholarship_exam_topics"("subject_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_topics_subject_id_slug_key" ON "scholarship_exam_topics"("subject_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exams_slug_key" ON "scholarship_exams"("slug");

-- CreateIndex
CREATE INDEX "scholarship_exams_status_exam_start_at_idx" ON "scholarship_exams"("status", "exam_start_at");

-- CreateIndex
CREATE INDEX "scholarship_exams_category_id_status_idx" ON "scholarship_exams"("category_id", "status");

-- CreateIndex
CREATE INDEX "scholarship_exams_created_at_idx" ON "scholarship_exams"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_prizes_exam_id_rank_number_key" ON "scholarship_exam_prizes"("exam_id", "rank_number");

-- CreateIndex
CREATE INDEX "scholarship_exam_questions_exam_id_sort_order_idx" ON "scholarship_exam_questions"("exam_id", "sort_order");

-- CreateIndex
CREATE INDEX "scholarship_exam_questions_is_bank_question_difficulty_leve_idx" ON "scholarship_exam_questions"("is_bank_question", "difficulty_level");

-- CreateIndex
CREATE INDEX "scholarship_exam_questions_content_hash_idx" ON "scholarship_exam_questions"("content_hash");

-- CreateIndex
CREATE INDEX "scholarship_exam_options_question_id_sort_order_idx" ON "scholarship_exam_options"("question_id", "sort_order");

-- CreateIndex
CREATE INDEX "scholarship_exam_registrations_student_user_id_registered_a_idx" ON "scholarship_exam_registrations"("student_user_id", "registered_at");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_registrations_exam_id_student_user_id_key" ON "scholarship_exam_registrations"("exam_id", "student_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_attempts_idempotency_submit_key_key" ON "scholarship_exam_attempts"("idempotency_submit_key");

-- CreateIndex
CREATE INDEX "scholarship_exam_attempts_exam_id_status_idx" ON "scholarship_exam_attempts"("exam_id", "status");

-- CreateIndex
CREATE INDEX "scholarship_exam_attempts_student_user_id_status_idx" ON "scholarship_exam_attempts"("student_user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_attempts_exam_id_student_user_id_attempt_n_key" ON "scholarship_exam_attempts"("exam_id", "student_user_id", "attempt_number");

-- CreateIndex
CREATE INDEX "scholarship_exam_answers_attempt_id_is_evaluated_idx" ON "scholarship_exam_answers"("attempt_id", "is_evaluated");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_answers_attempt_id_question_id_key" ON "scholarship_exam_answers"("attempt_id", "question_id");

-- CreateIndex
CREATE INDEX "scholarship_exam_violations_attempt_id_occurred_at_idx" ON "scholarship_exam_violations"("attempt_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_results_attempt_id_key" ON "scholarship_exam_results"("attempt_id");

-- CreateIndex
CREATE INDEX "scholarship_exam_results_exam_id_rank_idx" ON "scholarship_exam_results"("exam_id", "rank");

-- CreateIndex
CREATE INDEX "scholarship_exam_results_exam_id_final_score_idx" ON "scholarship_exam_results"("exam_id", "final_score");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_exam_results_exam_id_student_user_id_key" ON "scholarship_exam_results"("exam_id", "student_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_winners_result_id_key" ON "scholarship_winners"("result_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_winners_exam_id_rank_number_key" ON "scholarship_winners"("exam_id", "rank_number");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_winners_exam_id_student_user_id_key" ON "scholarship_winners"("exam_id", "student_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_claims_winner_id_key" ON "scholarship_claims"("winner_id");

-- CreateIndex
CREATE INDEX "scholarship_claims_status_created_at_idx" ON "scholarship_claims"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_payouts_idempotency_key_key" ON "scholarship_payouts"("idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_payouts_receipt_number_key" ON "scholarship_payouts"("receipt_number");

-- CreateIndex
CREATE INDEX "scholarship_payouts_claim_id_status_idx" ON "scholarship_payouts"("claim_id", "status");

-- CreateIndex
CREATE INDEX "scholarship_exam_audit_logs_exam_id_created_at_idx" ON "scholarship_exam_audit_logs"("exam_id", "created_at");

-- CreateIndex
CREATE INDEX "scholarship_exam_audit_logs_actor_user_id_created_at_idx" ON "scholarship_exam_audit_logs"("actor_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "scholarship_exam_subjects" ADD CONSTRAINT "scholarship_exam_subjects_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "scholarship_exam_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_topics" ADD CONSTRAINT "scholarship_exam_topics_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "scholarship_exam_subjects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exams" ADD CONSTRAINT "scholarship_exams_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "scholarship_exam_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exams" ADD CONSTRAINT "scholarship_exams_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "scholarship_exam_subjects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exams" ADD CONSTRAINT "scholarship_exams_topic_id_fkey" FOREIGN KEY ("topic_id") REFERENCES "scholarship_exam_topics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_prizes" ADD CONSTRAINT "scholarship_exam_prizes_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_questions" ADD CONSTRAINT "scholarship_exam_questions_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_options" ADD CONSTRAINT "scholarship_exam_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "scholarship_exam_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_registrations" ADD CONSTRAINT "scholarship_exam_registrations_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_registrations" ADD CONSTRAINT "scholarship_exam_registrations_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_attempts" ADD CONSTRAINT "scholarship_exam_attempts_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_attempts" ADD CONSTRAINT "scholarship_exam_attempts_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_answers" ADD CONSTRAINT "scholarship_exam_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "scholarship_exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_answers" ADD CONSTRAINT "scholarship_exam_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "scholarship_exam_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_violations" ADD CONSTRAINT "scholarship_exam_violations_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "scholarship_exam_attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_results" ADD CONSTRAINT "scholarship_exam_results_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_results" ADD CONSTRAINT "scholarship_exam_results_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "scholarship_exam_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_results" ADD CONSTRAINT "scholarship_exam_results_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_winners" ADD CONSTRAINT "scholarship_winners_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_winners" ADD CONSTRAINT "scholarship_winners_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "scholarship_exam_results"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_winners" ADD CONSTRAINT "scholarship_winners_prize_id_fkey" FOREIGN KEY ("prize_id") REFERENCES "scholarship_exam_prizes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_winners" ADD CONSTRAINT "scholarship_winners_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_claims" ADD CONSTRAINT "scholarship_claims_winner_id_fkey" FOREIGN KEY ("winner_id") REFERENCES "scholarship_winners"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_claims" ADD CONSTRAINT "scholarship_claims_student_user_id_fkey" FOREIGN KEY ("student_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_payouts" ADD CONSTRAINT "scholarship_payouts_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "scholarship_claims"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_exam_audit_logs" ADD CONSTRAINT "scholarship_exam_audit_logs_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "scholarship_exams"("id") ON DELETE SET NULL ON UPDATE CASCADE;
