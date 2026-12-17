-- CreateEnum
CREATE TYPE "PredictorJobStatus" AS ENUM ('QUEUED', 'CHECKING_ELIGIBILITY', 'RESEARCHING_SOURCES', 'ANALYSING_CUTOFFS', 'PREPARING_RESULTS', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "AdmissionChance" AS ENUM ('HIGH', 'MODERATE', 'LOW', 'INSUFFICIENT_DATA', 'NOT_ELIGIBLE');

-- CreateEnum
CREATE TYPE "DataConfidenceLevel" AS ENUM ('HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT');

-- CreateEnum
CREATE TYPE "PredictorSourceVerificationStatus" AS ENUM ('AUTO_VERIFIED', 'PENDING_ADMIN_REVIEW', 'VERIFIED_BY_ADMIN', 'REJECTED');

-- CreateTable
CREATE TABLE "predictor_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "programme_id" UUID,
    "programme_code" VARCHAR(64) NOT NULL,
    "admission_year" INTEGER NOT NULL,
    "examination_code" VARCHAR(64) NOT NULL,
    "examination_year" INTEGER NOT NULL,
    "request_hash" VARCHAR(64) NOT NULL,
    "normalized_inputs" JSONB NOT NULL,
    "preferences" JSONB NOT NULL,
    "job_status" "PredictorJobStatus" NOT NULL DEFAULT 'QUEUED',
    "progress_percent" INTEGER NOT NULL DEFAULT 0,
    "progress_stage" VARCHAR(128) NOT NULL DEFAULT 'Queued',
    "error_message" TEXT,
    "methodology_version" VARCHAR(32) NOT NULL DEFAULT 'v1.0.0',
    "gemini_used" BOOLEAN NOT NULL DEFAULT false,
    "fallback_used" BOOLEAN NOT NULL DEFAULT false,
    "data_freshness_at" TIMESTAMPTZ(6),
    "summary" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "predictor_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictor_data_snapshots" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "programme_code" VARCHAR(64) NOT NULL,
    "examination_code" VARCHAR(64) NOT NULL,
    "admission_year" INTEGER NOT NULL,
    "source_count" INTEGER NOT NULL DEFAULT 0,
    "db_record_count" INTEGER NOT NULL DEFAULT 0,
    "ai_record_count" INTEGER NOT NULL DEFAULT 0,
    "snapshot_data" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predictor_data_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictor_sources" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "title" VARCHAR(300) NOT NULL,
    "url" VARCHAR(1024) NOT NULL,
    "domain" VARCHAR(255) NOT NULL,
    "authority_name" VARCHAR(192),
    "is_official" BOOLEAN NOT NULL DEFAULT false,
    "verification_status" "PredictorSourceVerificationStatus" NOT NULL DEFAULT 'PENDING_ADMIN_REVIEW',
    "publication_date" VARCHAR(64),
    "supporting_snippet" TEXT,
    "raw_metadata" JSONB,
    "reviewed_by_user_id" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" TEXT,
    "retrieved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predictor_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictor_results" (
    "id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "institution_id" UUID,
    "institution_name" VARCHAR(255) NOT NULL,
    "city" VARCHAR(128),
    "state" VARCHAR(128),
    "institution_type" VARCHAR(96),
    "ownership_type" VARCHAR(96),
    "programme_code" VARCHAR(64) NOT NULL,
    "programme_name" VARCHAR(255) NOT NULL,
    "specialization" VARCHAR(255),
    "examination_code" VARCHAR(64) NOT NULL,
    "counselling_authority" VARCHAR(192),
    "quota" VARCHAR(128),
    "category" VARCHAR(128),
    "admission_chance" "AdmissionChance" NOT NULL,
    "data_confidence" "DataConfidenceLevel" NOT NULL,
    "latest_cutoff_rank" INTEGER,
    "latest_cutoff_score" DECIMAL(10,4),
    "latest_cutoff_percentile" DECIMAL(6,3),
    "latest_cutoff_year" INTEGER,
    "historical_cutoffs" JSONB NOT NULL,
    "forecast_range" JSONB,
    "annual_tuition_fee" DECIMAL(14,2),
    "seat_intake" INTEGER,
    "ai_explanation" TEXT,
    "source_url" VARCHAR(1024),
    "last_verified_at" TIMESTAMPTZ(6),
    "is_saved" BOOLEAN NOT NULL DEFAULT false,
    "needs_admin_verification" BOOLEAN NOT NULL DEFAULT false,
    "rank_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predictor_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "predictor_requests_user_id_created_at_idx" ON "predictor_requests"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "predictor_requests_programme_code_examination_code_admission__idx" ON "predictor_requests"("programme_code", "examination_code", "admission_year");

-- CreateIndex
CREATE INDEX "predictor_requests_request_hash_created_at_idx" ON "predictor_requests"("request_hash", "created_at");

-- CreateIndex
CREATE INDEX "predictor_requests_job_status_idx" ON "predictor_requests"("job_status");

-- CreateIndex
CREATE UNIQUE INDEX "predictor_data_snapshots_request_id_key" ON "predictor_data_snapshots"("request_id");

-- CreateIndex
CREATE INDEX "predictor_data_snapshots_programme_code_examination_code_ad_idx" ON "predictor_data_snapshots"("programme_code", "examination_code", "admission_year");

-- CreateIndex
CREATE INDEX "predictor_sources_request_id_idx" ON "predictor_sources"("request_id");

-- CreateIndex
CREATE INDEX "predictor_sources_verification_status_is_official_idx" ON "predictor_sources"("verification_status", "is_official");

-- CreateIndex
CREATE INDEX "predictor_sources_domain_idx" ON "predictor_sources"("domain");

-- CreateIndex
CREATE INDEX "predictor_results_request_id_admission_chance_idx" ON "predictor_results"("request_id", "admission_chance");

-- CreateIndex
CREATE INDEX "predictor_results_request_id_rank_score_idx" ON "predictor_results"("request_id", "rank_score");

-- CreateIndex
CREATE INDEX "predictor_results_institution_id_idx" ON "predictor_results"("institution_id");

-- CreateIndex
CREATE INDEX "predictor_results_needs_admin_verification_idx" ON "predictor_results"("needs_admin_verification");

-- AddForeignKey
ALTER TABLE "predictor_requests" ADD CONSTRAINT "predictor_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictor_requests" ADD CONSTRAINT "predictor_requests_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictor_data_snapshots" ADD CONSTRAINT "predictor_data_snapshots_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "predictor_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictor_sources" ADD CONSTRAINT "predictor_sources_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "predictor_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictor_results" ADD CONSTRAINT "predictor_results_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "predictor_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictor_results" ADD CONSTRAINT "predictor_results_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
