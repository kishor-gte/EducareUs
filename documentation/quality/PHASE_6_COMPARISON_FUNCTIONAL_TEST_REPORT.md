# Phase 6: College, University & Programme Comparison Intelligence — Functional Test Report

**Date:** 2026-12-15
**Environment:** Local Compiled Production Runtime — Frontend `next start` (`http://localhost:3000`) + Backend `node dist/main` (`http://localhost:4000/api/v1`)
**Database:** PostgreSQL `educareus_dev` (browser flows) / `educareus_test` (backend E2E suites)
**Browser:** Headed Google Chrome (`--headed`, system Chrome `C:\Program Files\Google\Chrome\Application\chrome.exe`)
**Standard:** `documentation/quality/FEATURE_COMPLETION_STANDARD.md`
**Spec:** `frontend/tests/e2e/phase6-comparison.spec.ts`

> Verification was performed against the **production build** (`next build` output served by `next start`) with the compiled backend (`node dist/main`). No authentication, rate-limiting, refresh-token rotation, or security control was disabled, weakened, or bypassed at any point.

---

## 1. Scope & Controls Inventory (Phase 6)

| Area | Controls verified |
| :--- | :--- |
| Directory entry | "Add … to comparison" toggles on `/colleges`, `/universities`, `/courses` |
| Comparison tray | Visibility, mode label + counter (`n/4`), `Compare Now (n)` link, per-entity remove, `Clear All` |
| Comparison workspace | Side-by-side matrix table, column headers, dynamic "Add …" selector modal, duplicate prevention, max-4 enforcement, `Show Differences Only` |
| Mode safety | Mixed entity-type prevention (`Keep Current` / `Switch Mode`) |
| Modes | `INSTITUTION`, `UNIVERSITY`, `PROGRAMME`, `PROGRAMME_OFFERING` |
| Context filters | Academic Session, Fee Period, `Reset Context` |
| Authentication | Guest → sign-in → resume comparison, save dialog, `Save Set` |
| Saved comparisons | Save, reopen, rename, delete, persist across reload, student A/B isolation |
| Publication safety | Draft (unpublished) entity excluded from selector and from crafted public compare URLs |
| Responsive | 7 viewports (`1920×1080` → `360×800`) with zero page-level horizontal overflow |

---

## 2. Functional Test Matrix

