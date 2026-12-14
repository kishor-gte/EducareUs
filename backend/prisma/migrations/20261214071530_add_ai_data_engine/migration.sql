-- AlterTable
ALTER TABLE "data_sources" ADD COLUMN     "admin_notes" TEXT,
ADD COLUMN     "last_checked_at" TIMESTAMPTZ(6),
ADD COLUMN     "last_success_at" TIMESTAMPTZ(6),
ADD COLUMN     "supported_exam_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "supported_import_types" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "verification_status" "VerificationStatus" NOT NULL DEFAULT 'VERIFIED';

-- AlterTable
ALTER TABLE "import_batches" ADD COLUMN     "cancelled_at" TIMESTAMPTZ(6),
ADD COLUMN     "current_stage" VARCHAR(64),
ADD COLUMN     "examination_id" UUID,
ADD COLUMN     "import_type" VARCHAR(64),
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "progress_percent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "published_at" TIMESTAMPTZ(6),
ADD COLUMN     "published_by" VARCHAR(128),
ADD COLUMN     "source_method" VARCHAR(32),
ADD COLUMN     "state_id" UUID;

-- CreateTable
CREATE TABLE "ai_source_documents" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "data_source_id" UUID,
    "title" VARCHAR(512) NOT NULL,
    "authority_name" VARCHAR(255),
    "source_url" VARCHAR(1024),
    "domain" VARCHAR(255),
    "document_type" VARCHAR(64) NOT NULL,
    "academic_year" VARCHAR(32),
    "counselling_round" VARCHAR(64),
    "publication_date" VARCHAR(64),
    "verification_status" VARCHAR(32) NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "retrieval_status" VARCHAR(32) NOT NULL DEFAULT 'DISCOVERED',
    "checksum_sha256" VARCHAR(64),
    "storage_path" VARCHAR(1024),
    "mime_type" VARCHAR(128),
    "file_size_bytes" BIGINT,
    "selected" BOOLEAN NOT NULL DEFAULT false,
    "raw_metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_source_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_import_jobs" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "bull_job_id" VARCHAR(128),
    "status" VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    "current_stage" VARCHAR(64) NOT NULL DEFAULT 'BATCH_CREATED',
    "total_documents" INTEGER NOT NULL DEFAULT 0,
    "processed_documents" INTEGER NOT NULL DEFAULT 0,
    "attempt_count" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "lock_token" VARCHAR(128),
    "worker_id" VARCHAR(128),
    "error_message" TEXT,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_import_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_import_records" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "source_document_id" UUID,
    "import_type" VARCHAR(64) NOT NULL,
    "row_index" INTEGER NOT NULL,
    "source_page" INTEGER,
    "source_table_ref" VARCHAR(128),
    "extraction_method" VARCHAR(64) NOT NULL,
    "model_identifier" VARCHAR(128),
    "business_key_hash" VARCHAR(64),
    "raw_payload" JSONB NOT NULL,
    "normalized_payload" JSONB NOT NULL,
    "validation_status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "validation_errors" JSONB,
    "mapping_status" VARCHAR(32) NOT NULL DEFAULT 'UNMAPPED',
    "mapped_references" JSONB,
    "duplicate_of_record_id" UUID,
    "conflict_existing_id" UUID,
    "conflict_summary" JSONB,
    "review_status" VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    "reviewed_by" VARCHAR(128),
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" TEXT,
    "published_entity_type" VARCHAR(64),
    "published_entity_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ai_import_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_import_errors" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "source_document_id" UUID,
    "import_record_id" UUID,
    "stage" VARCHAR(64) NOT NULL,
    "error_code" VARCHAR(64) NOT NULL,
    "field_name" VARCHAR(128),
    "message" TEXT NOT NULL,
    "details" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_import_errors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_usage_logs" (
    "id" UUID NOT NULL,
    "operation" VARCHAR(64) NOT NULL,
    "model" VARCHAR(128) NOT NULL,
    "import_batch_id" UUID,
    "status" VARCHAR(32) NOT NULL,
    "input_tokens" INTEGER NOT NULL DEFAULT 0,
    "output_tokens" INTEGER NOT NULL DEFAULT 0,
    "total_tokens" INTEGER NOT NULL DEFAULT 0,
    "latency_ms" INTEGER NOT NULL DEFAULT 0,
    "error_code" VARCHAR(64),
    "error_message" TEXT,
    "created_by" VARCHAR(128),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_usage_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reference_aliases" (
    "id" UUID NOT NULL,
    "entity_type" VARCHAR(64) NOT NULL,
    "alias_text" VARCHAR(255) NOT NULL,
    "normalized_alias" VARCHAR(255) NOT NULL,
    "target_id" UUID NOT NULL,
    "verified_by" VARCHAR(128),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reference_aliases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ai_source_documents_import_batch_id_selected_idx" ON "ai_source_documents"("import_batch_id", "selected");

