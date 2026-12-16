-- CreateEnum
CREATE TYPE "ShortlistEntityType" AS ENUM ('INSTITUTION', 'UNIVERSITY', 'PROGRAMME', 'PROGRAMME_OFFERING', 'EXAMINATION', 'ADMISSION_CYCLE', 'HISTORICAL_CUTOFF');

-- CreateEnum
CREATE TYPE "ShortlistPriority" AS ENUM ('HIGH', 'INTERESTED', 'EXPLORING');

-- CreateTable
CREATE TABLE "student_shortlist_collections" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "description" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_shortlist_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_shortlist_items" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "entity_type" "ShortlistEntityType" NOT NULL,
    "institution_id" UUID,
    "university_id" UUID,
    "programme_id" UUID,
    "offering_id" UUID,
    "examination_id" UUID,
    "admission_cycle_id" UUID,
    "historical_cutoff_id" UUID,
    "collection_id" UUID,
    "priority" "ShortlistPriority",
    "notes" VARCHAR(1000),
    "saved_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_shortlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_shortlist_collections_student_profile_id_idx" ON "student_shortlist_collections"("student_profile_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_collections_student_profile_id_name_key" ON "student_shortlist_collections"("student_profile_id", "name");

-- CreateIndex
CREATE INDEX "student_shortlist_items_student_profile_id_entity_type_save_idx" ON "student_shortlist_items"("student_profile_id", "entity_type", "saved_at");

-- CreateIndex
CREATE INDEX "student_shortlist_items_student_profile_id_priority_idx" ON "student_shortlist_items"("student_profile_id", "priority");

-- CreateIndex
CREATE INDEX "student_shortlist_items_collection_id_idx" ON "student_shortlist_items"("collection_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_inst_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "institution_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_univ_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "university_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_prog_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "programme_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_offe_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "offering_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_exam_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "examination_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_admi_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "admission_cycle_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_shortlist_items_student_profile_id_entity_type_hist_key" ON "student_shortlist_items"("student_profile_id", "entity_type", "historical_cutoff_id");

-- AddForeignKey
ALTER TABLE "student_shortlist_collections" ADD CONSTRAINT "student_shortlist_collections_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "student_shortlist_collections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_admission_cycle_id_fkey" FOREIGN KEY ("admission_cycle_id") REFERENCES "admission_cycles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_historical_cutoff_id_fkey" FOREIGN KEY ("historical_cutoff_id") REFERENCES "historical_cutoffs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddCheckConstraint: Enforce strict 1-to-1 match between entity_type and target foreign key
ALTER TABLE "student_shortlist_items" ADD CONSTRAINT "student_shortlist_items_entity_target_check" CHECK (
  num_nonnulls(
    "institution_id",
    "university_id",
    "programme_id",
    "offering_id",
    "examination_id",
    "admission_cycle_id",
    "historical_cutoff_id"
  ) = 1
  AND (
    ("entity_type" = 'INSTITUTION' AND "institution_id" IS NOT NULL) OR
    ("entity_type" = 'UNIVERSITY' AND "university_id" IS NOT NULL) OR
    ("entity_type" = 'PROGRAMME' AND "programme_id" IS NOT NULL) OR
    ("entity_type" = 'PROGRAMME_OFFERING' AND "offering_id" IS NOT NULL) OR
    ("entity_type" = 'EXAMINATION' AND "examination_id" IS NOT NULL) OR
    ("entity_type" = 'ADMISSION_CYCLE' AND "admission_cycle_id" IS NOT NULL) OR
    ("entity_type" = 'HISTORICAL_CUTOFF' AND "historical_cutoff_id" IS NOT NULL)
  )
);