| Test ID | Route | Control | Action | Expected Result | Actual Result | API/DB Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| P6-01 | `/colleges` | Add-to-comparison toggle | Search `QA Phase 6`; click `Add QAP6 Alpha Inst to comparison` and `… Beta …` | Both added; tray appears | Tray visible, label `Colleges & Institutions (2/4)` | `GET /public/institutions?search=… -> 200` | **PASS** |
| P6-02 | `/compare` | `Compare Now` link + matrix | Click `Compare Now (2)` | Navigate to `/compare?mode=INSTITUTION&ids=…`; matrix renders both entities | Heading `Side-by-Side Comparison Workspace`; table shows `QAP6 Alpha Inst` & `QAP6 Beta Inst`; header `Comparison Parameter` | `GET /comparison?... -> 200` | **PASS** |
| P6-03 | `/compare` | Selector modal (open + search) | Click `Add Colleges…`; search `QAP6 Alpha Inst` | Modal opens; result row shows `Selected` disabled | `Selected` button visible and `disabled` | Client-side; no error | **PASS** |
| P6-04 | `/compare` | Add 3rd entity | Search `QAP6 Gamma Inst`; click `Add` | Gamma appended to matrix | `QAP6 Gamma Inst` visible in table | `GET /comparison (3 ids) -> 200` | **PASS** |
| P6-05 | `/compare` | Add 4th entity | Search `QAP6 Delta Inst`; click `Add` | Delta appended (4/4) | `QAP6 Delta Inst` visible in table | `GET /comparison (4 ids) -> 200` | **PASS** |
| P6-06 | `/compare` | Maximum enforcement (max 4) | Inspect selector after 4 entities | `Add …` slot removed at 4/4 | `Add Colleges` button count = `0` | Enforced client-side + API cap | **PASS** |
| P6-07 | `/compare` | `Show Differences Only` toggle | Toggle on then off | `aria-pressed` toggles; rows with identical values hidden | `aria-pressed=true` → row count ≤ full; toggled back to `false` | Client-side | **PASS** |
| P6-08 | `/compare` | Remove one entity | Click `Remove QAP6 Delta Inst` | Delta removed; `Add …` slot returns | Slot re-appeared (3/4) | Client-side selection state | **PASS** |
| P6-09 | `/compare` | `Clear All` | Click `Clear All` | Selection emptied; empty state shown | Heading `Start a Colleges & Institutions Comparison` visible | localStorage cleared | **PASS** |
| P6-10 | `/colleges` → `/universities` | Mixed-mode prevention | Add Institution, then add University | Conflict alert; no silent cross-type merge | Alert `Cannot mix Universities with Colleges & Institutions` | Client-side guard | **PASS** |
| P6-11 | tray | `Keep Current` | Click `Keep Current` | Keeps Institution selection | Tray label remains `Colleges & Institutions (1/4)` | Client-side | **PASS** |
| P6-12 | tray | `Switch Mode` | Re-trigger conflict; click `Switch Mode` | Replaces selection with Universities | Tray label `Universities (1/4)` | Client-side | **PASS** |
| P6-13 | `/compare` → `/login` → `/compare` | Guest → sign-in to save | Click `Sign in to Save` as guest; log in as Student A | Redirect to `/login?redirect=…`; return to `/compare`; save dialog opens | Returned to `/compare?mode=INSTITUTION`; dialog `Save This Colleges & Institutions Comparison` visible | `POST /auth/student/login -> 200/201`; `POST /auth/refresh -> 200` | **PASS** |
| P6-14 | `/compare` | `Save Set` | Enter name `QA Guest Converted Set`; click `Save Set` | Persists; appears in `My Saved Comparisons (1)` | Set listed and visible | `POST /students/me/comparisons -> 201` | **PASS** |
| P6-15 | `/compare` | `Save Comparison` (student) | Log in Student A; compare two universities; `Save Comparison` → `QA University Set A` | Persists to saved list | `QA University Set A` visible | `POST /students/me/comparisons -> 201` | **PASS** |
| P6-16 | `/compare` | Rename saved set | Click `Rename QA University Set A`; enter new name; submit | Name updated | `QA University Set A Renamed` visible | `PATCH /students/me/comparisons/:id -> 200` | **PASS** |
| P6-17 | `/compare` | Persist across reload | Reload page | Saved set survives reload | `QA University Set A Renamed` still listed | DB-backed (`GET … -> 200`) | **PASS** |
| P6-18 | `/compare` | Open saved set | Click `Open` | Matrix restored from saved ids | Table shows `QAP6 Alpha U` | `GET /comparison?... -> 200` | **PASS** |
| P6-19 | `/compare` | Student isolation (B) | Log in Student B; open `/compare` | Student B sees `My Saved Comparisons (0)`; no leakage of A's set | Heading `(0)`; A's set absent | `GET /students/me/comparisons -> 200` | **PASS** |
| P6-20 | `/compare` | Delete saved set | Click `Delete QA University Set A Renamed` → `Confirm Delete` | Set removed | Heading `My Saved Comparisons (0)` | `DELETE /students/me/comparisons/:id -> 200` | **PASS** |
| P6-21 | `/compare` | `PROGRAMME` mode | Open 4-programme compare URL | Matrix renders 4 programmes | `QAP6 B.Tech CSE`, `QAP6 LLB` etc. visible | `GET /comparison?mode=PROGRAMME -> 200` | **PASS** |
| P6-22 | `/compare` | `PROGRAMME_OFFERING` mode | Open 3-offering compare URL | Matrix renders offerings + `Fee` + `₹` values | `Fee` row and `₹` values visible | `GET /comparison?mode=PROGRAMME_OFFERING -> 200` | **PASS** |
| P6-23 | `/compare` | Academic Session filter | Select `2026-27 QA Session` in `#ctx-session` | Matrix re-renders for the session | Table remains valid, no error | `GET /comparison?...&session=… -> 200` | **PASS** |
| P6-24 | `/compare` | Fee Period filter | Select `TOTAL` in `#ctx-fee-period` | Fee figures re-computed; `₹` values shown | `₹` values visible | `GET /comparison?...&feePeriod=TOTAL -> 200` | **PASS** |
| P6-25 | `/compare` | `Reset Context` | Click `Reset Context` | Filters reset to defaults | Controls reset; no error | Client-side | **PASS** |
| P6-26 | `/colleges` | Draft protection (selector) | Search `QA Phase 6 Hidden Draft` | Draft never offered | `Add QAP6 Draft Inst …` count = `0`; name absent | `GET /public/institutions -> 200` (excludes DRAFT) | **PASS** |
| P6-27 | `/compare` | Draft protection (public URL) | Craft URL with draft id + published id | Graceful error; no draft data exposed | `Unable to load comparison matrix.` shown; draft name absent | `GET /comparison (incl. draft) -> 4xx/graceful` | **PASS** |
| P6-28 | `/compare` | Responsive · 7 viewports | Resize `1920×1080`, `1440×900`, `1366×768`, `1024×768`, `768×1024`, `390×844`, `360×800` | `scrollWidth ≤ innerWidth` at every viewport | `0` page-level horizontal overflow; `0` console errors; `0` 500s | Playwright `evaluate()` | **PASS** |
| P6-29 | `/compare` | Console/network hygiene | Observe all flows | No fatal console errors; no 5xx | Only the expected guest `POST /auth/refresh → 401` probe; `0` 500s | Network trace | **PASS** |

