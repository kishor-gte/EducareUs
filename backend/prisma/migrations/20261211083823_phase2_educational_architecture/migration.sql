-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('DRAFT', 'REVIEW', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING_VERIFICATION', 'VERIFIED', 'DISPUTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "CompletenessStatus" AS ENUM ('STUB', 'PARTIAL', 'COMPLETE', 'ENRICHED');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL_FAILURE', 'FAILED');

-- CreateEnum
CREATE TYPE "RowProcessingStatus" AS ENUM ('PENDING', 'VALIDATED', 'APPLIED', 'SKIPPED', 'FAILED');

-- CreateEnum
CREATE TYPE "CorrectionStatus" AS ENUM ('OPEN', 'APPROVED', 'APPLIED', 'REJECTED');

-- CreateTable
CREATE TABLE "academic_sessions" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "name" VARCHAR(64) NOT NULL,
    "start_year" INTEGER NOT NULL,
    "end_year" INTEGER NOT NULL,
    "start_date" DATE,
    "end_date" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "academic_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "credit_systems" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "credit_systems_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "study_modes" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "study_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_modes" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "learning_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_durations" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "display_label" VARCHAR(128) NOT NULL,
    "years" INTEGER,
    "months" INTEGER,
    "semesters" INTEGER,
    "min_years" DECIMAL(4,2),
    "max_years" DECIMAL(4,2),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "programme_durations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "countries" (
    "id" UUID NOT NULL,
    "iso2" VARCHAR(2) NOT NULL,
    "iso3" VARCHAR(3) NOT NULL,
    "numeric_code" VARCHAR(8),
    "name" VARCHAR(128) NOT NULL,
    "official_name" VARCHAR(255),
    "phone_code" VARCHAR(16),
    "currency_code" VARCHAR(8),
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "states_and_uts" (
    "id" UUID NOT NULL,
    "country_id" UUID NOT NULL,
    "code" VARCHAR(16) NOT NULL,
    "lgd_code" VARCHAR(32),
    "census_code" VARCHAR(32),
    "name" VARCHAR(128) NOT NULL,
    "short_name" VARCHAR(64),
    "is_union_territory" BOOLEAN NOT NULL DEFAULT false,
    "capital_name" VARCHAR(128),
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "states_and_uts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" UUID NOT NULL,
    "state_id" UUID NOT NULL,
    "lgd_code" VARCHAR(32),
    "census_code" VARCHAR(32),
    "name" VARCHAR(128) NOT NULL,
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_districts" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "lgd_code" VARCHAR(32),
    "census_code" VARCHAR(32),
    "name" VARCHAR(128) NOT NULL,
    "sub_district_type" VARCHAR(64),
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sub_districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cities" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "sub_district_id" UUID,
    "lgd_code" VARCHAR(32),
    "census_code" VARCHAR(32),
    "name" VARCHAR(128) NOT NULL,
    "tier" VARCHAR(16),
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "towns" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "sub_district_id" UUID,
    "lgd_code" VARCHAR(32),
    "census_code" VARCHAR(32),
    "name" VARCHAR(128) NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "towns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "villages" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "sub_district_id" UUID,
    "lgd_code" VARCHAR(32),
    "census_code" VARCHAR(32),
    "name" VARCHAR(128) NOT NULL,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "alternate_names" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "villages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "postal_areas" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "sub_district_id" UUID,
    "city_id" UUID,
    "town_id" UUID,
    "village_id" UUID,
    "pincode" VARCHAR(12) NOT NULL,
    "post_office" VARCHAR(128) NOT NULL,
    "delivery_scope" VARCHAR(64),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "postal_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "education_levels" (
    "id" UUID NOT NULL,
    "parent_id" UUID,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "slug" VARCHAR(128) NOT NULL,
    "hierarchy_order" INTEGER NOT NULL DEFAULT 0,
    "is_post_class_10" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "education_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entry_qualification_levels" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "rank_order" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "entry_qualification_levels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "streams" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "slug" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "streams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "disciplines" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "is_interdisciplinary" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "disciplines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discipline_stream_mappings" (
    "id" UUID NOT NULL,
    "discipline_id" UUID NOT NULL,
    "stream_id" UUID NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discipline_stream_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_disciplines" (
    "id" UUID NOT NULL,
    "discipline_id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sub_disciplines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualification_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "qualification_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "degree_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "short_name" VARCHAR(32) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "degree_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "qualifications" (
    "id" UUID NOT NULL,
    "qualification_category_id" UUID NOT NULL,
    "degree_type_id" UUID,
    "education_level_id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "short_name" VARCHAR(64),
    "is_recognised" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "qualifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branches" (
    "id" UUID NOT NULL,
    "discipline_id" UUID NOT NULL,
    "sub_discipline_id" UUID,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "specialisations" (
    "id" UUID NOT NULL,
    "branch_id" UUID,
    "discipline_id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "specialisations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subjects" (
    "id" UUID NOT NULL,
    "discipline_id" UUID,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "subject_type" VARCHAR(64),
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subject_combinations" (
    "id" UUID NOT NULL,
    "education_level_id" UUID,
    "stream_id" UUID,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subject_combinations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subject_combination_items" (
    "id" UUID NOT NULL,
    "combination_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subject_combination_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programmes" (
    "id" UUID NOT NULL,
    "code" VARCHAR(96) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(96),
    "slug" VARCHAR(255) NOT NULL,
    "education_level_id" UUID NOT NULL,
    "qualification_id" UUID NOT NULL,
    "stream_id" UUID,
    "discipline_id" UUID,
    "sub_discipline_id" UUID,
    "branch_id" UUID,
    "specialisation_id" UUID,
    "default_duration_id" UUID,
    "default_study_mode_id" UUID,
    "default_learning_mode_id" UUID,
    "credit_system_id" UUID,
    "is_lateral_entry_allowed" BOOLEAN NOT NULL DEFAULT false,
    "is_interdisciplinary" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "completeness_status" "CompletenessStatus" NOT NULL DEFAULT 'STUB',
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "last_verified_at" TIMESTAMPTZ(6),
    "record_version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "programmes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_subjects" (
    "id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "semester_number" INTEGER,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "credits" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "programme_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_eligibilities" (
    "id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "entry_qualification_level_id" UUID NOT NULL,
    "pathway_type" VARCHAR(64) NOT NULL,
    "required_stream_id" UUID,
    "required_subject_combination_id" UUID,
    "min_percentage" DECIMAL(5,2),
    "min_age" INTEGER,
    "max_age" INTEGER,
    "is_lateral_entry" BOOLEAN NOT NULL DEFAULT false,
    "is_alternative_pathway" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "programme_eligibilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "higher_education_pathways" (
    "id" UUID NOT NULL,
    "source_education_level_id" UUID,
    "source_programme_id" UUID,
    "target_education_level_id" UUID,
    "target_programme_id" UUID,
    "pathway_name" VARCHAR(192) NOT NULL,
    "is_lateral_entry" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "higher_education_pathways_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_ownerships" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_ownerships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "universities" (
    "id" UUID NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "slug" VARCHAR(255) NOT NULL,
    "university_category" VARCHAR(64) NOT NULL,
    "aishe_code" VARCHAR(64),
    "ugc_id" VARCHAR(64),
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "district_id" UUID,
    "established_year" INTEGER,
    "website_url" VARCHAR(512),
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "last_verified_at" TIMESTAMPTZ(6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "universities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "educational_institutions" (
    "id" UUID NOT NULL,
    "canonical_name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(96),
    "slug" VARCHAR(255) NOT NULL,
    "institution_type_id" UUID NOT NULL,
    "ownership_id" UUID NOT NULL,
    "university_status" VARCHAR(64) NOT NULL DEFAULT 'NON_UNIVERSITY',
    "autonomy_status" VARCHAR(64) NOT NULL DEFAULT 'NON_AUTONOMOUS',
    "is_institute_of_national_importance" BOOLEAN NOT NULL DEFAULT false,
    "is_open_education" BOOLEAN NOT NULL DEFAULT false,
    "is_online_education" BOOLEAN NOT NULL DEFAULT false,
    "parent_university_id" UUID,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "district_id" UUID,
    "established_year" INTEGER,
    "description" TEXT,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "completeness_status" "CompletenessStatus" NOT NULL DEFAULT 'STUB',
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "last_verified_at" TIMESTAMPTZ(6),
    "record_version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "educational_institutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_identifiers" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "identifier_type" VARCHAR(64) NOT NULL,
    "identifier_value" VARCHAR(128) NOT NULL,
    "issuing_authority" VARCHAR(128),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_identifiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_campuses" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_name" VARCHAR(192) NOT NULL,
    "campus_code" VARCHAR(64),
    "is_main_campus" BOOLEAN NOT NULL DEFAULT false,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "district_id" UUID,
    "sub_district_id" UUID,
    "city_id" UUID,
    "town_id" UUID,
    "village_id" UUID,
    "postal_area_id" UUID,
    "latitude" DECIMAL(9,6),
    "longitude" DECIMAL(9,6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_campuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_departments" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "discipline_id" UUID,
    "name" VARCHAR(192) NOT NULL,
    "code" VARCHAR(64),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_addresses" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "address_type" VARCHAR(64) NOT NULL,
    "address_line_1" VARCHAR(255) NOT NULL,
    "address_line_2" VARCHAR(255),
    "landmark" VARCHAR(192),
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "district_id" UUID,
    "sub_district_id" UUID,
    "city_id" UUID,
    "town_id" UUID,
    "village_id" UUID,
    "postal_area_id" UUID,
    "pincode" VARCHAR(12),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_contacts" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "contact_type" VARCHAR(64) NOT NULL,
    "contact_person" VARCHAR(128),
    "designation" VARCHAR(128),
    "email" VARCHAR(192),
    "phone" VARCHAR(32),
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_websites" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "website_type" VARCHAR(64) NOT NULL,
    "url" VARCHAR(512) NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_websites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_media" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "media_type" VARCHAR(64) NOT NULL,
    "title" VARCHAR(192),
    "url" VARCHAR(512) NOT NULL,
    "source_attribution" VARCHAR(255),
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_facilities" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "facility_code" VARCHAR(64) NOT NULL,
    "facility_name" VARCHAR(128) NOT NULL,
    "details" TEXT,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_facilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_affiliations" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "university_id" UUID NOT NULL,
    "affiliation_type" VARCHAR(64) NOT NULL,
    "reference_number" VARCHAR(128),
    "effective_from" DATE,
    "effective_to" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_affiliations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "education_boards" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "board_scope" VARCHAR(64) NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "website_url" VARCHAR(512),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "education_boards_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_board_affiliations" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "board_id" UUID NOT NULL,
    "affiliation_code" VARCHAR(128),
    "effective_from" DATE,
    "effective_to" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_board_affiliations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regulatory_authorities" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "jurisdiction_scope" VARCHAR(64) NOT NULL,
    "website_url" VARCHAR(512),
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "regulatory_authorities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_recognitions" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "authority_id" UUID NOT NULL,
    "recognition_type" VARCHAR(96) NOT NULL,
    "reference_number" VARCHAR(128),
    "valid_from" DATE,
    "valid_to" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_recognitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_approvals" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "authority_id" UUID NOT NULL,
    "academic_session_id" UUID,
    "approval_type" VARCHAR(96) NOT NULL,
    "approval_number" VARCHAR(128),
    "approved_intake" INTEGER,
    "valid_from" DATE,
    "valid_to" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_accreditations" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "accrediting_body" VARCHAR(128) NOT NULL,
    "grade_or_status" VARCHAR(64) NOT NULL,
    "score" DECIMAL(6,3),
    "cycle_number" INTEGER,
    "valid_from" DATE,
    "valid_to" DATE,
    "is_current" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_accreditations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "institution_rankings" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "ranking_agency" VARCHAR(128) NOT NULL,
    "ranking_category" VARCHAR(128) NOT NULL,
    "rank_position" INTEGER,
    "rank_band" VARCHAR(64),
    "score" DECIMAL(6,2),
    "academic_year" INTEGER NOT NULL,
    "source_url" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "institution_rankings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_offerings" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID NOT NULL,
    "department_id" UUID,
    "programme_id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "study_mode_id" UUID NOT NULL,
    "learning_mode_id" UUID NOT NULL,
    "duration_id" UUID,
    "admission_method_id" UUID,
    "offering_code" VARCHAR(96),
    "total_intake" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "completeness_status" "CompletenessStatus" NOT NULL DEFAULT 'STUB',
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "last_verified_at" TIMESTAMPTZ(6),
    "record_version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "programme_offerings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_approvals" (
    "id" UUID NOT NULL,
    "offering_id" UUID NOT NULL,
    "authority_id" UUID NOT NULL,
    "academic_session_id" UUID,
    "approved_seats" INTEGER,
    "approval_code" VARCHAR(128),
    "valid_from" DATE,
    "valid_to" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "programme_approvals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_authorities" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "scope" VARCHAR(64) NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "website_url" VARCHAR(512),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_authorities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_score_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "scale_description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_score_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_rank_types" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_rank_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examinations" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "slug" VARCHAR(255) NOT NULL,
    "category_id" UUID NOT NULL,
    "authority_id" UUID NOT NULL,
    "score_type_id" UUID,
    "rank_type_id" UUID,
    "exam_purpose" VARCHAR(64) NOT NULL,
    "scope_level" VARCHAR(64) NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "official_url" VARCHAR(512),
    "description" TEXT,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "completeness_status" "CompletenessStatus" NOT NULL DEFAULT 'STUB',
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "last_verified_at" TIMESTAMPTZ(6),
    "record_version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examinations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_sessions" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "session_code" VARCHAR(64) NOT NULL,
    "session_label" VARCHAR(128) NOT NULL,
    "attempt_number" INTEGER,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_schedules" (
    "id" UUID NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "event_type" VARCHAR(64) NOT NULL,
    "event_name" VARCHAR(192) NOT NULL,
    "start_date" TIMESTAMPTZ(6),
    "end_date" TIMESTAMPTZ(6),
    "is_tentative" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_eligibilities" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "entry_qualification_level_id" UUID,
    "required_stream_id" UUID,
    "min_age" INTEGER,
    "max_age" INTEGER,
    "max_attempts" INTEGER,
    "min_percentage" DECIMAL(5,2),
    "domicile_notes" TEXT,
    "eligibility_summary" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_eligibilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_patterns" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "paper_name" VARCHAR(160) NOT NULL,
    "mode_of_exam" VARCHAR(64) NOT NULL,
    "duration_minutes" INTEGER,
    "total_marks" DECIMAL(8,2),
    "total_questions" INTEGER,
    "marking_scheme" TEXT,
    "languages_offered" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_patterns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_subjects" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "subject_id" UUID NOT NULL,
    "paper_name" VARCHAR(128),
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "weightage_percent" DECIMAL(5,2),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_syllabi" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "subject_id" UUID,
    "academic_session_id" UUID,
    "title" VARCHAR(255) NOT NULL,
    "syllabus_summary" TEXT,
    "official_document_url" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_syllabi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_applications" (
    "id" UUID NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "application_mode" VARCHAR(64) NOT NULL,
    "application_url" VARCHAR(512),
    "correction_window_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_fees" (
    "id" UUID NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "reservation_category_id" UUID,
    "applicant_category_label" VARCHAR(128) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_fees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_programme_mappings" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "is_primary_pathway" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_programme_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_institution_mappings" (
    "id" UUID NOT NULL,
    "examination_id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "offering_id" UUID,
    "academic_session_id" UUID,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "examination_institution_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "examination_result_schedules" (
    "id" UUID NOT NULL,
    "exam_session_id" UUID NOT NULL,
    "result_type" VARCHAR(64) NOT NULL,
    "expected_date" TIMESTAMPTZ(6),
    "declared_at" TIMESTAMPTZ(6),
    "result_portal_url" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "examination_result_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_authorities" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "authority_scope" VARCHAR(64) NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "website_url" VARCHAR(512),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admission_authorities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_methods" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admission_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_cycles" (
    "id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "authority_id" UUID NOT NULL,
    "state_id" UUID,
    "cycle_code" VARCHAR(64) NOT NULL,
    "cycle_name" VARCHAR(192) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admission_cycles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "counselling_schemes" (
    "id" UUID NOT NULL,
    "admission_cycle_id" UUID NOT NULL,
    "scheme_code" VARCHAR(64) NOT NULL,
    "scheme_name" VARCHAR(192) NOT NULL,
    "official_url" VARCHAR(512),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "counselling_schemes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "counselling_rounds" (
    "id" UUID NOT NULL,
    "counselling_scheme_id" UUID NOT NULL,
    "round_number" INTEGER NOT NULL,
    "round_name" VARCHAR(128) NOT NULL,
    "round_type" VARCHAR(64) NOT NULL,
    "start_date" TIMESTAMPTZ(6),
    "end_date" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "counselling_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_quotas" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "scope" VARCHAR(64) NOT NULL,
    "state_id" UUID,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admission_quotas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservation_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "state_id" UUID,
    "is_central_category" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "reservation_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eligibility_rules" (
    "id" UUID NOT NULL,
    "admission_cycle_id" UUID,
    "offering_id" UUID,
    "programme_id" UUID,
    "entry_qualification_level_id" UUID,
    "min_percentage" DECIMAL(5,2),
    "rule_description" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "eligibility_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "domicile_rules" (
    "id" UUID NOT NULL,
    "admission_cycle_id" UUID,
    "state_id" UUID NOT NULL,
    "quota_id" UUID,
    "rule_name" VARCHAR(192) NOT NULL,
    "residency_years_required" INTEGER,
    "rule_details" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "domicile_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_matrices" (
    "id" UUID NOT NULL,
    "admission_cycle_id" UUID NOT NULL,
    "offering_id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "total_approved_seats" INTEGER NOT NULL,
    "intake_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "seat_matrices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_availabilities" (
    "id" UUID NOT NULL,
    "seat_matrix_id" UUID NOT NULL,
    "counselling_round_id" UUID,
    "quota_id" UUID NOT NULL,
    "reservation_category_id" UUID NOT NULL,
    "total_seats" INTEGER NOT NULL,
    "available_seats" INTEGER NOT NULL,
    "filled_seats" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "seat_availabilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "historical_cutoffs" (
    "id" UUID NOT NULL,
    "offering_id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "examination_id" UUID,
    "counselling_round_id" UUID,
    "quota_id" UUID NOT NULL,
    "reservation_category_id" UUID NOT NULL,
    "cutoff_type" VARCHAR(64) NOT NULL,
    "opening_rank" INTEGER,
    "closing_rank" INTEGER,
    "opening_score" DECIMAL(10,4),
    "closing_score" DECIMAL(10,4),
    "cutoff_percentage" DECIMAL(5,2),
    "source_url" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "historical_cutoffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_schedules" (
    "id" UUID NOT NULL,
    "counselling_round_id" UUID NOT NULL,
    "event_name" VARCHAR(192) NOT NULL,
    "event_date" TIMESTAMPTZ(6),
    "end_date" TIMESTAMPTZ(6),
    "is_tentative" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admission_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admission_document_requirements" (
    "id" UUID NOT NULL,
    "admission_cycle_id" UUID,
    "offering_id" UUID,
    "document_code" VARCHAR(64) NOT NULL,
    "document_name" VARCHAR(192) NOT NULL,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admission_document_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_categories" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "fee_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_structures" (
    "id" UUID NOT NULL,
    "offering_id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "quota_id" UUID,
    "reservation_category_id" UUID,
    "total_annual_amount" DECIMAL(14,2) NOT NULL,
    "total_programme_amount" DECIMAL(14,2),
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "effective_from" DATE,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "fee_structures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fee_components" (
    "id" UUID NOT NULL,
    "fee_structure_id" UUID NOT NULL,
    "fee_category_id" UUID NOT NULL,
    "frequency" VARCHAR(64) NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "is_refundable" BOOLEAN NOT NULL DEFAULT false,
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "fee_components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hostel_fees" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "campus_id" UUID,
    "academic_session_id" UUID NOT NULL,
    "room_type" VARCHAR(96) NOT NULL,
    "gender_scope" VARCHAR(32),
    "includes_mess" BOOLEAN NOT NULL DEFAULT false,
    "annual_amount" DECIMAL(14,2) NOT NULL,
    "caution_deposit" DECIMAL(14,2),
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "hostel_fees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_providers" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "provider_type" VARCHAR(64) NOT NULL,
    "country_id" UUID NOT NULL,
    "state_id" UUID,
    "website_url" VARCHAR(512),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarships" (
    "id" UUID NOT NULL,
    "provider_id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "slug" VARCHAR(255) NOT NULL,
    "portal_name" VARCHAR(128),
    "official_url" VARCHAR(512),
    "benefit_type" VARCHAR(64) NOT NULL,
    "max_annual_amount" DECIMAL(14,2),
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "description" TEXT,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "last_verified_at" TIMESTAMPTZ(6),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_eligibilities" (
    "id" UUID NOT NULL,
    "scholarship_id" UUID NOT NULL,
    "education_level_id" UUID,
    "stream_id" UUID,
    "reservation_category_id" UUID,
    "state_id" UUID,
    "max_family_income" DECIMAL(14,2),
    "min_percentage" DECIMAL(5,2),
    "gender_scope" VARCHAR(32),
    "eligibility_summary" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_eligibilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_application_schedules" (
    "id" UUID NOT NULL,
    "scholarship_id" UUID NOT NULL,
    "academic_session_id" UUID NOT NULL,
    "open_date" TIMESTAMPTZ(6),
    "close_date" TIMESTAMPTZ(6),
    "renewal_deadline" TIMESTAMPTZ(6),
    "application_url" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "scholarship_application_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_programme_mappings" (
    "id" UUID NOT NULL,
    "scholarship_id" UUID NOT NULL,
    "programme_id" UUID,
    "education_level_id" UUID,
    "discipline_id" UUID,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scholarship_programme_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "financial_assistance_schemes" (
    "id" UUID NOT NULL,
    "institution_id" UUID,
    "provider_id" UUID,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "assistance_type" VARCHAR(64) NOT NULL,
    "max_benefit_amount" DECIMAL(14,2),
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "interest_subsidy_notes" TEXT,
    "official_url" VARCHAR(512),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "financial_assistance_schemes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_categories" (
    "id" UUID NOT NULL,
    "parent_id" UUID,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "slug" VARCHAR(128) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "career_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_roles" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "summary" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "career_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_pathways" (
    "id" UUID NOT NULL,
    "career_role_id" UUID NOT NULL,
    "entry_qualification_level_id" UUID,
    "pathway_title" VARCHAR(192) NOT NULL,
    "typical_timeline" VARCHAR(128),
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "career_pathways_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_career_mappings" (
    "id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "career_role_id" UUID NOT NULL,
    "relevance_level" VARCHAR(32) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "programme_career_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skills" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "slug" VARCHAR(128) NOT NULL,
    "skill_type" VARCHAR(64) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "skills_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "programme_skill_mappings" (
    "id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "skill_id" UUID NOT NULL,
    "proficiency_target" VARCHAR(64),
    "is_core" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "programme_skill_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professional_certifications" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "issuing_body" VARCHAR(192) NOT NULL,
    "discipline_id" UUID,
    "official_url" VARCHAR(512),
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "professional_certifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_statistics" (
    "id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "offering_id" UUID,
    "academic_session_id" UUID NOT NULL,
    "eligible_students" INTEGER,
    "placed_students" INTEGER,
    "higher_studies_students" INTEGER,
    "median_ctc" DECIMAL(14,2),
    "highest_ctc" DECIMAL(14,2),
    "average_ctc" DECIMAL(14,2),
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "source_url" VARCHAR(512),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "placement_statistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_recruiters" (
    "id" UUID NOT NULL,
    "placement_stat_id" UUID NOT NULL,
    "recruiter_name" VARCHAR(192) NOT NULL,
    "sector" VARCHAR(128),
    "offers_count" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_recruiters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "internship_opportunities" (
    "id" UUID NOT NULL,
    "institution_id" UUID,
    "programme_id" UUID,
    "title" VARCHAR(192) NOT NULL,
    "sector" VARCHAR(128),
    "is_mandatory" BOOLEAN NOT NULL DEFAULT false,
    "typical_duration_weeks" INTEGER,
    "stipend_min" DECIMAL(14,2),
    "stipend_max" DECIMAL(14,2),
    "currency_code" VARCHAR(8) NOT NULL DEFAULT 'INR',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "internship_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_sources" (
    "id" UUID NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_name" VARCHAR(64),
    "organisation_name" VARCHAR(255) NOT NULL,
    "source_category" VARCHAR(64) NOT NULL,
    "official_domain" VARCHAR(192),
    "official_url" VARCHAR(512),
    "jurisdiction_scope" VARCHAR(64) NOT NULL,
    "state_id" UUID,
    "is_official" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "data_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_datasets" (
    "id" UUID NOT NULL,
    "data_source_id" UUID NOT NULL,
    "dataset_code" VARCHAR(96) NOT NULL,
    "dataset_name" VARCHAR(255) NOT NULL,
    "academic_session_id" UUID,
    "education_level_id" UUID,
    "state_id" UUID,
    "institution_type_id" UUID,
    "source_url" VARCHAR(512),
    "published_at" TIMESTAMPTZ(6),
    "checksum" VARCHAR(128),
    "coverage_notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "source_datasets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "source_record_identifiers" (
    "id" UUID NOT NULL,
    "data_source_id" UUID NOT NULL,
    "dataset_id" UUID,
    "import_batch_id" UUID,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" UUID NOT NULL,
    "external_identifier" VARCHAR(192) NOT NULL,
    "official_source_url" VARCHAR(512),
    "academic_year" VARCHAR(32),
    "source_published_at" TIMESTAMPTZ(6),
    "last_synced_at" TIMESTAMPTZ(6),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "source_record_identifiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_verifications" (
    "id" UUID NOT NULL,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" UUID NOT NULL,
    "data_source_id" UUID,
    "verification_status" "VerificationStatus" NOT NULL,
    "verified_by" VARCHAR(128),
    "verified_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_versions" (
    "id" UUID NOT NULL,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "change_summary" TEXT NOT NULL,
    "snapshot_hash" VARCHAR(128),
    "changed_by" VARCHAR(128),
    "changed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_batches" (
    "id" UUID NOT NULL,
    "data_source_id" UUID NOT NULL,
    "dataset_id" UUID,
    "academic_session_id" UUID,
    "batch_code" VARCHAR(96) NOT NULL,
    "status" "BatchStatus" NOT NULL DEFAULT 'QUEUED',
    "total_rows" INTEGER NOT NULL DEFAULT 0,
    "processed_rows" INTEGER NOT NULL DEFAULT 0,
    "succeeded_rows" INTEGER NOT NULL DEFAULT 0,
    "failed_rows" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "initiated_by" VARCHAR(128),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "import_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_files" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(128) NOT NULL,
    "file_size_bytes" BIGINT NOT NULL,
    "checksum_sha256" VARCHAR(64) NOT NULL,
    "storage_key" VARCHAR(512),
    "row_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_rows" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "import_file_id" UUID,
    "row_number" INTEGER NOT NULL,
    "external_row_key" VARCHAR(192),
    "raw_payload_hash" VARCHAR(64) NOT NULL,
    "raw_payload" JSONB NOT NULL,
    "status" "RowProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "target_entity_type" VARCHAR(64),
    "target_entity_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "import_rows_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "import_errors" (
    "id" UUID NOT NULL,
    "import_batch_id" UUID NOT NULL,
    "import_row_id" UUID,
    "error_code" VARCHAR(64) NOT NULL,
    "field_name" VARCHAR(128),
    "error_message" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "import_errors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_corrections" (
    "id" UUID NOT NULL,
    "entity_type" VARCHAR(64) NOT NULL,
    "entity_id" UUID NOT NULL,
    "field_name" VARCHAR(128) NOT NULL,
    "old_value_summary" TEXT,
    "new_value_summary" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "source_url" VARCHAR(512),
    "status" "CorrectionStatus" NOT NULL DEFAULT 'OPEN',
    "requested_by" VARCHAR(128),
    "reviewed_by" VARCHAR(128),
    "applied_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "data_corrections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "academic_sessions_code_key" ON "academic_sessions"("code");

-- CreateIndex
CREATE INDEX "academic_sessions_start_year_end_year_idx" ON "academic_sessions"("start_year", "end_year");

-- CreateIndex
CREATE INDEX "academic_sessions_is_current_is_active_idx" ON "academic_sessions"("is_current", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "credit_systems_code_key" ON "credit_systems"("code");

-- CreateIndex
CREATE UNIQUE INDEX "study_modes_code_key" ON "study_modes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "learning_modes_code_key" ON "learning_modes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "programme_durations_code_key" ON "programme_durations"("code");

-- CreateIndex
CREATE UNIQUE INDEX "countries_iso2_key" ON "countries"("iso2");

-- CreateIndex
CREATE UNIQUE INDEX "countries_iso3_key" ON "countries"("iso3");

-- CreateIndex
CREATE UNIQUE INDEX "countries_numeric_code_key" ON "countries"("numeric_code");

-- CreateIndex
CREATE INDEX "countries_name_idx" ON "countries"("name");

-- CreateIndex
CREATE UNIQUE INDEX "states_and_uts_lgd_code_key" ON "states_and_uts"("lgd_code");

-- CreateIndex
CREATE UNIQUE INDEX "states_and_uts_census_code_key" ON "states_and_uts"("census_code");

-- CreateIndex
CREATE INDEX "states_and_uts_country_id_is_union_territory_idx" ON "states_and_uts"("country_id", "is_union_territory");

-- CreateIndex
CREATE UNIQUE INDEX "states_and_uts_country_id_code_key" ON "states_and_uts"("country_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "states_and_uts_country_id_name_key" ON "states_and_uts"("country_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "districts_lgd_code_key" ON "districts"("lgd_code");

-- CreateIndex
CREATE UNIQUE INDEX "districts_census_code_key" ON "districts"("census_code");

-- CreateIndex
CREATE INDEX "districts_state_id_idx" ON "districts"("state_id");

-- CreateIndex
CREATE INDEX "districts_name_idx" ON "districts"("name");

-- CreateIndex
CREATE UNIQUE INDEX "districts_state_id_name_key" ON "districts"("state_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "sub_districts_lgd_code_key" ON "sub_districts"("lgd_code");

-- CreateIndex
CREATE UNIQUE INDEX "sub_districts_census_code_key" ON "sub_districts"("census_code");

-- CreateIndex
CREATE INDEX "sub_districts_district_id_idx" ON "sub_districts"("district_id");

-- CreateIndex
CREATE UNIQUE INDEX "sub_districts_district_id_name_key" ON "sub_districts"("district_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "cities_lgd_code_key" ON "cities"("lgd_code");

-- CreateIndex
CREATE UNIQUE INDEX "cities_census_code_key" ON "cities"("census_code");

-- CreateIndex
CREATE INDEX "cities_district_id_idx" ON "cities"("district_id");

-- CreateIndex
CREATE INDEX "cities_name_idx" ON "cities"("name");

-- CreateIndex
CREATE UNIQUE INDEX "cities_district_id_name_key" ON "cities"("district_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "towns_lgd_code_key" ON "towns"("lgd_code");

-- CreateIndex
CREATE UNIQUE INDEX "towns_census_code_key" ON "towns"("census_code");

-- CreateIndex
CREATE INDEX "towns_district_id_idx" ON "towns"("district_id");

-- CreateIndex
CREATE UNIQUE INDEX "towns_district_id_name_key" ON "towns"("district_id", "name");

-- CreateIndex
CREATE UNIQUE INDEX "villages_lgd_code_key" ON "villages"("lgd_code");

-- CreateIndex
CREATE UNIQUE INDEX "villages_census_code_key" ON "villages"("census_code");

-- CreateIndex
CREATE INDEX "villages_district_id_name_idx" ON "villages"("district_id", "name");

-- CreateIndex
CREATE INDEX "villages_sub_district_id_idx" ON "villages"("sub_district_id");

-- CreateIndex
CREATE INDEX "postal_areas_pincode_idx" ON "postal_areas"("pincode");

-- CreateIndex
CREATE INDEX "postal_areas_district_id_idx" ON "postal_areas"("district_id");

-- CreateIndex
CREATE UNIQUE INDEX "postal_areas_pincode_post_office_district_id_key" ON "postal_areas"("pincode", "post_office", "district_id");

-- CreateIndex
CREATE UNIQUE INDEX "education_levels_code_key" ON "education_levels"("code");

-- CreateIndex
CREATE UNIQUE INDEX "education_levels_slug_key" ON "education_levels"("slug");

-- CreateIndex
CREATE INDEX "education_levels_parent_id_idx" ON "education_levels"("parent_id");

-- CreateIndex
CREATE INDEX "education_levels_hierarchy_order_is_post_class_10_idx" ON "education_levels"("hierarchy_order", "is_post_class_10");

-- CreateIndex
CREATE UNIQUE INDEX "entry_qualification_levels_code_key" ON "entry_qualification_levels"("code");

-- CreateIndex
CREATE INDEX "entry_qualification_levels_rank_order_idx" ON "entry_qualification_levels"("rank_order");

-- CreateIndex
CREATE UNIQUE INDEX "streams_code_key" ON "streams"("code");

-- CreateIndex
CREATE UNIQUE INDEX "streams_slug_key" ON "streams"("slug");

-- CreateIndex
CREATE INDEX "streams_sort_order_is_active_idx" ON "streams"("sort_order", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "disciplines_code_key" ON "disciplines"("code");

-- CreateIndex
CREATE UNIQUE INDEX "disciplines_slug_key" ON "disciplines"("slug");

-- CreateIndex
CREATE INDEX "disciplines_name_idx" ON "disciplines"("name");

-- CreateIndex
CREATE INDEX "discipline_stream_mappings_stream_id_idx" ON "discipline_stream_mappings"("stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "discipline_stream_mappings_discipline_id_stream_id_key" ON "discipline_stream_mappings"("discipline_id", "stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "sub_disciplines_slug_key" ON "sub_disciplines"("slug");

-- CreateIndex
CREATE INDEX "sub_disciplines_discipline_id_idx" ON "sub_disciplines"("discipline_id");

-- CreateIndex
CREATE UNIQUE INDEX "sub_disciplines_discipline_id_code_key" ON "sub_disciplines"("discipline_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "qualification_categories_code_key" ON "qualification_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "degree_types_code_key" ON "degree_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "qualifications_code_key" ON "qualifications"("code");

-- CreateIndex
CREATE INDEX "qualifications_qualification_category_id_idx" ON "qualifications"("qualification_category_id");

-- CreateIndex
CREATE INDEX "qualifications_education_level_id_idx" ON "qualifications"("education_level_id");

-- CreateIndex
CREATE UNIQUE INDEX "branches_slug_key" ON "branches"("slug");

-- CreateIndex
CREATE INDEX "branches_discipline_id_idx" ON "branches"("discipline_id");

-- CreateIndex
CREATE INDEX "branches_sub_discipline_id_idx" ON "branches"("sub_discipline_id");

-- CreateIndex
CREATE UNIQUE INDEX "branches_discipline_id_code_key" ON "branches"("discipline_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "specialisations_slug_key" ON "specialisations"("slug");

-- CreateIndex
CREATE INDEX "specialisations_branch_id_idx" ON "specialisations"("branch_id");

-- CreateIndex
CREATE INDEX "specialisations_discipline_id_idx" ON "specialisations"("discipline_id");

-- CreateIndex
CREATE UNIQUE INDEX "specialisations_discipline_id_code_key" ON "specialisations"("discipline_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_code_key" ON "subjects"("code");

-- CreateIndex
CREATE UNIQUE INDEX "subjects_slug_key" ON "subjects"("slug");

-- CreateIndex
CREATE INDEX "subjects_discipline_id_idx" ON "subjects"("discipline_id");

-- CreateIndex
CREATE INDEX "subjects_name_idx" ON "subjects"("name");

-- CreateIndex
CREATE UNIQUE INDEX "subject_combinations_code_key" ON "subject_combinations"("code");

-- CreateIndex
CREATE INDEX "subject_combinations_education_level_id_stream_id_idx" ON "subject_combinations"("education_level_id", "stream_id");

-- CreateIndex
CREATE INDEX "subject_combination_items_subject_id_idx" ON "subject_combination_items"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "subject_combination_items_combination_id_subject_id_key" ON "subject_combination_items"("combination_id", "subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "programmes_code_key" ON "programmes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "programmes_slug_key" ON "programmes"("slug");

-- CreateIndex
CREATE INDEX "programmes_education_level_id_stream_id_discipline_id_idx" ON "programmes"("education_level_id", "stream_id", "discipline_id");

-- CreateIndex
CREATE INDEX "programmes_qualification_id_branch_id_specialisation_id_idx" ON "programmes"("qualification_id", "branch_id", "specialisation_id");

-- CreateIndex
CREATE INDEX "programmes_publication_status_is_active_idx" ON "programmes"("publication_status", "is_active");

-- CreateIndex
CREATE INDEX "programme_subjects_subject_id_idx" ON "programme_subjects"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "programme_subjects_programme_id_subject_id_semester_number_key" ON "programme_subjects"("programme_id", "subject_id", "semester_number");

-- CreateIndex
CREATE INDEX "programme_eligibilities_programme_id_pathway_type_idx" ON "programme_eligibilities"("programme_id", "pathway_type");

-- CreateIndex
CREATE INDEX "programme_eligibilities_entry_qualification_level_id_idx" ON "programme_eligibilities"("entry_qualification_level_id");

-- CreateIndex
CREATE INDEX "higher_education_pathways_source_education_level_id_target__idx" ON "higher_education_pathways"("source_education_level_id", "target_education_level_id");

-- CreateIndex
CREATE INDEX "higher_education_pathways_source_programme_id_target_progra_idx" ON "higher_education_pathways"("source_programme_id", "target_programme_id");

-- CreateIndex
CREATE UNIQUE INDEX "institution_types_code_key" ON "institution_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "institution_ownerships_code_key" ON "institution_ownerships"("code");

-- CreateIndex
CREATE UNIQUE INDEX "universities_slug_key" ON "universities"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "universities_aishe_code_key" ON "universities"("aishe_code");

-- CreateIndex
CREATE UNIQUE INDEX "universities_ugc_id_key" ON "universities"("ugc_id");

-- CreateIndex
CREATE INDEX "universities_state_id_district_id_idx" ON "universities"("state_id", "district_id");

-- CreateIndex
CREATE INDEX "universities_university_category_idx" ON "universities"("university_category");

-- CreateIndex
CREATE INDEX "universities_name_idx" ON "universities"("name");

-- CreateIndex
CREATE UNIQUE INDEX "educational_institutions_slug_key" ON "educational_institutions"("slug");

-- CreateIndex
CREATE INDEX "educational_institutions_state_id_district_id_idx" ON "educational_institutions"("state_id", "district_id");

-- CreateIndex
CREATE INDEX "educational_institutions_institution_type_id_ownership_id_idx" ON "educational_institutions"("institution_type_id", "ownership_id");

-- CreateIndex
CREATE INDEX "educational_institutions_university_status_autonomy_status_idx" ON "educational_institutions"("university_status", "autonomy_status");

-- CreateIndex
CREATE INDEX "educational_institutions_publication_status_verification_st_idx" ON "educational_institutions"("publication_status", "verification_status", "is_active");

-- CreateIndex
CREATE INDEX "educational_institutions_canonical_name_idx" ON "educational_institutions"("canonical_name");

-- CreateIndex
CREATE INDEX "institution_identifiers_institution_id_idx" ON "institution_identifiers"("institution_id");

-- CreateIndex
CREATE UNIQUE INDEX "institution_identifiers_identifier_type_identifier_value_key" ON "institution_identifiers"("identifier_type", "identifier_value");

-- CreateIndex
CREATE INDEX "institution_campuses_institution_id_is_main_campus_idx" ON "institution_campuses"("institution_id", "is_main_campus");

-- CreateIndex
CREATE INDEX "institution_campuses_state_id_district_id_idx" ON "institution_campuses"("state_id", "district_id");

-- CreateIndex
CREATE UNIQUE INDEX "institution_campuses_institution_id_campus_name_key" ON "institution_campuses"("institution_id", "campus_name");

-- CreateIndex
CREATE INDEX "institution_departments_campus_id_idx" ON "institution_departments"("campus_id");

-- CreateIndex
CREATE INDEX "institution_departments_discipline_id_idx" ON "institution_departments"("discipline_id");

-- CreateIndex
CREATE UNIQUE INDEX "institution_departments_institution_id_name_key" ON "institution_departments"("institution_id", "name");

-- CreateIndex
CREATE INDEX "institution_addresses_institution_id_is_primary_idx" ON "institution_addresses"("institution_id", "is_primary");

-- CreateIndex
CREATE INDEX "institution_addresses_state_id_district_id_pincode_idx" ON "institution_addresses"("state_id", "district_id", "pincode");

-- CreateIndex
CREATE INDEX "institution_contacts_institution_id_contact_type_idx" ON "institution_contacts"("institution_id", "contact_type");

-- CreateIndex
CREATE INDEX "institution_websites_institution_id_is_primary_idx" ON "institution_websites"("institution_id", "is_primary");

-- CreateIndex
CREATE INDEX "institution_media_institution_id_media_type_idx" ON "institution_media"("institution_id", "media_type");

-- CreateIndex
CREATE INDEX "institution_facilities_institution_id_idx" ON "institution_facilities"("institution_id");

-- CreateIndex
CREATE UNIQUE INDEX "institution_facilities_institution_id_campus_id_facility_co_key" ON "institution_facilities"("institution_id", "campus_id", "facility_code");

-- CreateIndex
CREATE INDEX "institution_affiliations_institution_id_is_current_idx" ON "institution_affiliations"("institution_id", "is_current");

-- CreateIndex
CREATE INDEX "institution_affiliations_university_id_is_current_idx" ON "institution_affiliations"("university_id", "is_current");

-- CreateIndex
CREATE UNIQUE INDEX "education_boards_code_key" ON "education_boards"("code");

-- CreateIndex
CREATE INDEX "education_boards_board_scope_state_id_idx" ON "education_boards"("board_scope", "state_id");

-- CreateIndex
CREATE INDEX "institution_board_affiliations_institution_id_is_current_idx" ON "institution_board_affiliations"("institution_id", "is_current");

-- CreateIndex
CREATE INDEX "institution_board_affiliations_board_id_affiliation_code_idx" ON "institution_board_affiliations"("board_id", "affiliation_code");

-- CreateIndex
CREATE UNIQUE INDEX "regulatory_authorities_code_key" ON "regulatory_authorities"("code");

-- CreateIndex
CREATE INDEX "institution_recognitions_institution_id_is_current_idx" ON "institution_recognitions"("institution_id", "is_current");

-- CreateIndex
CREATE INDEX "institution_recognitions_authority_id_idx" ON "institution_recognitions"("authority_id");

-- CreateIndex
CREATE INDEX "institution_approvals_institution_id_academic_session_id_is_idx" ON "institution_approvals"("institution_id", "academic_session_id", "is_current");

-- CreateIndex
CREATE INDEX "institution_approvals_authority_id_idx" ON "institution_approvals"("authority_id");

-- CreateIndex
CREATE INDEX "institution_accreditations_institution_id_accrediting_body__idx" ON "institution_accreditations"("institution_id", "accrediting_body", "is_current");

-- CreateIndex
CREATE INDEX "institution_rankings_ranking_agency_ranking_category_academ_idx" ON "institution_rankings"("ranking_agency", "ranking_category", "academic_year", "rank_position");

-- CreateIndex
CREATE UNIQUE INDEX "institution_rankings_institution_id_ranking_agency_ranking__key" ON "institution_rankings"("institution_id", "ranking_agency", "ranking_category", "academic_year");

-- CreateIndex
CREATE INDEX "programme_offerings_programme_id_academic_session_id_is_act_idx" ON "programme_offerings"("programme_id", "academic_session_id", "is_active");

-- CreateIndex
CREATE INDEX "programme_offerings_institution_id_academic_session_id_idx" ON "programme_offerings"("institution_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "programme_offerings_publication_status_is_active_idx" ON "programme_offerings"("publication_status", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "programme_offerings_institution_id_campus_id_programme_id_a_key" ON "programme_offerings"("institution_id", "campus_id", "programme_id", "academic_session_id", "study_mode_id", "learning_mode_id");

-- CreateIndex
CREATE INDEX "programme_approvals_offering_id_is_active_idx" ON "programme_approvals"("offering_id", "is_active");

-- CreateIndex
CREATE INDEX "programme_approvals_authority_id_idx" ON "programme_approvals"("authority_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_categories_code_key" ON "examination_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "examination_authorities_code_key" ON "examination_authorities"("code");

-- CreateIndex
CREATE INDEX "examination_authorities_scope_state_id_idx" ON "examination_authorities"("scope", "state_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_score_types_code_key" ON "examination_score_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "examination_rank_types_code_key" ON "examination_rank_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "examinations_code_key" ON "examinations"("code");

-- CreateIndex
CREATE UNIQUE INDEX "examinations_slug_key" ON "examinations"("slug");

-- CreateIndex
CREATE INDEX "examinations_category_id_exam_purpose_idx" ON "examinations"("category_id", "exam_purpose");

-- CreateIndex
CREATE INDEX "examinations_scope_level_state_id_idx" ON "examinations"("scope_level", "state_id");

-- CreateIndex
CREATE INDEX "examinations_publication_status_is_active_idx" ON "examinations"("publication_status", "is_active");

-- CreateIndex
CREATE INDEX "examination_sessions_academic_session_id_idx" ON "examination_sessions"("academic_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_sessions_examination_id_academic_session_id_ses_key" ON "examination_sessions"("examination_id", "academic_session_id", "session_code");

-- CreateIndex
CREATE INDEX "examination_schedules_exam_session_id_event_type_idx" ON "examination_schedules"("exam_session_id", "event_type");

-- CreateIndex
CREATE INDEX "examination_eligibilities_examination_id_idx" ON "examination_eligibilities"("examination_id");

-- CreateIndex
CREATE INDEX "examination_patterns_examination_id_idx" ON "examination_patterns"("examination_id");

-- CreateIndex
CREATE INDEX "examination_subjects_subject_id_idx" ON "examination_subjects"("subject_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_subjects_examination_id_subject_id_paper_name_key" ON "examination_subjects"("examination_id", "subject_id", "paper_name");

-- CreateIndex
CREATE INDEX "examination_syllabi_examination_id_academic_session_id_idx" ON "examination_syllabi"("examination_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "examination_applications_exam_session_id_idx" ON "examination_applications"("exam_session_id");

-- CreateIndex
CREATE INDEX "examination_fees_exam_session_id_idx" ON "examination_fees"("exam_session_id");

-- CreateIndex
CREATE INDEX "examination_programme_mappings_programme_id_idx" ON "examination_programme_mappings"("programme_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_programme_mappings_examination_id_programme_id_key" ON "examination_programme_mappings"("examination_id", "programme_id");

-- CreateIndex
CREATE INDEX "examination_institution_mappings_institution_id_academic_se_idx" ON "examination_institution_mappings"("institution_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "examination_institution_mappings_offering_id_idx" ON "examination_institution_mappings"("offering_id");

-- CreateIndex
CREATE UNIQUE INDEX "examination_institution_mappings_examination_id_institution_key" ON "examination_institution_mappings"("examination_id", "institution_id", "offering_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "examination_result_schedules_exam_session_id_idx" ON "examination_result_schedules"("exam_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "admission_authorities_code_key" ON "admission_authorities"("code");

-- CreateIndex
CREATE INDEX "admission_authorities_authority_scope_state_id_idx" ON "admission_authorities"("authority_scope", "state_id");

-- CreateIndex
CREATE UNIQUE INDEX "admission_methods_code_key" ON "admission_methods"("code");

-- CreateIndex
CREATE INDEX "admission_cycles_academic_session_id_state_id_idx" ON "admission_cycles"("academic_session_id", "state_id");

-- CreateIndex
CREATE UNIQUE INDEX "admission_cycles_academic_session_id_authority_id_cycle_cod_key" ON "admission_cycles"("academic_session_id", "authority_id", "cycle_code");

-- CreateIndex
CREATE UNIQUE INDEX "counselling_schemes_admission_cycle_id_scheme_code_key" ON "counselling_schemes"("admission_cycle_id", "scheme_code");

-- CreateIndex
CREATE UNIQUE INDEX "counselling_rounds_counselling_scheme_id_round_number_key" ON "counselling_rounds"("counselling_scheme_id", "round_number");

-- CreateIndex
CREATE UNIQUE INDEX "admission_quotas_code_key" ON "admission_quotas"("code");

-- CreateIndex
CREATE INDEX "admission_quotas_scope_state_id_idx" ON "admission_quotas"("scope", "state_id");

-- CreateIndex
CREATE UNIQUE INDEX "reservation_categories_code_key" ON "reservation_categories"("code");

-- CreateIndex
CREATE INDEX "reservation_categories_state_id_is_central_category_idx" ON "reservation_categories"("state_id", "is_central_category");

-- CreateIndex
CREATE INDEX "eligibility_rules_admission_cycle_id_offering_id_idx" ON "eligibility_rules"("admission_cycle_id", "offering_id");

-- CreateIndex
CREATE INDEX "eligibility_rules_programme_id_idx" ON "eligibility_rules"("programme_id");

-- CreateIndex
CREATE INDEX "domicile_rules_state_id_admission_cycle_id_idx" ON "domicile_rules"("state_id", "admission_cycle_id");

-- CreateIndex
CREATE INDEX "seat_matrices_offering_id_academic_session_id_idx" ON "seat_matrices"("offering_id", "academic_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "seat_matrices_admission_cycle_id_offering_id_academic_sessi_key" ON "seat_matrices"("admission_cycle_id", "offering_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "seat_availabilities_quota_id_reservation_category_id_idx" ON "seat_availabilities"("quota_id", "reservation_category_id");

-- CreateIndex
CREATE UNIQUE INDEX "seat_availabilities_seat_matrix_id_counselling_round_id_quo_key" ON "seat_availabilities"("seat_matrix_id", "counselling_round_id", "quota_id", "reservation_category_id");

-- CreateIndex
CREATE INDEX "historical_cutoffs_offering_id_academic_session_id_quota_id_idx" ON "historical_cutoffs"("offering_id", "academic_session_id", "quota_id", "reservation_category_id");

-- CreateIndex
CREATE INDEX "historical_cutoffs_examination_id_academic_session_id_idx" ON "historical_cutoffs"("examination_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "historical_cutoffs_closing_rank_idx" ON "historical_cutoffs"("closing_rank");

-- CreateIndex
CREATE INDEX "admission_schedules_counselling_round_id_idx" ON "admission_schedules"("counselling_round_id");

-- CreateIndex
CREATE INDEX "admission_document_requirements_admission_cycle_id_offering_idx" ON "admission_document_requirements"("admission_cycle_id", "offering_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_categories_code_key" ON "fee_categories"("code");

-- CreateIndex
CREATE INDEX "fee_structures_offering_id_academic_session_id_idx" ON "fee_structures"("offering_id", "academic_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "fee_structures_offering_id_academic_session_id_quota_id_res_key" ON "fee_structures"("offering_id", "academic_session_id", "quota_id", "reservation_category_id");

-- CreateIndex
CREATE INDEX "fee_components_fee_structure_id_idx" ON "fee_components"("fee_structure_id");

-- CreateIndex
CREATE INDEX "fee_components_fee_category_id_idx" ON "fee_components"("fee_category_id");

-- CreateIndex
CREATE INDEX "hostel_fees_institution_id_academic_session_id_idx" ON "hostel_fees"("institution_id", "academic_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_providers_code_key" ON "scholarship_providers"("code");

-- CreateIndex
CREATE INDEX "scholarship_providers_provider_type_state_id_idx" ON "scholarship_providers"("provider_type", "state_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarships_code_key" ON "scholarships"("code");

-- CreateIndex
CREATE UNIQUE INDEX "scholarships_slug_key" ON "scholarships"("slug");

-- CreateIndex
CREATE INDEX "scholarships_provider_id_is_active_idx" ON "scholarships"("provider_id", "is_active");

-- CreateIndex
CREATE INDEX "scholarships_publication_status_is_active_idx" ON "scholarships"("publication_status", "is_active");

-- CreateIndex
CREATE INDEX "scholarship_eligibilities_scholarship_id_idx" ON "scholarship_eligibilities"("scholarship_id");

-- CreateIndex
CREATE INDEX "scholarship_eligibilities_state_id_education_level_id_idx" ON "scholarship_eligibilities"("state_id", "education_level_id");

-- CreateIndex
CREATE UNIQUE INDEX "scholarship_application_schedules_scholarship_id_academic_s_key" ON "scholarship_application_schedules"("scholarship_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "scholarship_programme_mappings_scholarship_id_programme_id_idx" ON "scholarship_programme_mappings"("scholarship_id", "programme_id");

-- CreateIndex
CREATE INDEX "scholarship_programme_mappings_education_level_id_disciplin_idx" ON "scholarship_programme_mappings"("education_level_id", "discipline_id");

-- CreateIndex
CREATE UNIQUE INDEX "financial_assistance_schemes_code_key" ON "financial_assistance_schemes"("code");

-- CreateIndex
CREATE INDEX "financial_assistance_schemes_institution_id_idx" ON "financial_assistance_schemes"("institution_id");

-- CreateIndex
CREATE INDEX "financial_assistance_schemes_provider_id_idx" ON "financial_assistance_schemes"("provider_id");

-- CreateIndex
CREATE UNIQUE INDEX "career_categories_code_key" ON "career_categories"("code");

-- CreateIndex
CREATE UNIQUE INDEX "career_categories_slug_key" ON "career_categories"("slug");

-- CreateIndex
CREATE INDEX "career_categories_parent_id_idx" ON "career_categories"("parent_id");

-- CreateIndex
CREATE UNIQUE INDEX "career_roles_code_key" ON "career_roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "career_roles_slug_key" ON "career_roles"("slug");

-- CreateIndex
CREATE INDEX "career_roles_category_id_idx" ON "career_roles"("category_id");

-- CreateIndex
CREATE INDEX "career_pathways_career_role_id_idx" ON "career_pathways"("career_role_id");

-- CreateIndex
CREATE INDEX "programme_career_mappings_career_role_id_idx" ON "programme_career_mappings"("career_role_id");

-- CreateIndex
CREATE UNIQUE INDEX "programme_career_mappings_programme_id_career_role_id_key" ON "programme_career_mappings"("programme_id", "career_role_id");

-- CreateIndex
CREATE UNIQUE INDEX "skills_code_key" ON "skills"("code");

-- CreateIndex
CREATE UNIQUE INDEX "skills_slug_key" ON "skills"("slug");

-- CreateIndex
CREATE INDEX "programme_skill_mappings_skill_id_idx" ON "programme_skill_mappings"("skill_id");

-- CreateIndex
CREATE UNIQUE INDEX "programme_skill_mappings_programme_id_skill_id_key" ON "programme_skill_mappings"("programme_id", "skill_id");

-- CreateIndex
CREATE UNIQUE INDEX "professional_certifications_code_key" ON "professional_certifications"("code");

-- CreateIndex
CREATE INDEX "professional_certifications_discipline_id_idx" ON "professional_certifications"("discipline_id");

-- CreateIndex
CREATE INDEX "placement_statistics_institution_id_academic_session_id_idx" ON "placement_statistics"("institution_id", "academic_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "placement_statistics_institution_id_offering_id_academic_se_key" ON "placement_statistics"("institution_id", "offering_id", "academic_session_id");

-- CreateIndex
CREATE INDEX "placement_recruiters_placement_stat_id_idx" ON "placement_recruiters"("placement_stat_id");

-- CreateIndex
CREATE INDEX "internship_opportunities_institution_id_programme_id_idx" ON "internship_opportunities"("institution_id", "programme_id");

-- CreateIndex
CREATE UNIQUE INDEX "data_sources_code_key" ON "data_sources"("code");

-- CreateIndex
CREATE INDEX "data_sources_source_category_jurisdiction_scope_idx" ON "data_sources"("source_category", "jurisdiction_scope");

-- CreateIndex
CREATE INDEX "data_sources_state_id_idx" ON "data_sources"("state_id");

-- CreateIndex
CREATE INDEX "source_datasets_academic_session_id_state_id_idx" ON "source_datasets"("academic_session_id", "state_id");

-- CreateIndex
CREATE UNIQUE INDEX "source_datasets_data_source_id_dataset_code_key" ON "source_datasets"("data_source_id", "dataset_code");

-- CreateIndex
CREATE INDEX "source_record_identifiers_entity_type_entity_id_idx" ON "source_record_identifiers"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "source_record_identifiers_import_batch_id_idx" ON "source_record_identifiers"("import_batch_id");

-- CreateIndex
CREATE UNIQUE INDEX "source_record_identifiers_data_source_id_entity_type_extern_key" ON "source_record_identifiers"("data_source_id", "entity_type", "external_identifier");

-- CreateIndex
CREATE INDEX "data_verifications_entity_type_entity_id_idx" ON "data_verifications"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "data_verifications_verification_status_idx" ON "data_verifications"("verification_status");

-- CreateIndex
CREATE INDEX "data_versions_entity_type_entity_id_idx" ON "data_versions"("entity_type", "entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "data_versions_entity_type_entity_id_version_number_key" ON "data_versions"("entity_type", "entity_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "import_batches_batch_code_key" ON "import_batches"("batch_code");

-- CreateIndex
CREATE INDEX "import_batches_data_source_id_status_idx" ON "import_batches"("data_source_id", "status");

-- CreateIndex
CREATE INDEX "import_batches_created_at_idx" ON "import_batches"("created_at");

-- CreateIndex
CREATE INDEX "import_files_import_batch_id_idx" ON "import_files"("import_batch_id");

-- CreateIndex
CREATE INDEX "import_files_checksum_sha256_idx" ON "import_files"("checksum_sha256");

-- CreateIndex
CREATE INDEX "import_rows_import_batch_id_status_idx" ON "import_rows"("import_batch_id", "status");

-- CreateIndex
CREATE INDEX "import_rows_external_row_key_idx" ON "import_rows"("external_row_key");

-- CreateIndex
CREATE UNIQUE INDEX "import_rows_import_batch_id_row_number_key" ON "import_rows"("import_batch_id", "row_number");

-- CreateIndex
CREATE INDEX "import_errors_import_batch_id_idx" ON "import_errors"("import_batch_id");

-- CreateIndex
CREATE INDEX "import_errors_import_row_id_idx" ON "import_errors"("import_row_id");

-- CreateIndex
CREATE INDEX "data_corrections_entity_type_entity_id_status_idx" ON "data_corrections"("entity_type", "entity_id", "status");

-- AddForeignKey
ALTER TABLE "states_and_uts" ADD CONSTRAINT "states_and_uts_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_districts" ADD CONSTRAINT "sub_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cities" ADD CONSTRAINT "cities_sub_district_id_fkey" FOREIGN KEY ("sub_district_id") REFERENCES "sub_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "towns" ADD CONSTRAINT "towns_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "towns" ADD CONSTRAINT "towns_sub_district_id_fkey" FOREIGN KEY ("sub_district_id") REFERENCES "sub_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "villages" ADD CONSTRAINT "villages_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "villages" ADD CONSTRAINT "villages_sub_district_id_fkey" FOREIGN KEY ("sub_district_id") REFERENCES "sub_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "postal_areas" ADD CONSTRAINT "postal_areas_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "postal_areas" ADD CONSTRAINT "postal_areas_sub_district_id_fkey" FOREIGN KEY ("sub_district_id") REFERENCES "sub_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "postal_areas" ADD CONSTRAINT "postal_areas_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "postal_areas" ADD CONSTRAINT "postal_areas_town_id_fkey" FOREIGN KEY ("town_id") REFERENCES "towns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "postal_areas" ADD CONSTRAINT "postal_areas_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "education_levels" ADD CONSTRAINT "education_levels_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_stream_mappings" ADD CONSTRAINT "discipline_stream_mappings_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discipline_stream_mappings" ADD CONSTRAINT "discipline_stream_mappings_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_disciplines" ADD CONSTRAINT "sub_disciplines_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualifications" ADD CONSTRAINT "qualifications_qualification_category_id_fkey" FOREIGN KEY ("qualification_category_id") REFERENCES "qualification_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualifications" ADD CONSTRAINT "qualifications_degree_type_id_fkey" FOREIGN KEY ("degree_type_id") REFERENCES "degree_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "qualifications" ADD CONSTRAINT "qualifications_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branches" ADD CONSTRAINT "branches_sub_discipline_id_fkey" FOREIGN KEY ("sub_discipline_id") REFERENCES "sub_disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specialisations" ADD CONSTRAINT "specialisations_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "specialisations" ADD CONSTRAINT "specialisations_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subjects" ADD CONSTRAINT "subjects_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_combinations" ADD CONSTRAINT "subject_combinations_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_combinations" ADD CONSTRAINT "subject_combinations_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_combination_items" ADD CONSTRAINT "subject_combination_items_combination_id_fkey" FOREIGN KEY ("combination_id") REFERENCES "subject_combinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subject_combination_items" ADD CONSTRAINT "subject_combination_items_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_qualification_id_fkey" FOREIGN KEY ("qualification_id") REFERENCES "qualifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_sub_discipline_id_fkey" FOREIGN KEY ("sub_discipline_id") REFERENCES "sub_disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_specialisation_id_fkey" FOREIGN KEY ("specialisation_id") REFERENCES "specialisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_default_duration_id_fkey" FOREIGN KEY ("default_duration_id") REFERENCES "programme_durations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_default_study_mode_id_fkey" FOREIGN KEY ("default_study_mode_id") REFERENCES "study_modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_default_learning_mode_id_fkey" FOREIGN KEY ("default_learning_mode_id") REFERENCES "learning_modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programmes" ADD CONSTRAINT "programmes_credit_system_id_fkey" FOREIGN KEY ("credit_system_id") REFERENCES "credit_systems"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_subjects" ADD CONSTRAINT "programme_subjects_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_subjects" ADD CONSTRAINT "programme_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_eligibilities" ADD CONSTRAINT "programme_eligibilities_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_eligibilities" ADD CONSTRAINT "programme_eligibilities_entry_qualification_level_id_fkey" FOREIGN KEY ("entry_qualification_level_id") REFERENCES "entry_qualification_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_eligibilities" ADD CONSTRAINT "programme_eligibilities_required_stream_id_fkey" FOREIGN KEY ("required_stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_eligibilities" ADD CONSTRAINT "programme_eligibilities_required_subject_combination_id_fkey" FOREIGN KEY ("required_subject_combination_id") REFERENCES "subject_combinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "higher_education_pathways" ADD CONSTRAINT "higher_education_pathways_source_education_level_id_fkey" FOREIGN KEY ("source_education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "higher_education_pathways" ADD CONSTRAINT "higher_education_pathways_source_programme_id_fkey" FOREIGN KEY ("source_programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "higher_education_pathways" ADD CONSTRAINT "higher_education_pathways_target_education_level_id_fkey" FOREIGN KEY ("target_education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "higher_education_pathways" ADD CONSTRAINT "higher_education_pathways_target_programme_id_fkey" FOREIGN KEY ("target_programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universities" ADD CONSTRAINT "universities_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universities" ADD CONSTRAINT "universities_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "universities" ADD CONSTRAINT "universities_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_institutions" ADD CONSTRAINT "educational_institutions_institution_type_id_fkey" FOREIGN KEY ("institution_type_id") REFERENCES "institution_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_institutions" ADD CONSTRAINT "educational_institutions_ownership_id_fkey" FOREIGN KEY ("ownership_id") REFERENCES "institution_ownerships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_institutions" ADD CONSTRAINT "educational_institutions_parent_university_id_fkey" FOREIGN KEY ("parent_university_id") REFERENCES "universities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_institutions" ADD CONSTRAINT "educational_institutions_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_institutions" ADD CONSTRAINT "educational_institutions_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "educational_institutions" ADD CONSTRAINT "educational_institutions_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_identifiers" ADD CONSTRAINT "institution_identifiers_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_sub_district_id_fkey" FOREIGN KEY ("sub_district_id") REFERENCES "sub_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_town_id_fkey" FOREIGN KEY ("town_id") REFERENCES "towns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_campuses" ADD CONSTRAINT "institution_campuses_postal_area_id_fkey" FOREIGN KEY ("postal_area_id") REFERENCES "postal_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_departments" ADD CONSTRAINT "institution_departments_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_departments" ADD CONSTRAINT "institution_departments_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_departments" ADD CONSTRAINT "institution_departments_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_sub_district_id_fkey" FOREIGN KEY ("sub_district_id") REFERENCES "sub_districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_town_id_fkey" FOREIGN KEY ("town_id") REFERENCES "towns"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_village_id_fkey" FOREIGN KEY ("village_id") REFERENCES "villages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_addresses" ADD CONSTRAINT "institution_addresses_postal_area_id_fkey" FOREIGN KEY ("postal_area_id") REFERENCES "postal_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_contacts" ADD CONSTRAINT "institution_contacts_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_contacts" ADD CONSTRAINT "institution_contacts_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_websites" ADD CONSTRAINT "institution_websites_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_websites" ADD CONSTRAINT "institution_websites_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_media" ADD CONSTRAINT "institution_media_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_media" ADD CONSTRAINT "institution_media_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_facilities" ADD CONSTRAINT "institution_facilities_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_facilities" ADD CONSTRAINT "institution_facilities_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_affiliations" ADD CONSTRAINT "institution_affiliations_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_affiliations" ADD CONSTRAINT "institution_affiliations_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "education_boards" ADD CONSTRAINT "education_boards_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "education_boards" ADD CONSTRAINT "education_boards_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_board_affiliations" ADD CONSTRAINT "institution_board_affiliations_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_board_affiliations" ADD CONSTRAINT "institution_board_affiliations_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "education_boards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_recognitions" ADD CONSTRAINT "institution_recognitions_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_recognitions" ADD CONSTRAINT "institution_recognitions_authority_id_fkey" FOREIGN KEY ("authority_id") REFERENCES "regulatory_authorities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_approvals" ADD CONSTRAINT "institution_approvals_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_approvals" ADD CONSTRAINT "institution_approvals_authority_id_fkey" FOREIGN KEY ("authority_id") REFERENCES "regulatory_authorities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_approvals" ADD CONSTRAINT "institution_approvals_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_accreditations" ADD CONSTRAINT "institution_accreditations_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "institution_rankings" ADD CONSTRAINT "institution_rankings_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "institution_departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_study_mode_id_fkey" FOREIGN KEY ("study_mode_id") REFERENCES "study_modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_learning_mode_id_fkey" FOREIGN KEY ("learning_mode_id") REFERENCES "learning_modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_duration_id_fkey" FOREIGN KEY ("duration_id") REFERENCES "programme_durations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_offerings" ADD CONSTRAINT "programme_offerings_admission_method_id_fkey" FOREIGN KEY ("admission_method_id") REFERENCES "admission_methods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_approvals" ADD CONSTRAINT "programme_approvals_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_approvals" ADD CONSTRAINT "programme_approvals_authority_id_fkey" FOREIGN KEY ("authority_id") REFERENCES "regulatory_authorities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_approvals" ADD CONSTRAINT "programme_approvals_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_authorities" ADD CONSTRAINT "examination_authorities_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_authorities" ADD CONSTRAINT "examination_authorities_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "examination_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_authority_id_fkey" FOREIGN KEY ("authority_id") REFERENCES "examination_authorities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_score_type_id_fkey" FOREIGN KEY ("score_type_id") REFERENCES "examination_score_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_rank_type_id_fkey" FOREIGN KEY ("rank_type_id") REFERENCES "examination_rank_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examinations" ADD CONSTRAINT "examinations_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_sessions" ADD CONSTRAINT "examination_sessions_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_sessions" ADD CONSTRAINT "examination_sessions_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_schedules" ADD CONSTRAINT "examination_schedules_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "examination_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_eligibilities" ADD CONSTRAINT "examination_eligibilities_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_eligibilities" ADD CONSTRAINT "examination_eligibilities_entry_qualification_level_id_fkey" FOREIGN KEY ("entry_qualification_level_id") REFERENCES "entry_qualification_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_eligibilities" ADD CONSTRAINT "examination_eligibilities_required_stream_id_fkey" FOREIGN KEY ("required_stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_patterns" ADD CONSTRAINT "examination_patterns_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_subjects" ADD CONSTRAINT "examination_subjects_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_subjects" ADD CONSTRAINT "examination_subjects_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_syllabi" ADD CONSTRAINT "examination_syllabi_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_syllabi" ADD CONSTRAINT "examination_syllabi_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_syllabi" ADD CONSTRAINT "examination_syllabi_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_applications" ADD CONSTRAINT "examination_applications_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "examination_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_fees" ADD CONSTRAINT "examination_fees_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "examination_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_fees" ADD CONSTRAINT "examination_fees_reservation_category_id_fkey" FOREIGN KEY ("reservation_category_id") REFERENCES "reservation_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_programme_mappings" ADD CONSTRAINT "examination_programme_mappings_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_programme_mappings" ADD CONSTRAINT "examination_programme_mappings_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_institution_mappings" ADD CONSTRAINT "examination_institution_mappings_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_institution_mappings" ADD CONSTRAINT "examination_institution_mappings_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_institution_mappings" ADD CONSTRAINT "examination_institution_mappings_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_institution_mappings" ADD CONSTRAINT "examination_institution_mappings_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "examination_result_schedules" ADD CONSTRAINT "examination_result_schedules_exam_session_id_fkey" FOREIGN KEY ("exam_session_id") REFERENCES "examination_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_authorities" ADD CONSTRAINT "admission_authorities_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_authorities" ADD CONSTRAINT "admission_authorities_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_cycles" ADD CONSTRAINT "admission_cycles_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_cycles" ADD CONSTRAINT "admission_cycles_authority_id_fkey" FOREIGN KEY ("authority_id") REFERENCES "admission_authorities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_cycles" ADD CONSTRAINT "admission_cycles_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counselling_schemes" ADD CONSTRAINT "counselling_schemes_admission_cycle_id_fkey" FOREIGN KEY ("admission_cycle_id") REFERENCES "admission_cycles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "counselling_rounds" ADD CONSTRAINT "counselling_rounds_counselling_scheme_id_fkey" FOREIGN KEY ("counselling_scheme_id") REFERENCES "counselling_schemes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_quotas" ADD CONSTRAINT "admission_quotas_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservation_categories" ADD CONSTRAINT "reservation_categories_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_admission_cycle_id_fkey" FOREIGN KEY ("admission_cycle_id") REFERENCES "admission_cycles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "eligibility_rules" ADD CONSTRAINT "eligibility_rules_entry_qualification_level_id_fkey" FOREIGN KEY ("entry_qualification_level_id") REFERENCES "entry_qualification_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domicile_rules" ADD CONSTRAINT "domicile_rules_admission_cycle_id_fkey" FOREIGN KEY ("admission_cycle_id") REFERENCES "admission_cycles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domicile_rules" ADD CONSTRAINT "domicile_rules_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "domicile_rules" ADD CONSTRAINT "domicile_rules_quota_id_fkey" FOREIGN KEY ("quota_id") REFERENCES "admission_quotas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_matrices" ADD CONSTRAINT "seat_matrices_admission_cycle_id_fkey" FOREIGN KEY ("admission_cycle_id") REFERENCES "admission_cycles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_matrices" ADD CONSTRAINT "seat_matrices_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_matrices" ADD CONSTRAINT "seat_matrices_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_availabilities" ADD CONSTRAINT "seat_availabilities_seat_matrix_id_fkey" FOREIGN KEY ("seat_matrix_id") REFERENCES "seat_matrices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_availabilities" ADD CONSTRAINT "seat_availabilities_counselling_round_id_fkey" FOREIGN KEY ("counselling_round_id") REFERENCES "counselling_rounds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_availabilities" ADD CONSTRAINT "seat_availabilities_quota_id_fkey" FOREIGN KEY ("quota_id") REFERENCES "admission_quotas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_availabilities" ADD CONSTRAINT "seat_availabilities_reservation_category_id_fkey" FOREIGN KEY ("reservation_category_id") REFERENCES "reservation_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_counselling_round_id_fkey" FOREIGN KEY ("counselling_round_id") REFERENCES "counselling_rounds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_quota_id_fkey" FOREIGN KEY ("quota_id") REFERENCES "admission_quotas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "historical_cutoffs" ADD CONSTRAINT "historical_cutoffs_reservation_category_id_fkey" FOREIGN KEY ("reservation_category_id") REFERENCES "reservation_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_schedules" ADD CONSTRAINT "admission_schedules_counselling_round_id_fkey" FOREIGN KEY ("counselling_round_id") REFERENCES "counselling_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_document_requirements" ADD CONSTRAINT "admission_document_requirements_admission_cycle_id_fkey" FOREIGN KEY ("admission_cycle_id") REFERENCES "admission_cycles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admission_document_requirements" ADD CONSTRAINT "admission_document_requirements_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structures" ADD CONSTRAINT "fee_structures_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structures" ADD CONSTRAINT "fee_structures_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structures" ADD CONSTRAINT "fee_structures_quota_id_fkey" FOREIGN KEY ("quota_id") REFERENCES "admission_quotas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_structures" ADD CONSTRAINT "fee_structures_reservation_category_id_fkey" FOREIGN KEY ("reservation_category_id") REFERENCES "reservation_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_components" ADD CONSTRAINT "fee_components_fee_structure_id_fkey" FOREIGN KEY ("fee_structure_id") REFERENCES "fee_structures"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fee_components" ADD CONSTRAINT "fee_components_fee_category_id_fkey" FOREIGN KEY ("fee_category_id") REFERENCES "fee_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hostel_fees" ADD CONSTRAINT "hostel_fees_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hostel_fees" ADD CONSTRAINT "hostel_fees_campus_id_fkey" FOREIGN KEY ("campus_id") REFERENCES "institution_campuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hostel_fees" ADD CONSTRAINT "hostel_fees_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_providers" ADD CONSTRAINT "scholarship_providers_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_providers" ADD CONSTRAINT "scholarship_providers_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarships" ADD CONSTRAINT "scholarships_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "scholarship_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_eligibilities" ADD CONSTRAINT "scholarship_eligibilities_scholarship_id_fkey" FOREIGN KEY ("scholarship_id") REFERENCES "scholarships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_eligibilities" ADD CONSTRAINT "scholarship_eligibilities_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_eligibilities" ADD CONSTRAINT "scholarship_eligibilities_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_eligibilities" ADD CONSTRAINT "scholarship_eligibilities_reservation_category_id_fkey" FOREIGN KEY ("reservation_category_id") REFERENCES "reservation_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_eligibilities" ADD CONSTRAINT "scholarship_eligibilities_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_application_schedules" ADD CONSTRAINT "scholarship_application_schedules_scholarship_id_fkey" FOREIGN KEY ("scholarship_id") REFERENCES "scholarships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_application_schedules" ADD CONSTRAINT "scholarship_application_schedules_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_programme_mappings" ADD CONSTRAINT "scholarship_programme_mappings_scholarship_id_fkey" FOREIGN KEY ("scholarship_id") REFERENCES "scholarships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_programme_mappings" ADD CONSTRAINT "scholarship_programme_mappings_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_programme_mappings" ADD CONSTRAINT "scholarship_programme_mappings_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_programme_mappings" ADD CONSTRAINT "scholarship_programme_mappings_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_assistance_schemes" ADD CONSTRAINT "financial_assistance_schemes_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_assistance_schemes" ADD CONSTRAINT "financial_assistance_schemes_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "scholarship_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_categories" ADD CONSTRAINT "career_categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "career_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_roles" ADD CONSTRAINT "career_roles_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "career_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_pathways" ADD CONSTRAINT "career_pathways_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_pathways" ADD CONSTRAINT "career_pathways_entry_qualification_level_id_fkey" FOREIGN KEY ("entry_qualification_level_id") REFERENCES "entry_qualification_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_career_mappings" ADD CONSTRAINT "programme_career_mappings_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_career_mappings" ADD CONSTRAINT "programme_career_mappings_career_role_id_fkey" FOREIGN KEY ("career_role_id") REFERENCES "career_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_skill_mappings" ADD CONSTRAINT "programme_skill_mappings_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "programme_skill_mappings" ADD CONSTRAINT "programme_skill_mappings_skill_id_fkey" FOREIGN KEY ("skill_id") REFERENCES "skills"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professional_certifications" ADD CONSTRAINT "professional_certifications_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_statistics" ADD CONSTRAINT "placement_statistics_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_statistics" ADD CONSTRAINT "placement_statistics_offering_id_fkey" FOREIGN KEY ("offering_id") REFERENCES "programme_offerings"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_statistics" ADD CONSTRAINT "placement_statistics_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_recruiters" ADD CONSTRAINT "placement_recruiters_placement_stat_id_fkey" FOREIGN KEY ("placement_stat_id") REFERENCES "placement_statistics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internship_opportunities" ADD CONSTRAINT "internship_opportunities_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "internship_opportunities" ADD CONSTRAINT "internship_opportunities_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_sources" ADD CONSTRAINT "data_sources_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_datasets" ADD CONSTRAINT "source_datasets_institution_type_id_fkey" FOREIGN KEY ("institution_type_id") REFERENCES "institution_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_record_identifiers" ADD CONSTRAINT "source_record_identifiers_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_record_identifiers" ADD CONSTRAINT "source_record_identifiers_dataset_id_fkey" FOREIGN KEY ("dataset_id") REFERENCES "source_datasets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_record_identifiers" ADD CONSTRAINT "source_record_identifiers_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_verifications" ADD CONSTRAINT "data_verifications_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_data_source_id_fkey" FOREIGN KEY ("data_source_id") REFERENCES "data_sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_dataset_id_fkey" FOREIGN KEY ("dataset_id") REFERENCES "source_datasets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_files" ADD CONSTRAINT "import_files_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_rows" ADD CONSTRAINT "import_rows_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_rows" ADD CONSTRAINT "import_rows_import_file_id_fkey" FOREIGN KEY ("import_file_id") REFERENCES "import_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_errors" ADD CONSTRAINT "import_errors_import_batch_id_fkey" FOREIGN KEY ("import_batch_id") REFERENCES "import_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "import_errors" ADD CONSTRAINT "import_errors_import_row_id_fkey" FOREIGN KEY ("import_row_id") REFERENCES "import_rows"("id") ON DELETE CASCADE ON UPDATE CASCADE;
