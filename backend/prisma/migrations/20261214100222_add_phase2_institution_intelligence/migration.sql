-- CreateTable
CREATE TABLE "institution_verification_histories" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "verification_type" VARCHAR(64) NOT NULL,
    "source_authority" VARCHAR(255),
    "source_url" VARCHAR(1024),
    "previous_value" JSONB,
    "proposed_value" JSONB,
    "approved_value" JSONB,
    "status" VARCHAR(32) NOT NULL DEFAULT 'VERIFIED',
    "verified_by" VARCHAR(128),
    "verified_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "institution_verification_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_change_proposals" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "proposal_type" VARCHAR(64) NOT NULL,
    "field_key" VARCHAR(128) NOT NULL,
    "current_value" JSONB,
    "proposed_value" JSONB NOT NULL,
    "source_url" VARCHAR(1024),
    "source_authority" VARCHAR(255),
    "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "reviewed_by" VARCHAR(128),
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_change_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_duplicate_groups" (
    "id" UUID NOT NULL,
    "primary_institution_id" UUID NOT NULL,
    "duplicate_institution_id" UUID NOT NULL,
    "match_score" INTEGER NOT NULL DEFAULT 0,
    "match_reasons" JSONB NOT NULL,
    "status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "resolved_by" VARCHAR(128),
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "institution_duplicate_groups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "institution_verification_histories_institution_id_created_a_idx" ON "institution_verification_histories"("institution_id", "created_at");

-- CreateIndex
CREATE INDEX "institution_verification_histories_status_idx" ON "institution_verification_histories"("status");

-- CreateIndex
CREATE INDEX "institution_change_proposals_institution_id_status_idx" ON "institution_change_proposals"("institution_id", "status");

-- CreateIndex
CREATE INDEX "institution_change_proposals_status_created_at_idx" ON "institution_change_proposals"("status", "created_at");

-- CreateIndex
CREATE INDEX "institution_duplicate_groups_status_idx" ON "institution_duplicate_groups"("status");

-- CreateIndex
CREATE UNIQUE INDEX "institution_duplicate_groups_primary_institution_id_duplica_key" ON "institution_duplicate_groups"("primary_institution_id", "duplicate_institution_id");