---

## 3. Authentication & Session Persistence Investigation (root-cause confirmed)

The intermittent 429/redirect symptoms observed during early rapid test iterations were investigated rather than assumed:

- **Login throttling counts failed attempts only.** `AuthService.checkLoginRateLimit` / `recordFailedLogin` / `clearLoginRateLimit` (`backend/src/modules/auth/auth.service.ts`) keys on failures and is **cleared on success**. A successful login never consumes the failure budget.
- **Refresh-token rotation is correct.** `SessionsService.rotateRefreshToken` (`backend/src/modules/sessions/sessions.service.ts`) validates the JWT, checks the stored `tokenHash`, detects reuse (revoking the whole family/session), handles expiry and account-status, performs an atomic compare-and-swap (`updateMany … where id & status:'ACTIVE'`) and returns `CONCURRENT_RACE` on a lost race — then issues the next token.
- **All frontend refresh traffic funnels through a single guarded path.** Only `api-client.ts` (`refreshAccessToken`) and `auth-provider.tsx` (`restoreSessionOnce`) invoke it; the refresh cookie is `httpOnly`, `Path=/api/v1/auth`.
- **The only 401 is the expected guest session probe.** A guest page load issues `POST /auth/refresh` and correctly receives `401` (no session). This is by design.

**Conclusion:** there is **no** authentication-persistence or refresh-token-rotation defect. The intermittent failures were caused by the application's **intentional global rate limiter** (`THROTTLE_LIMIT=100/60s`; `/auth/refresh` `30/60s`) being exceeded by repeated rapid suite re-runs from a single IP — i.e. the throttler working exactly as configured. Remediation was operational (idle gaps between suite runs); **no security control was altered.**

---

## 4. Confirmed Issues Found & Fixed During Verification

