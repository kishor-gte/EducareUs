-- CreateEnum
CREATE TYPE "PredictorFieldType" AS ENUM ('TEXT', 'NUMBER', 'SELECT', 'BOOLEAN');

-- CreateEnum
CREATE TYPE "PredictorFieldSection" AS ENUM ('ACADEMIC_EXAM', 'PREFERENCES');

-- CreateTable
CREATE TABLE "predictor_field_definitions" (
    "id" UUID NOT NULL,
    "field_key" VARCHAR(64) NOT NULL,
    "label" VARCHAR(128) NOT NULL,
    "field_type" "PredictorFieldType" NOT NULL DEFAULT 'TEXT',
    "section" "PredictorFieldSection" NOT NULL DEFAULT 'ACADEMIC_EXAM',
    "programme_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "examination_codes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "placeholder" VARCHAR(192),
    "help_text" VARCHAR(300),
    "options" JSONB,
    "min_value" DECIMAL(14,4),
    "max_value" DECIMAL(14,4),
    "is_required" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 100,
    "created_by_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "predictor_field_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "predictor_field_definitions_field_key_key" ON "predictor_field_definitions"("field_key");

-- CreateIndex
CREATE INDEX "predictor_field_definitions_is_active_section_sort_order_idx" ON "predictor_field_definitions"("is_active", "section", "sort_order");
