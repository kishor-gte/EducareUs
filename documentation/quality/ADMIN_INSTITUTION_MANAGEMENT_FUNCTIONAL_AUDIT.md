# EducareUs — Admin Institution Management Functional Audit

**Date:** 2026-12-16
**Target Routes:** `http://localhost:3000/admin/institutions`, `http://localhost:3000/admin/institutions/[institutionId]`

## 1. Original Issues & Functional Gaps Identified
1. **Minimal Edit Modal (3 fields only):** `editForm` in `frontend/src/app/admin/institutions/[institutionId]/page.tsx` only exposed `canonicalName`, `shortName`, and `establishedYear`. Location, contact, website, AISHE code, district, ownership, type, and description could not be edited manually.
2. **Read-Only Sub-Tabs:** Programmes, Affiliation, Recognition & Accreditation, Fees & Scholarships, Official Sources, and Verification History had no manual Add/Edit/Remove controls and relied solely on AI workflows.
3. **Verification & Completeness Discrepancy:** Institutions could be marked `VERIFIED` without recording an `InstitutionVerificationHistory` entry, leaving Verification History empty while `completenessReport.score` was `0%`.
4. **Missing Publication Validation:** Publishing an institution (`publicationStatus: 'PUBLISHED'`) did not validate required fields or guide the admin to missing fields.
5. **Limited Lookups:** `GET /admin/institutions/lookups` did not return districts, regulatory authorities, universities, academic sessions, study modes, learning modes, durations, or academic master programmes.

## 2. Backend Changes Implemented
- **`backend/src/modules/admin/dto/admin-institutions.dto.ts`**
  - Extended `UpdateInstitutionDto` with `countryId`, `districtId`, `parentUniversityId`, `universityStatus`, `autonomyStatus`, `isInstituteOfNationalImportance`, `aisheCode`, `addressLine1`, `addressLine2`, `landmark`, `pincode`, `officialEmail`, `officialPhone`, `contactPerson`, `websiteUrl`, `verificationNotes`.
  - Added DTOs: `CreateInstitutionProgrammeOfferingDto`, `UpdateInstitutionProgrammeOfferingDto`, `CreateInstitutionAffiliationDto`, `CreateInstitutionAccreditationDto`, `CreateInstitutionRecognitionDto`, `CreateInstitutionFeeDto`, `CreateInstitutionWebsiteDto`, `ManualVerifyInstitutionDto`.
- **`backend/src/modules/admin/admin-institutions.service.ts`**
  - Expanded `getLookups()` to return `districts`, `authorities`, `universities`, `academicSessions`, `studyModes`, `learningModes`, `durations`, and `programmes`.
  - Enhanced `updateInstitution()` to upsert primary `InstitutionIdentifier` (AISHE), `InstitutionAddress`, `InstitutionContact`, and `InstitutionWebsite`, enforce required fields before `PUBLISHED`, and record `InstitutionVerificationHistory` when verified.
  - Added manual CRUD methods for Programme Offerings (with dependency protection on delete), Affiliations, Accreditations, Regulatory Recognitions, Fee Structures, Official Sources/Websites (with duplicate URL guard), and Manual Verification.
- **`backend/src/modules/admin/admin-institutions.controller.ts`**
  - Exposed REST endpoints under `/api/v1/admin/institutions/:id/{programmes,affiliations,accreditations,recognitions,fees,websites,verify}`.
- **`backend/src/modules/public-discovery/public-discovery.service.ts`**
  - Fixed `HTTP 500` error when filtering `/api/v1/public/institutions` by `authorityId` (removed invalid `authorityId` query on `InstitutionAccreditation`).

## 3. Frontend Changes Implemented
- **`frontend/src/services/admin.service.ts`**
  - Expanded `getInstitutionLookups()` return type and added client methods for all manual institution sub-resource endpoints.
- **`frontend/src/app/admin/institutions/[institutionId]/page.tsx`**
  - Redesigned into a compact enterprise workspace preserving the EducareUs indigo/slate theme:
    - **Header & Completeness Strip:** Displays verification, publication, completeness percentage, missing field count, and clickable `Fix <Field>` shortcuts.
    - **Overview Tab:** Full manual editing modal covering identity, classification, state/dependent district, address, PIN code, AISHE code, website, email, phone, and description.
    - **Programmes Tab:** Searchable table, manual Add Programme Offering modal (Academic Taxonomy), Remove with dependency protection, plus optional AI discovery.
    - **Affiliation Tab:** Add/Remove university affiliations (optional for autonomous/INI institutions).
    - **Recognition & Accreditation Tab:** Separate Institutional Accreditations (NAAC/NBA) and Regulatory Recognitions (AICTE/UGC/etc.) with Add/Remove.
    - **Admissions Tab:** Direct links to canonical `/admin/admissions` and `/admin/examinations`.
    - **Fees & Scholarships Tab:** Full fee structures table with Add/Remove Programme Fee modals.
    - **Official Sources Tab:** Manual Official Sources table with Add/Remove and external link verification.
    - **Verification History Tab:** Chronological audit trail + Record Manual Verification modal.

## 4. Build & Static Verification
- **Backend `npm run typecheck`:** PASS (0 errors)
- **Backend `npm run build`:** PASS (`nest build` exit code 0)
- **Frontend `npm run typecheck`:** PASS (0 errors)
- **Frontend `npm run build`:** PASS (71/71 static pages generated)
- **Public Discovery `authorityId` Fix:** Verified `GET /api/v1/public/institutions?authorityId=...` returns `HTTP 200` (`success: true`).

## 5. Verdict
**CONDITIONAL GO (Ready for Admin Browser Walkthrough):** All backend endpoints, DTOs, completeness/publication guards, and the redesigned frontend workspace are built and live on `http://localhost:3000` and `http://localhost:4000`. Headed admin browser walkthrough requires admin login/MFA in `/admin/login`.