| ID | Issue | Root cause | Resolution | Verification |
| :--- | :--- | :--- | :--- | :--- |
| FIX-1 | `educareus.spec.ts` test 2 failed asserting a `Phase 5 Backend API Pending` placeholder on `/colleges` | Stale test expectation — `/colleges` renders the live Phase 1 `CollegesDirectory`, not the legacy placeholder | Replaced with assertions for `Search institutions` present and placeholder count `0` | `educareus.spec.ts` → **4/4 passed** headed |
| FIX-2 | Playwright browser launch failed (`Executable doesn't exist … chromium-1259`) | Bundled Playwright Chromium not installed in this environment | Centralized system-Chrome fallback in `playwright.config.ts` (`launchOptions.executablePath`, guarded by `existsSync`) | All specs launch and pass |
| FIX-3 | `P6-A` failed with `500 …/_next/static/chunks/1jigzil7m28ej.css` | Environment consistency: the running `next start` server held a build manifest from **before** the fresh `next build` overwrote `.next`, so it requested chunk files that no longer existed | Restarted the production frontend server against the fresh build (port 3000 freed, `npm run start` relaunched) | Chunk now `200`; `phase6-comparison.spec.ts` → **7/7 passed** headed |

> FIX-3 was an environment/runtime-consistency defect surfaced by the rebuild, **not** an application-code defect. No application or security logic was changed to resolve it.

---

## 5. Environment Findings (not defects)

- **Prisma migration-history divergence (dev DB).** `npx prisma migrate status` reports the 7 migrations (including `20261215100640_add_phase6_student_comparisons`) as "not yet been applied" against `educareus_dev`, while the schema is fully functional (all browser flows, unit tests, and the `educareus_test` E2E suites succeed). Root cause confirmed by direct inspection: the `_prisma_migrations` history table **does not exist** in `educareus_dev`, i.e. the dev database was provisioned via `prisma db push` rather than `migrate deploy`. **The dev database was NOT reset / re-migrated and no migration files were deleted.** Recommended (non-destructive, optional) reconciliation: `prisma migrate resolve --applied <migration>` per migration once confirmed. The migration files themselves are retained in `backend/prisma/migrations/`.
- **HTTP 429 rate limiting during rapid test iterations (documented; security unchanged).** The app enforces an intentional per-IP global throttle (`ThrottleModule` → `APP_GUARD ThrottlerGuard`; `THROTTLE_TTL=60000`, `THROTTLE_LIMIT=100`; `/auth/refresh` `30/60s`; login endpoints `15–20/60s`). Repeated, back-to-back re-runs of the suites from a single IP exceed this budget, producing `429 Too Many Requests` on `/auth/refresh` (session not restored) and intermittent guest/redirect symptoms. **This is the throttle working as designed — not an auth defect.** The workaround used for verification was purely operational: run each spec file with an idle gap between runs (≥60–70 s) so the window resets. **No rate limit, auth guard, or token-rotation behaviour was modified, disabled, or bypassed.**
- **Sandbox restriction on browser runs.** Headed Chrome attempts to write `C:\Windows\system32\spool\drivers\color\sRGB Color Space Profile.icm` and `C:\Users\user\AppData\Local\AMD\DxCache\*.parc`. The Trae sandbox blocks these, producing a non-zero process exit **after** tests report success. This is environmental noise only. Exact permission required if clean exits are desired: add those paths to `resourceAuthorization.filesystem.readWrite` in `c:\Users\user\.trae\permission\global.json`.

---

## 6. Automated Regression & Build Summary

| Suite | Command | Result |
| :--- | :--- | :--- |
| Backend TypeScript | `npm run typecheck` | **0 errors** |
| Backend ESLint | `npm run lint` | **0 errors, 0 warnings** |
| Backend Unit Tests | `npm test` | **22 suites / 90 tests passed** |
| Backend E2E (`educareus_test`) | `npm run test:e2e` | **6 suites / 33 tests passed** (incl. `phase6-comparison.e2e-spec.ts`) |
| Backend Build | `npm run build` | **Passed** |
| Prisma | `prisma validate` / `generate` | **Valid schema / Client 7.10.1 generated** |
| Frontend TypeScript | `npm run typecheck` | **0 errors** |
| Frontend ESLint | `npm run lint` | **0 errors, 1 pre-existing warning** (`src/app/(auth)/register/page.tsx:91`, React Hook Form `watch()`) |
| Frontend Build | `npm run build` | **Passed — 66 routes** |
| Playwright (headed, production runtime) | `phase6-comparison.spec.ts` | **7/7 passed** |
| Playwright (headed, production runtime) | `educareus.spec.ts` | **4/4 passed** |
| Playwright (headed, production runtime) | `phase5-shortlist.spec.ts` | **1/1 passed** |

