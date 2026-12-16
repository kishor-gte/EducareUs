# EducareUs — Admin Institution Wizard & Student Data Mapping Audit

**Date:** 2026-12-16
**Scope:** Mapping `/colleges/[slug]` student-facing sections to `/admin/institutions/[id]?mode=wizard` and closing all administrative data-entry gaps.

## 1. Section-by-Section Student-to-Admin Mapping

| Student `/colleges/[slug]` Section | Canonical Prisma Model(s) | Public API Field | Admin Wizard Step | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Overview & Identity** | `EducationalInstitution` | `canonicalName`, `shortName`, `description`, `establishedYear`, `institutionType`, `ownership` | Step 1: Basic Information | Covered |
| **Location & Contact** | `InstitutionAddress`, `InstitutionContact`, `InstitutionWebsite` | `addresses`, `contacts`, `websites`, `state`, `district` | Step 2: Contact & Location | Covered |
| **Courses & Programmes** | `ProgrammeOffering` | `programmeOfferings` | Step 3: Programme Offerings | Covered |
| **University Affiliation** | `InstitutionAffiliation` | `parentUniversity`, `affiliations` | Step 4: University Affiliation | Covered (incl. N/A for INI/Autonomous) |
| **Accreditations & Approvals** | `InstitutionAccreditation`, `InstitutionRecognition`, `InstitutionApproval` | `accreditations`, `recognitions`, `approvals` | Step 5: Recognition & Rankings | Covered |
| **Rankings (NIRF / etc.)** | `InstitutionRanking` | `rankings` | Step 5: Recognition & Rankings | **Added in this audit** |
| **Admissions, Eligibility, Seats & Cutoffs** | `AdmissionCycle`, `EligibilityRule`, `SeatMatrix`, `HistoricalCutoff` | `programmeOfferings[].{eligibilityRules,seatMatrices,historicalCutoffs}` | Step 6: Admissions & Cutoffs | Covered (links to canonical Admissions/Exams) |
| **Fees & Scholarships** | `FeeStructure`, `HostelFee`, `FinancialAssistanceScheme` | `programmeOfferings[].feeStructures`, `hostelFees`, `assistanceSchemes` | Step 7: Fees & Official Sources | Covered |
| **Official Sources** | `InstitutionWebsite` | `websites` | Step 7: Fees & Official Sources | Covered |
| **Campus & Facilities** | `InstitutionFacility` | `facilities` | Step 8: Facilities & Placements | **Added in this audit** |
| **Placements & Career Outcomes** | `PlacementStatistics` | `placementStatistics` | Step 8: Facilities & Placements | **Added in this audit** |
| **FAQs** | Static student fallback | N/A | N/A (no DB model; student page displays verified data notice) | Verified |
| **Review, Verify & Publish** | `EducationalInstitution`, `InstitutionVerificationHistory` | `publicationStatus`, `verificationStatus` | Step 9: Review, Verify & Publish | Covered |

## 2. Modified Files
- `backend/src/modules/admin/dto/admin-institutions.dto.ts`: Added `CreateInstitutionRankingDto`, `CreateInstitutionFacilityDto`, `CreateInstitutionPlacementDto`.
- `backend/src/modules/admin/admin-institutions.service.ts`: Added `addRanking`, `deleteRanking`, `addFacility`, `deleteFacility`, `addPlacement`, `deletePlacement`.
- `backend/src/modules/admin/admin-institutions.controller.ts`: Exposed `POST`/`DELETE` endpoints for `/admin/institutions/:id/{rankings,facilities,placements}`.
- `backend/src/modules/ai/services/institution-intelligence.service.ts`: Included `placementStatistics` in `getInstitutionDetail()`.
- `frontend/src/services/admin.service.ts`: Added client methods for Rankings, Facilities, and Placements.
- `frontend/src/components/admin/institution-wizard.tsx`: Upgraded to 9-step wizard covering Rankings (Step 5), Facilities & Placements (Step 8), and full Review/Publish (Step 9).

## 3. Build & Verification
- **Backend `npm run typecheck` & `npm run build`:** PASS (0 errors).
- **Frontend `npm run typecheck` & `npm run build`:** PASS (0 errors, 72/72 static pages).