-- CreateIndex
CREATE INDEX "ai_source_documents_checksum_sha256_idx" ON "ai_source_documents"("checksum_sha256");

-- CreateIndex
CREATE INDEX "ai_source_documents_domain_idx" ON "ai_source_documents"("domain");

-- CreateIndex
CREATE INDEX "ai_import_jobs_import_batch_id_status_idx" ON "ai_import_jobs"("import_batch_id", "status");

-- CreateIndex
CREATE INDEX "ai_import_jobs_status_created_at_idx" ON "ai_import_jobs"("status", "created_at");

-- CreateIndex
CREATE INDEX "ai_import_records_import_batch_id_validation_status_idx" ON "ai_import_records"("import_batch_id", "validation_status");

-- CreateIndex
CREATE INDEX "ai_import_records_import_batch_id_review_status_idx" ON "ai_import_records"("import_batch_id", "review_status");

-- CreateIndex
CREATE INDEX "ai_import_records_import_batch_id_mapping_status_idx" ON "ai_import_records"("import_batch_id", "mapping_status");

-- CreateIndex
CREATE INDEX "ai_import_records_business_key_hash_idx" ON "ai_import_records"("business_key_hash");

-- CreateIndex
CREATE UNIQUE INDEX "ai_import_records_import_batch_id_row_index_key" ON "ai_import_records"("import_batch_id", "row_index");

-- CreateIndex
CREATE INDEX "ai_import_errors_import_batch_id_stage_idx" ON "ai_import_errors"("import_batch_id", "stage");

-- CreateIndex
CREATE INDEX "ai_import_errors_import_record_id_idx" ON "ai_import_errors"("import_record_id");

-- CreateIndex
CREATE INDEX "ai_usage_logs_operation_created_at_idx" ON "ai_usage_logs"("operation", "created_at");

-- CreateIndex
CREATE INDEX "ai_usage_logs_import_batch_id_idx" ON "ai_usage_logs"("import_batch_id");

-- CreateIndex
CREATE INDEX "reference_aliases_entity_type_target_id_idx" ON "reference_aliases"("entity_type", "target_id");

-- CreateIndex
CREATE UNIQUE INDEX "reference_aliases_entity_type_normalized_alias_key" ON "reference_aliases"("entity_type", "normalized_alias");

-- AddForeignKey
ALTER TABLE "ai_source_documents" ADD CONSTRAINT "ai_source_documents_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_source_documents" ADD CONSTRAINT "ai_source_documents_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_import_jobs" ADD CONSTRAINT "ai_import_jobs_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_import_records" ADD CONSTRAINT "ai_import_records_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_import_records" ADD CONSTRAINT "ai_import_records_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "ai_source_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_import_errors" ADD CONSTRAINT "ai_import_errors_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_import_errors" ADD CONSTRAINT "ai_import_errors_source_document_id_fkey" FOREIGN KEY ("source_document_id") REFERENCES "ai_source_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_import_errors" ADD CONSTRAINT "ai_import_errors_import_record_id_fkey" FOREIGN KEY ("import_record_id") REFERENCES "ai_import_records"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