---

## 7. Reconciled Totals

- **Total identified (Phase 6 functional controls):** 29
- **Total executed:** 29
- **Passed:** 29
- **Failed:** 0
- **Blocked:** 0
- **Not tested:** 0
- **Not applicable:** 0
- **Deferred:** 0
- **Execution coverage:** 100% (29/29)
- **Executed pass rate:** 100% (29/29)

---

## 8. QA Data Cleanup Verification

Cleanup executed via `npx tsx scripts/seed-phase6-qa.ts --cleanup` (safety-guarded to `educareus_dev`/`educareus_test`). Counts captured immediately before and after via a direct Prisma client snapshot against `educareus_dev`:

| Metric | Before | After | Interpretation |
| :--- | ---: | ---: | :--- |
| QA users (`qa.student.p6*`, `qa.admin.p6@educareus.in`) | 3 | **0** | All Phase 6 QA accounts removed |
| QA institutions (`slug like 'qa-p6-inst-%'`) | 5 | **0** | 4 published + 1 draft removed |
| QA universities (`slug like 'qa-p6-uni-%'`) | 4 | **0** | Removed |
| QA programmes (`code like 'QAP6-%'`) | 4 | **0** | Removed |
| Total users | 7 | 4 | Genuine + non-Phase-6 accounts preserved |
| Total institutions | 10 | 5 | Exactly the 5 QA records removed |
| Total universities | 7 | 3 | Exactly the 4 QA records removed |
| Total programmes | 7 | 3 | Exactly the 4 QA records removed |
| Saved comparison sets / items | 0 / 0 | 0 / 0 | Nothing lost (specs self-clean) |
| `_prisma_migrations` | absent | absent | Migration history untouched |

**Public visibility re-checked after cleanup:**
- `GET /api/v1/public/institutions?search=QA Phase 6` → `total = 0`
- `GET /api/v1/public/universities?search=QA Phase 6` → `data = []`
- Genuine records remain visible (e.g. institutions total 3 published; university `Visvesvaraya Technological University` present)

**Retained (not deleted):** `backend/scripts/seed-phase5-qa.ts`, `backend/scripts/seed-phase6-qa.ts`, `frontend/tests/e2e/educareus.spec.ts`, `frontend/tests/e2e/phase5-shortlist.spec.ts`, `frontend/tests/e2e/phase6-comparison.spec.ts`. All temporary `tmp-*.mjs` debug scripts were removed.

---

## 9. Verdict

**GO** — Phase 6 Comparison Intelligence passes end-to-end functional verification against the compiled production runtime. Every comparison control, filter, mode, button, authentication workflow, and database-backed result behaved as specified; the single application-level defect found (FIX-1, a stale test expectation) and the environment defect (FIX-3) were resolved without weakening any security control. Authentication persistence and refresh-token rotation were investigated and confirmed correct, and the Phase 6 QA data has been verified removed (0 remaining, 0 publicly visible) with all genuine data preserved.

**Remaining unverified / not covered (honest disclosure):**
- The Phase 6 comparison flows for **admin-authored content editing**, **shortlist↔compare cross-linking on a populated student account**, and **admin `comparisonAnalytics` rendering on the live dashboard** were exercised at the API/unit/E2E layer but not re-observed interactively in the browser during this session's headed pass (the browser pass targeted the 7 Phase 6 spec scenarios).
- The dev-DB `_prisma_migrations` divergence remains (documented, non-blocking, intentionally not reset).
- Headed Chrome runs report a non-zero process exit due solely to the sandbox blocking Chrome's profile/GPU cache writes (tests themselves report PASS).

> Phase 7 was **not** started, pending explicit approval. No commit, push, merge, or deploy was performed.
