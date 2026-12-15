# Phase 2: Academic Taxonomy & Programmes — Functional Test Report

**Date:** 2026-12-15  
**Environment:** Local (`http://localhost:3000` + `http://localhost:4000/api/v1`)  
**Standard:** `documentation/quality/FEATURE_COMPLETION_STANDARD.md`

## 1. Functional Test Matrix

| Test ID | Page | Control | Test Input | Expected Result | Actual Result | Evidence Path | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| P2-01 | `/courses` | Initial Listing | Load `/courses` | Active programmes listed; draft excluded | 3 active programmes shown; `QA Draft Programme` excluded | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-02 | `/courses` | Search Input | `"Data Science"` | Only `QA M.Sc Data Science` shown | `Showing 1 active programme` (`QA M.Sc Data Science`) | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-03 | `/courses` | Education Level Filter | `"Undergraduate (UG)"` | Only UG programmes shown; M.Sc excluded | `QA B.Tech Computer Science` shown; M.Sc excluded | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-04 | `/courses` | Academic Stream Filter | `"Science & Research"` | Only Science programmes shown | `QA M.Sc Data Science` shown; B.Tech excluded | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-05 | `/courses` | Study Mode Filter | `"Full-Time"` | Only programmes with Full-Time offering shown | `QA B.Tech Computer Science` shown | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-06 | `/courses` | Study Mode Filter (Empty) | `"Evening"` | 0 results + empty state | `Showing 0 active programmes` | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-07 | `/courses` | Clear All Filters | Click `Clear all filters` | URL resets to `/courses`; all 3 active shown | URL reset to `/courses`; 3 active shown | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-08 | `/courses` | URL Persistence | Reload `/courses?educationLevelId=...` | Filter chip & filtered results persist | Chip & `QA B.Tech Computer Science` persisted | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-09 | `/courses` | Mobile Filter Drawer | `390x844` -> `Filters` | Drawer opens, filters & reset work, 0 overflow | Drawer opened; `bodyWidth: 375`, 0 overflow | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-10 | `/courses/qa-btech-cse` | Offering Institutions | Open `QA B.Tech Computer Science` | `IIT Madras` listed under `Colleges Offering This Programme (1)` | `Indian Institute of Technology Madras` (`Tamil Nadu · Full-Time`) | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-11 | `/courses/qa-btech-cse` -> `/colleges/[slug]` | Bidirectional Link | Click `View Institution` | Navigates to IIT Madras; `QA B.Tech Computer Science` listed | Navigated to `/colleges/indian-institute-of-technology-madras-mxmxpqoz`; `QA B.Tech Computer Science` shown | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-12 | `/courses/qa-draft-prog` | Draft Protection | Direct URL to inactive programme | API returns `404`; UI shows unavailable state | `GET /api/v1/public/programmes/qa-draft-prog` -> `404 Not Found` | `browser_evidence/b37fcf0b-...` | **PASS** |
| P2-13 | `/courses` | Qualification Filter | `"bindass"` | URL updates; chip shown; 3 matching programmes | URL updated; `Qualification: bindass` chip; 3 programmes; chip removal reset | `browser_evidence/ac6d1f98-...` | **PASS** |
| P2-14 | `/courses` | Combined Filters | `UG` + `Full-Time` | Only `QA B.Tech Computer Science` shown | 2 chips (`Level` + `Mode`); `Showing 1 active programme` (`QA B.Tech Computer Science`) | `browser_evidence/ac6d1f98-...` | **PASS** |
| P2-15 | `/courses` | Incompatible Filters | `UG` + `Science & Research` | 0 results + empty state; Clear resets | `Showing 0 active programmes`; `Clear all filters` restored 3 | `browser_evidence/ac6d1f98-...` | **PASS** |
| P2-16 | `/admin/academics` | Programmes Search | `"B.Tech"` | Table filters from 4 rows to 1 row | Filtered to `QA B.Tech Computer Science`; clearing restored 4 rows | `browser_evidence/ac6d1f98-...` | **PASS** |
| P2-17 | `/admin/academics` | Add Programme Modal | Open modal & fill required fields | `Create` button enables when valid; `Cancel` closes | `Create` button enabled on valid input; `Cancel` closed cleanly | `browser_evidence/ac6d1f98-...` | **PASS** |
| P2-18 | `/admin/academics` -> `/courses` | Add Programme Create & Persistence | `QA-UI-PROG` / `QA UI Created Programme` | `POST 201`; persists after refresh; appears on `/courses` | `POST 201 Created`; persisted after refresh; appeared on `/courses` | `browser_evidence/ee202760-...` | **PASS** |
| P2-19 | `/courses` | Discipline Filter | `"QA Computer Science"` | Dropdown renders; URL `?disciplineId=...`; chip & reset work | Dropdown rendered; URL updated; chip added & removed cleanly | `browser_evidence/e54c75c5-...` | **PASS** |

## 2. Reconciled Totals
- **Total Identified:** 19
- **Total Executed:** 19
- **Passed:** 19
- **Failed:** 0
- **Blocked:** 0
- **Not Tested:** 0
- **Not Applicable:** 0
- **Execution Coverage:** 100% (19/19)
- **Executed Pass Rate:** 100% (19/19)

## 3. Automated Regression & Build Summary
- **Backend Unit Tests (`npm test`):** 19 suites passed, **72 tests passed**
- **Backend E2E Tests (`npm run test:e2e`):** 4 suites passed, **27 tests passed**
- **Backend ESLint (`npm run lint`):** 0 errors, 0 warnings
- **Frontend ESLint (`npm run lint`):** 0 errors, 1 warning
- **Backend & Frontend Production Builds (`npm run build`):** Passed (0 errors)
