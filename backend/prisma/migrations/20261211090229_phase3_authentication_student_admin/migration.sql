-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED', 'DELETION_PENDING');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('ACTIVE', 'REVOKED', 'EXPIRED', 'COMPROMISED');

-- CreateEnum
CREATE TYPE "TokenStatus" AS ENUM ('ACTIVE', 'ROTATED', 'REVOKED', 'EXPIRED', 'REUSED_COMPROMISED');

-- CreateEnum
CREATE TYPE "SecurityEventSeverity" AS ENUM ('INFO', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "DeletionRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AuditOutcome" AS ENUM ('SUCCESS', 'FAILURE', 'DENIED');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('TERMS_OF_SERVICE', 'PRIVACY_POLICY', 'MARKETING_COMMUNICATION', 'DATA_PROCESSING');

-- CreateEnum
CREATE TYPE "StudentExamQualificationStatus" AS ENUM ('APPEARED', 'QUALIFIED', 'NOT_QUALIFIED', 'RESULT_AWAITED', 'ABSENT');

-- CreateEnum
CREATE TYPE "AcademicRecordStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'DISCONTINUED');

-- CreateEnum
CREATE TYPE "GradingScaleType" AS ENUM ('PERCENTAGE', 'CGPA_10', 'CGPA_4', 'LETTER_GRADE', 'PASS_FAIL');

-- CreateEnum
CREATE TYPE "ProfileCompletionLevel" AS ENUM ('INCOMPLETE', 'BASIC', 'INTERMEDIATE', 'COMPLETE');

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "name" VARCHAR(64) NOT NULL,
    "description" VARCHAR(255),
    "is_system_role" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "code" VARCHAR(96) NOT NULL,
    "name" VARCHAR(128) NOT NULL,
    "module" VARCHAR(64) NOT NULL,
    "description" VARCHAR(255),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "permission_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255),
    "mobile_number" VARCHAR(20),
    "password_hash" VARCHAR(512),
    "role_id" UUID NOT NULL,
    "account_status" "AccountStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "mobile_verified_at" TIMESTAMPTZ(6),
    "email_verified_at" TIMESTAMPTZ(6),
    "last_login_at" TIMESTAMPTZ(6),
    "password_changed_at" TIMESTAMPTZ(6),
    "suspended_at" TIMESTAMPTZ(6),
    "suspension_reason" VARCHAR(512),
    "deactivated_at" TIMESTAMPTZ(6),
    "deletion_requested_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    "mfa_enabled" BOOLEAN NOT NULL DEFAULT false,
    "mfa_enrolled_at" TIMESTAMPTZ(6),
    "mfa_secret_encrypted" VARCHAR(512),
    "mfa_recovery_code_hashes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "full_name" VARCHAR(160) NOT NULL,
    "profile_image_url" VARCHAR(512),
    "profile_image_key" VARCHAR(255),
    "date_of_birth" DATE,
    "gender" VARCHAR(32),
    "preferred_language" VARCHAR(32),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "country_id" UUID,
    "state_id" UUID,
    "district_id" UUID,
    "city_id" UUID,
    "domicile_state_id" UUID,
    "postal_code" VARCHAR(12),
    "current_education_level_id" UUID,
    "highest_qualification_id" UUID,
    "current_stream_id" UUID,
    "completion_status" "ProfileCompletionLevel" NOT NULL DEFAULT 'INCOMPLETE',
    "completion_percentage" INTEGER NOT NULL DEFAULT 0,
    "completed_sections" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pending_sections" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "last_profile_updated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "subDistrictId" UUID,
    "townId" UUID,
    "villageId" UUID,
    "postalAreaId" UUID,

    CONSTRAINT "student_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_profiles" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "display_name" VARCHAR(160) NOT NULL,
    "designation" VARCHAR(128),
    "department" VARCHAR(128),
    "notes" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admin_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_education_histories" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "education_level_id" UUID NOT NULL,
    "entry_qualification_level_id" UUID,
    "institution_id" UUID,
    "custom_institution_name" VARCHAR(255),
    "education_board_id" UUID,
    "custom_board_name" VARCHAR(192),
    "university_id" UUID,
    "custom_university_name" VARCHAR(255),
    "stream_id" UUID,
    "discipline_id" UUID,
    "qualification_id" UUID,
    "programme_id" UUID,
    "branch_id" UUID,
    "specialisation_id" UUID,
    "subject_combination_id" UUID,
    "academic_session_id" UUID,
    "trade_or_course_name" VARCHAR(255),
    "start_year" INTEGER,
    "completion_year" INTEGER,
    "completion_status" "AcademicRecordStatus" NOT NULL DEFAULT 'COMPLETED',
    "grading_scale" "GradingScaleType" NOT NULL DEFAULT 'PERCENTAGE',
    "percentage" DECIMAL(5,2),
    "cgpa" DECIMAL(4,2),
    "grade" VARCHAR(32),
    "is_highest_qualification" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_education_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_education_preferences" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "desired_education_level_id" UUID,
    "min_annual_budget" DECIMAL(14,2),
    "max_annual_budget" DECIMAL(14,2),
    "scholarship_interest" BOOLEAN NOT NULL DEFAULT false,
    "hostel_required" BOOLEAN NOT NULL DEFAULT false,
    "notes" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_education_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_streams" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "stream_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_streams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_disciplines" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "discipline_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_disciplines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_programmes" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "programme_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_programmes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_qualifications" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "qualification_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_qualifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_branches" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_specialisations" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "specialisation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_specialisations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_states" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "state_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_districts" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_cities" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "city_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "subDistrictId" UUID,
    "townId" UUID,
    "villageId" UUID,
    "postalAreaId" UUID,

    CONSTRAINT "student_preferred_cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_institutions" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "institution_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_institutions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_institution_types" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "institution_type_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_institution_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_ownerships" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "ownership_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "districtId" UUID,

    CONSTRAINT "student_preferred_ownerships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_study_modes" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "study_mode_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_study_modes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_preferred_admission_methods" (
    "id" UUID NOT NULL,
    "preference_id" UUID NOT NULL,
    "admission_method_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "student_preferred_admission_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "student_examination_records" (
    "id" UUID NOT NULL,
    "student_profile_id" UUID NOT NULL,
    "examination_id" UUID,
    "custom_examination_name" VARCHAR(192),
    "examination_category_id" UUID,
    "examination_session_id" UUID,
    "academic_session_id" UUID,
    "academic_year" INTEGER,
    "score" DECIMAL(10,4),
    "max_score" DECIMAL(10,4),
    "score_type_id" UUID,
    "percentile" DECIMAL(6,3),
    "rank" INTEGER,
    "rank_type_id" UUID,
    "qualification_status" "StudentExamQualificationStatus" NOT NULL DEFAULT 'APPEARED',
    "attempt_number" INTEGER,
    "exam_date" DATE,
    "verification_status" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "student_examination_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "device_name" VARCHAR(128),
    "user_agent" VARCHAR(512),
    "ip_address_hash" VARCHAR(64),
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "last_activity_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by" UUID,
    "revocation_reason" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_family_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "status" "TokenStatus" NOT NULL DEFAULT 'ACTIVE',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "rotated_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "replaced_by_token_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_verifications" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consumed_at" TIMESTAMPTZ(6),
    "requested_ip_hash" VARCHAR(64),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_attempts" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "identifier_hash" VARCHAR(64) NOT NULL,
    "channel" VARCHAR(48) NOT NULL,
    "is_success" BOOLEAN NOT NULL,
    "failure_reason" VARCHAR(128),
    "ip_address_hash" VARCHAR(64),
    "user_agent" VARCHAR(512),
    "correlation_id" VARCHAR(128),
    "attempted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_security_events" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "event_type" VARCHAR(64) NOT NULL,
    "severity" "SecurityEventSeverity" NOT NULL DEFAULT 'INFO',
    "description" VARCHAR(512) NOT NULL,
    "ip_address_hash" VARCHAR(64),
    "user_agent" VARCHAR(512),
    "correlation_id" VARCHAR(128),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_security_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_preferences" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "email_notifications" BOOLEAN NOT NULL DEFAULT true,
    "sms_notifications" BOOLEAN NOT NULL DEFAULT true,
    "security_alerts" BOOLEAN NOT NULL DEFAULT true,
    "marketing_opt_in" BOOLEAN NOT NULL DEFAULT false,
    "preferred_language" VARCHAR(32) NOT NULL DEFAULT 'en',
    "timezone" VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_policy_versions" (
    "id" UUID NOT NULL,
    "consent_type" "ConsentType" NOT NULL,
    "version" VARCHAR(32) NOT NULL,
    "title" VARCHAR(192) NOT NULL,
    "summary" TEXT NOT NULL,
    "document_url" VARCHAR(512),
    "is_mandatory" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "effective_from" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_policy_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_consents" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "policy_version_id" UUID NOT NULL,
    "is_granted" BOOLEAN NOT NULL,
    "accepted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawn_at" TIMESTAMPTZ(6),
    "ip_address_hash" VARCHAR(64),
    "user_agent" VARCHAR(512),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_consents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_id" UUID,
    "actor_role" VARCHAR(32),
    "action" VARCHAR(96) NOT NULL,
    "target_entity" VARCHAR(96) NOT NULL,
    "target_record_id" VARCHAR(128),
    "outcome" "AuditOutcome" NOT NULL DEFAULT 'SUCCESS',
    "correlation_id" VARCHAR(128),
    "status_before" VARCHAR(64),
    "status_after" VARCHAR(64),
    "metadata" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_deletion_requests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "status" "DeletionRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reason" VARCHAR(512),
    "requested_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "identity_verified_at" TIMESTAMPTZ(6),
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" VARCHAR(512),
    "completed_at" TIMESTAMPTZ(6),
    "retention_until" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "account_deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_code_key" ON "permissions"("code");

-- CreateIndex
CREATE INDEX "permissions_module_idx" ON "permissions"("module");

-- CreateIndex
CREATE INDEX "role_permissions_permission_id_idx" ON "role_permissions"("permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_mobile_number_key" ON "users"("mobile_number");

-- CreateIndex
CREATE INDEX "users_account_status_role_id_idx" ON "users"("account_status", "role_id");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE INDEX "users_mobile_verified_at_idx" ON "users"("mobile_verified_at");

-- CreateIndex
CREATE INDEX "users_email_verified_at_idx" ON "users"("email_verified_at");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_user_id_key" ON "user_profiles"("user_id");

-- CreateIndex
CREATE INDEX "user_profiles_full_name_idx" ON "user_profiles"("full_name");

-- CreateIndex
CREATE UNIQUE INDEX "student_profiles_user_id_key" ON "student_profiles"("user_id");

-- CreateIndex
CREATE INDEX "student_profiles_state_id_district_id_idx" ON "student_profiles"("state_id", "district_id");

-- CreateIndex
CREATE INDEX "student_profiles_current_education_level_id_idx" ON "student_profiles"("current_education_level_id");

-- CreateIndex
CREATE INDEX "student_profiles_completion_status_completion_percentage_idx" ON "student_profiles"("completion_status", "completion_percentage");

-- CreateIndex
CREATE UNIQUE INDEX "admin_profiles_user_id_key" ON "admin_profiles"("user_id");

-- CreateIndex
CREATE INDEX "student_education_histories_student_profile_id_education_le_idx" ON "student_education_histories"("student_profile_id", "education_level_id");

-- CreateIndex
CREATE INDEX "student_education_histories_student_profile_id_is_highest_q_idx" ON "student_education_histories"("student_profile_id", "is_highest_qualification");

-- CreateIndex
CREATE UNIQUE INDEX "student_education_preferences_student_profile_id_key" ON "student_education_preferences"("student_profile_id");

-- CreateIndex
CREATE INDEX "student_preferred_streams_stream_id_idx" ON "student_preferred_streams"("stream_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_streams_preference_id_stream_id_key" ON "student_preferred_streams"("preference_id", "stream_id");

-- CreateIndex
CREATE INDEX "student_preferred_disciplines_discipline_id_idx" ON "student_preferred_disciplines"("discipline_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_disciplines_preference_id_discipline_id_key" ON "student_preferred_disciplines"("preference_id", "discipline_id");

-- CreateIndex
CREATE INDEX "student_preferred_programmes_programme_id_idx" ON "student_preferred_programmes"("programme_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_programmes_preference_id_programme_id_key" ON "student_preferred_programmes"("preference_id", "programme_id");

-- CreateIndex
CREATE INDEX "student_preferred_qualifications_qualification_id_idx" ON "student_preferred_qualifications"("qualification_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_qualifications_preference_id_qualificatio_key" ON "student_preferred_qualifications"("preference_id", "qualification_id");

-- CreateIndex
CREATE INDEX "student_preferred_branches_branch_id_idx" ON "student_preferred_branches"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_branches_preference_id_branch_id_key" ON "student_preferred_branches"("preference_id", "branch_id");

-- CreateIndex
CREATE INDEX "student_preferred_specialisations_specialisation_id_idx" ON "student_preferred_specialisations"("specialisation_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_specialisations_preference_id_specialisat_key" ON "student_preferred_specialisations"("preference_id", "specialisation_id");

-- CreateIndex
CREATE INDEX "student_preferred_states_state_id_idx" ON "student_preferred_states"("state_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_states_preference_id_state_id_key" ON "student_preferred_states"("preference_id", "state_id");

-- CreateIndex
CREATE INDEX "student_preferred_districts_district_id_idx" ON "student_preferred_districts"("district_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_districts_preference_id_district_id_key" ON "student_preferred_districts"("preference_id", "district_id");

-- CreateIndex
CREATE INDEX "student_preferred_cities_city_id_idx" ON "student_preferred_cities"("city_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_cities_preference_id_city_id_key" ON "student_preferred_cities"("preference_id", "city_id");

-- CreateIndex
CREATE INDEX "student_preferred_institutions_institution_id_idx" ON "student_preferred_institutions"("institution_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_institutions_preference_id_institution_id_key" ON "student_preferred_institutions"("preference_id", "institution_id");

-- CreateIndex
CREATE INDEX "student_preferred_institution_types_institution_type_id_idx" ON "student_preferred_institution_types"("institution_type_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_institution_types_preference_id_instituti_key" ON "student_preferred_institution_types"("preference_id", "institution_type_id");

-- CreateIndex
CREATE INDEX "student_preferred_ownerships_ownership_id_idx" ON "student_preferred_ownerships"("ownership_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_ownerships_preference_id_ownership_id_key" ON "student_preferred_ownerships"("preference_id", "ownership_id");

-- CreateIndex
CREATE INDEX "student_preferred_study_modes_study_mode_id_idx" ON "student_preferred_study_modes"("study_mode_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_study_modes_preference_id_study_mode_id_key" ON "student_preferred_study_modes"("preference_id", "study_mode_id");

-- CreateIndex
CREATE INDEX "student_preferred_admission_methods_admission_method_id_idx" ON "student_preferred_admission_methods"("admission_method_id");

-- CreateIndex
CREATE UNIQUE INDEX "student_preferred_admission_methods_preference_id_admission_key" ON "student_preferred_admission_methods"("preference_id", "admission_method_id");

-- CreateIndex
CREATE INDEX "student_examination_records_student_profile_id_academic_yea_idx" ON "student_examination_records"("student_profile_id", "academic_year");

-- CreateIndex
CREATE INDEX "student_examination_records_examination_id_idx" ON "student_examination_records"("examination_id");

-- CreateIndex
CREATE INDEX "student_examination_records_examination_category_id_idx" ON "student_examination_records"("examination_category_id");

-- CreateIndex
CREATE INDEX "user_sessions_user_id_status_idx" ON "user_sessions"("user_id", "status");

-- CreateIndex
CREATE INDEX "user_sessions_expires_at_idx" ON "user_sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_session_id_status_idx" ON "refresh_tokens"("session_id", "status");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_token_family_id_idx" ON "refresh_tokens"("user_id", "token_family_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_expires_at_idx" ON "refresh_tokens"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "email_verifications_token_hash_key" ON "email_verifications"("token_hash");

-- CreateIndex
CREATE INDEX "email_verifications_user_id_expires_at_idx" ON "email_verifications"("user_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_requests_token_hash_key" ON "password_reset_requests"("token_hash");

-- CreateIndex
CREATE INDEX "password_reset_requests_user_id_expires_at_idx" ON "password_reset_requests"("user_id", "expires_at");

-- CreateIndex
CREATE INDEX "login_attempts_user_id_attempted_at_idx" ON "login_attempts"("user_id", "attempted_at");

-- CreateIndex
CREATE INDEX "login_attempts_identifier_hash_attempted_at_idx" ON "login_attempts"("identifier_hash", "attempted_at");

-- CreateIndex
CREATE INDEX "user_security_events_user_id_created_at_idx" ON "user_security_events"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "user_security_events_event_type_severity_idx" ON "user_security_events"("event_type", "severity");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_user_id_key" ON "user_preferences"("user_id");

-- CreateIndex
CREATE INDEX "consent_policy_versions_consent_type_is_active_idx" ON "consent_policy_versions"("consent_type", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "consent_policy_versions_consent_type_version_key" ON "consent_policy_versions"("consent_type", "version");

-- CreateIndex
CREATE INDEX "user_consents_policy_version_id_idx" ON "user_consents"("policy_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_consents_user_id_policy_version_id_key" ON "user_consents"("user_id", "policy_version_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs"("action", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_target_entity_target_record_id_idx" ON "audit_logs"("target_entity", "target_record_id");

-- CreateIndex
CREATE INDEX "account_deletion_requests_user_id_status_idx" ON "account_deletion_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "account_deletion_requests_status_requested_at_idx" ON "account_deletion_requests"("status", "requested_at");

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_domicile_state_id_fkey" FOREIGN KEY ("domicile_state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_current_education_level_id_fkey" FOREIGN KEY ("current_education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_highest_qualification_id_fkey" FOREIGN KEY ("highest_qualification_id") REFERENCES "qualifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_current_stream_id_fkey" FOREIGN KEY ("current_stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_subDistrictId_fkey" FOREIGN KEY ("subDistrictId") REFERENCES "sub_districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_townId_fkey" FOREIGN KEY ("townId") REFERENCES "towns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "villages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_postalAreaId_fkey" FOREIGN KEY ("postalAreaId") REFERENCES "postal_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_profiles" ADD CONSTRAINT "admin_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_education_level_id_fkey" FOREIGN KEY ("education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_entry_qualification_level_id_fkey" FOREIGN KEY ("entry_qualification_level_id") REFERENCES "entry_qualification_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_education_board_id_fkey" FOREIGN KEY ("education_board_id") REFERENCES "education_boards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "universities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_qualification_id_fkey" FOREIGN KEY ("qualification_id") REFERENCES "qualifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_specialisation_id_fkey" FOREIGN KEY ("specialisation_id") REFERENCES "specialisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_subject_combination_id_fkey" FOREIGN KEY ("subject_combination_id") REFERENCES "subject_combinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_histories" ADD CONSTRAINT "student_education_histories_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_preferences" ADD CONSTRAINT "student_education_preferences_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_education_preferences" ADD CONSTRAINT "student_education_preferences_desired_education_level_id_fkey" FOREIGN KEY ("desired_education_level_id") REFERENCES "education_levels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_streams" ADD CONSTRAINT "student_preferred_streams_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_streams" ADD CONSTRAINT "student_preferred_streams_stream_id_fkey" FOREIGN KEY ("stream_id") REFERENCES "streams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_disciplines" ADD CONSTRAINT "student_preferred_disciplines_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_disciplines" ADD CONSTRAINT "student_preferred_disciplines_discipline_id_fkey" FOREIGN KEY ("discipline_id") REFERENCES "disciplines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_programmes" ADD CONSTRAINT "student_preferred_programmes_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_programmes" ADD CONSTRAINT "student_preferred_programmes_programme_id_fkey" FOREIGN KEY ("programme_id") REFERENCES "programmes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_qualifications" ADD CONSTRAINT "student_preferred_qualifications_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_qualifications" ADD CONSTRAINT "student_preferred_qualifications_qualification_id_fkey" FOREIGN KEY ("qualification_id") REFERENCES "qualifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_branches" ADD CONSTRAINT "student_preferred_branches_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_branches" ADD CONSTRAINT "student_preferred_branches_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_specialisations" ADD CONSTRAINT "student_preferred_specialisations_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_specialisations" ADD CONSTRAINT "student_preferred_specialisations_specialisation_id_fkey" FOREIGN KEY ("specialisation_id") REFERENCES "specialisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_states" ADD CONSTRAINT "student_preferred_states_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_states" ADD CONSTRAINT "student_preferred_states_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states_and_uts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_districts" ADD CONSTRAINT "student_preferred_districts_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_districts" ADD CONSTRAINT "student_preferred_districts_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_cities" ADD CONSTRAINT "student_preferred_cities_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_cities" ADD CONSTRAINT "student_preferred_cities_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_cities" ADD CONSTRAINT "student_preferred_cities_subDistrictId_fkey" FOREIGN KEY ("subDistrictId") REFERENCES "sub_districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_cities" ADD CONSTRAINT "student_preferred_cities_townId_fkey" FOREIGN KEY ("townId") REFERENCES "towns"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_cities" ADD CONSTRAINT "student_preferred_cities_villageId_fkey" FOREIGN KEY ("villageId") REFERENCES "villages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_cities" ADD CONSTRAINT "student_preferred_cities_postalAreaId_fkey" FOREIGN KEY ("postalAreaId") REFERENCES "postal_areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_institutions" ADD CONSTRAINT "student_preferred_institutions_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_institutions" ADD CONSTRAINT "student_preferred_institutions_institution_id_fkey" FOREIGN KEY ("institution_id") REFERENCES "educational_institutions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_institution_types" ADD CONSTRAINT "student_preferred_institution_types_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_institution_types" ADD CONSTRAINT "student_preferred_institution_types_institution_type_id_fkey" FOREIGN KEY ("institution_type_id") REFERENCES "institution_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_ownerships" ADD CONSTRAINT "student_preferred_ownerships_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_ownerships" ADD CONSTRAINT "student_preferred_ownerships_ownership_id_fkey" FOREIGN KEY ("ownership_id") REFERENCES "institution_ownerships"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_ownerships" ADD CONSTRAINT "student_preferred_ownerships_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_study_modes" ADD CONSTRAINT "student_preferred_study_modes_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_study_modes" ADD CONSTRAINT "student_preferred_study_modes_study_mode_id_fkey" FOREIGN KEY ("study_mode_id") REFERENCES "study_modes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_admission_methods" ADD CONSTRAINT "student_preferred_admission_methods_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "student_education_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_preferred_admission_methods" ADD CONSTRAINT "student_preferred_admission_methods_admission_method_id_fkey" FOREIGN KEY ("admission_method_id") REFERENCES "admission_methods"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_student_profile_id_fkey" FOREIGN KEY ("student_profile_id") REFERENCES "student_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_examination_id_fkey" FOREIGN KEY ("examination_id") REFERENCES "examinations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_examination_category_id_fkey" FOREIGN KEY ("examination_category_id") REFERENCES "examination_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_examination_session_id_fkey" FOREIGN KEY ("examination_session_id") REFERENCES "examination_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_academic_session_id_fkey" FOREIGN KEY ("academic_session_id") REFERENCES "academic_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_score_type_id_fkey" FOREIGN KEY ("score_type_id") REFERENCES "examination_score_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_examination_records" ADD CONSTRAINT "student_examination_records_rank_type_id_fkey" FOREIGN KEY ("rank_type_id") REFERENCES "examination_rank_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "user_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_verifications" ADD CONSTRAINT "email_verifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_requests" ADD CONSTRAINT "password_reset_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "login_attempts" ADD CONSTRAINT "login_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_security_events" ADD CONSTRAINT "user_security_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_consents" ADD CONSTRAINT "user_consents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_consents" ADD CONSTRAINT "user_consents_policy_version_id_fkey" FOREIGN KEY ("policy_version_id") REFERENCES "consent_policy_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_deletion_requests" ADD CONSTRAINT "account_deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
