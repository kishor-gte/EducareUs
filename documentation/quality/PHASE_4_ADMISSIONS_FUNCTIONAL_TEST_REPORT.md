# Phase 4: Admissions, Fees, Seats & Cutoff Intelligence — Functional Test Report

**Date:** 2026-12-15  
**Environment:** Local (`http://localhost:3000` + `http://localhost:4000/api/v1`)  
**Standard:** `documentation/quality/FEATURE_COMPLETION_STANDARD.md`

## 1. Functional Test Matrix

| Test ID | Module | Route | Control | Test Input | Expected Result | Actual Result | Browser Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| P4-01 | Public Admissions | `/admissions` | Initial Listing | Load `/admissions` | `QA JoSAA Counselling 2026` shown with 1 round & IIT Madras (120 seats) | Rendered `QA JoSAA Counselling 2026`, `1 counselling round configured`, `120 seats` | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-02 | Public Admissions | `/admissions` | Search Input | `"JoSAA"` & `"NONEXISTENT_XYZ"` | `"JoSAA"` matches 1; nonexistent matches 0; Clear restores 1 | `Showing 1` then `Showing 0`; `Clear all filters` restored 1 | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-03 | Public Admissions | `/admissions` | Authority, Session, State Filters | `QA-JoSAA`, `2024–25`, `Tamil Nadu` | Each filters to 1 matching cycle | Exact 1 matching cycle observed for each filter | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-04 | Public Admissions | `/admissions` | Mobile Drawer (`390x844`) | Open `Filters` | Drawer opens with 0 horizontal overflow | Drawer opened; `width=375px` within `390px` | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-05 | Cutoffs Explorer | `/cutoffs` | Trend Card & Table | Load `/cutoffs` | Trend card (`Best: 450, Median: 450, Max: 450`) + table row (`100`–`450`) + disclaimer | Exact trend metrics, row values, and disclaimer rendered | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-06 | Cutoffs Explorer | `/cutoffs` | Search & Quota/Category Filters | `"Madras"`, `AIQ`, `General` | Each filters to 1 matching cutoff record | Exact 1 matching record observed for each filter | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-07 | Cutoffs Explorer | `/cutoffs` | Metric Type Filter & Clear | `ALL_INDIA_RANK` vs `SCORE` | `ALL_INDIA_RANK` -> 1; `SCORE` -> 0; Clear restores 1 | `ALL_INDIA_RANK` -> 1; `SCORE` -> 0; Clear restored 1 | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-08 | Cutoffs Explorer | `/cutoffs` | Mobile (`390x844`) | Load `/cutoffs` on mobile | 0 page-level horizontal overflow | `width=375px` within `390px`; table scrolls internally | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-09 | College Integration | `/colleges/indian-institute-of-technology-madras-mxmxpqoz` | Fees, Eligibility, Cutoffs, Seats | Load IIT Madras details | Fees `₹2,00,000`/`₹8,00,000`, Eligibility `75%`, Cutoffs `100`/`450`, Seats `120` | All 4 sections displayed exact QA DB records | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-10 | Admin Admissions | `/admin/admissions` | All 4 Admin Tabs | `Cutoffs`, `Seat Matrices`, `Cycles`, `Authorities` | All 4 tabs load with HTTP 200 and display QA records | All 4 tabs loaded with HTTP 200 and displayed exact QA records | `browser_evidence/650e7f7c-...` | **PASS** |
| P4-11 | Admin Fee Structures | `/admin/admissions` | Edit & Create Fee Structure | Edit `₹2,00,000`/`₹8,00,000` -> `₹2,25,000`/`₹9,00,000`; Create `₹2,10,000`/`₹8,40,000` (2025–26) | `PATCH 200` & `POST 201`; values persist after browser reload | Updated (`PATCH 200`) & created (`POST 201`); persisted after page reload | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-12 | Admin Seat Matrices | `/admin/admissions` | Edit Intake & Create Modal Validation | Update `120` -> `150` seats; test empty/partial modal Save disabled | `PATCH 200`; `150` persists after reload; `Save` disabled until required fields filled | `PATCH 200`; `150` persisted after reload; `Save` disabled/enabled correctly | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-13 | Admin Cutoffs | `/admin/admissions` | Edit Closing Rank & Multi-Session Create | Update `450` -> `500`; create `120–600` (2025–26) & `150–700` (2024–25) | `PATCH 200` & `POST 201`; all 3 cutoffs persist after reload | Updated to `500` & created `600`, `700`; all 3 persisted after reload | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-14 | Admin Cycles & Authorities | `/admin/admissions` | Deactivate / Activate & Modal Validation | Toggle Deactivate -> Activate on `QA-JOSAA-2026` & `QA-JOSAA`; check Add Authority validation | `DELETE 204` (`INACTIVE`) -> `Activate` (`200`); `Save` disabled when empty | Toggled cleanly and restored active state (`QA JoSAA Counselling 2026` visible on `/admissions`) | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-15 | College Integration | `/colleges/indian-institute-of-technology-madras-mxmxpqoz` | Admin-to-Public Synchronisation | Reload IIT Madras details page after admin edits | Shows `₹2,25,000`/`₹9,00,000`, `150` seats, closing ranks `500`/`600`/`700`; hides `120`/`450` | Rendered `₹2,25,000`/`₹9,00,000`, `150` seats, and `500`/`600`/`700` with obsolete values removed | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-16 | Cutoffs Explorer | `/cutoffs` | Multi-Record Comparable Trends | Load `/cutoffs` with 3 records (`500`, `600`, `700`) | Comparable Trend Summary Card aggregates per session/metric without collapsing distinct years | `2024–25`: `Best: 500 • Median: 700 • Max: 700` (2 records); `2025–26`: `600` (1 record) | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-17 | Cutoffs Explorer | `/cutoffs` | Institution, Programme & Session Filters | Select IIT Madras, `QA B.Tech CSE`, `2025–26` | URL params (`institutionId`, `programmeId`, `academicSessionId`), chips, and filtered rows update | Chips & URL synced; session filter narrowed to `120–600` (1 record) & reset restored 3 | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-18 | Cutoffs Explorer | `/cutoffs` | Sorting & Mobile Layout (`390x844`) | Switch `rank_asc` -> `rank_desc`; Clear All; check mobile width | Order reverses `700, 600, 500`; `Clear All` restores 3; 0 page overflow | Reversed to `700, 600, 500`; `Clear All` restored; mobile container width `375px` (`<= 390px`) | `browser_evidence/028fbbbf-...` | **PASS** |
| P4-19 | Student Dashboard | `/login` -> `/student/dashboard` | Quick Explore Cards & Navigation | Sign in as QA student (`STUDENT`) & inspect discovery cards | All 6 cards render including `Explore Admissions` (`1`) & `Historical Cutoffs` (`3`) | `POST /auth/student/login` `200`; all 6 cards rendered with counts `1` & `3` and navigated to `/admissions` & `/cutoffs` | `browser_evidence/028fbbbf-.../final_step_76.png` | **PASS** |
| P4-20 | QA Cleanup | `seed-phase4-qa.ts --cleanup` | Post-Test Isolation | Run `--cleanup` & query `/public/cutoffs`, `/public/admissions` | Zero QA cutoffs or cycles remain publicly | `Cutoffs remaining: 0, Admissions remaining: 0` | CLI / API check | **PASS** |

## 2. Reconciled Totals
- **Total Identified:** 20
- **Total Executed:** 20
- **Passed:** 20
- **Failed:** 0
- **Blocked:** 0
- **Not Tested:** 0
- **Execution Coverage:** 100% (20/20)
- **Executed Pass Rate:** 100% (20/20)

## 3. Automated Regression & Build Summary
- **Backend Unit Tests (`npm test`):** 20 suites passed, **81 tests passed**
- **Backend E2E Tests (`npm run test:e2e`):** 4 suites passed, **27 tests passed**
- **Backend ESLint (`npm run lint`):** 0 errors, 0 warnings
- **Frontend ESLint (`npm run lint`):** 0 errors, 1 pre-existing warning (`src/app/(auth)/register/page.tsx:91`)
- **Backend & Frontend Production Builds (`npm run build`):** Passed (0 errors; 64 frontend routes)
