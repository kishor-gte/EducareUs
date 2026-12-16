-- DropForeignKey
ALTER TABLE "financial_assistance_schemes" DROP CONSTRAINT IF EXISTS "financial_assistance_schemes_provider_id_fkey";

-- DropIndex
DROP INDEX IF EXISTS "financial_assistance_schemes_provider_id_idx";

-- AlterTable
ALTER TABLE "financial_assistance_schemes" DROP COLUMN IF EXISTS "provider_id";

-- AlterTable
ALTER TABLE "student_education_preferences" DROP COLUMN IF EXISTS "scholarship_interest";

-- DropTable
DROP TABLE IF EXISTS "scholarship_programme_mappings";

-- DropTable
DROP TABLE IF EXISTS "scholarship_application_schedules";

-- DropTable
DROP TABLE IF EXISTS "scholarship_eligibilities";

-- DropTable
DROP TABLE IF EXISTS "scholarships";

-- DropTable
DROP TABLE IF EXISTS "scholarship_providers";
