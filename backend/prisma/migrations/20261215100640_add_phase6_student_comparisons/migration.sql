-- CreateEnum
CREATE TYPE "ComparisonMode" AS ENUM ('INSTITUTION', 'UNIVERSITY', 'PROGRAMME', 'PROGRAMME_OFFERING');

-- CreateTable
CREATE TABLE "student_comparison_sets" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "mode" "ComparisonMode" NOT NULL,
    "context_json" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_comparison_sets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_comparison_items" (
    "id" UUID NOT NULL,
    "comparison_set_id" UUID NOT NULL,
    "mode" "ComparisonMode" NOT NULL,
    "display_order" INTEGER NOT NULL,
    "institution_id" UUID,
    "university_id" UUID,
    "programme_id" UUID,
    "offering_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_comparison_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_comparison_sets_student_profile_id_updated_at_idx" ON "student_comparison_sets"("student_profile_id", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "student_comparison_sets_student_profile_id_name_key" ON "student_comparison_sets"("student_profile_id", "name");

-- CreateIndex
CREATE INDEX "student_comparison_items_comparison_set_id_display_order_idx" ON "student_comparison_items"("comparison_set_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "student_comparison_items_comparison_set_id_institution_id_key" ON "student_comparison_items"("comparison_set_id", "institution_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_comparison_items_comparison_set_id_university_id_key" ON "student_comparison_items"("comparison_set_id", "university_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_comparison_items_comparison_set_id_programme_id_key" ON "student_comparison_items"("comparison_set_id", "programme_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_comparison_items_comparison_set_id_offering_id_key" ON "student_comparison_items"("comparison_set_id", "offering_id");

-- AddForeignKey
ALTER TABLE "student_comparison_sets" ADD CONSTRAINT "student_comparison_sets_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_comparison_items" ADD CONSTRAINT "student_comparison_items_comparison_set_id_fkey" FOREIGN KEY ("comparison_set_id") REFERENCES "student_comparison_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_comparison_items" ADD CONSTRAINT "student_comparison_items_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_comparison_items" ADD CONSTRAINT "student_comparison_items_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_comparison_items" ADD CONSTRAINT "student_comparison_items_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_comparison_items" ADD CONSTRAINT "student_comparison_items_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddCheckConstraint: Enforce strict 1-to-1 match between mode and target foreign key
ALTER TABLE "student_comparison_items" ADD CONSTRAINT "student_comparison_items_mode_target_check" CHECK (
  num_nonnulls(
    "institution_id",
    "university_id",
    "programme_id",
    "offering_id"
  ) = 1
  AND (
    ("mode" = 'INSTITUTION' AND "institution_id" IS NOT NULL) OR
    ("mode" = 'UNIVERSITY' AND "university_id" IS NOT NULL) OR
    ("mode" = 'PROGRAMME' AND "programme_id" IS NOT NULL) OR
    ("mode" = 'PROGRAMME_OFFERING' AND "offering_id" IS NOT NULL)
  )
);
