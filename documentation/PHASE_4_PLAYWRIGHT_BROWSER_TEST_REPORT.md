# Phase 4: Playwright Browser Test Report

| Test ID | Scenario | Route | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| EXAM-001 | Admin Login | `/admin/login` | Sign in and redirect to `/admin/dashboard` | `POST /api/v1/auth/admin/login` returned `200`, redirected to `/admin/dashboard` | PASS |
| EXAM-002 | Examination Dashboard & Stats | `/admin/examinations` | Stats and AI panel render | `GET /api/v1/admin/examinations/ai/stats` returned `200`; stats `1 / 1` rendered | PASS |
| EXAM-012 | Examination Calendar | `/admin/examinations` | Calendar endpoint returns `200` and renders | `GET /api/v1/admin/examinations/calendar` returned `200`, empty state rendered | PASS |
| EXAM-034 | Data Quality Dashboard | `/admin/examinations` | Data quality endpoint returns `200` and lists issues | `GET /api/v1/admin/examinations/ai/data-quality` returned `200`, listed `QAEXAM26` | PASS |
| EXAM-033 | Duplicate Scan | `/admin/examinations` | Duplicate scan returns `200` | `POST /api/v1/admin/examinations/ai/duplicates/scan` returned `200` | PASS |
| EXAM-018 | Live Gemini Discovery | `/admin/examinations` | Live Gemini extraction | External quota `429 RESOURCE_EXHAUSTED` | BLOCKED |
| EXAM-020 | Mobile Responsiveness (390px) | `/admin/examinations` | No page-level horizontal overflow | `body` and `main` measured `375px` inside `390px` viewport | PASS |
| ACAD-001 | Academic AI Panel | `/admin/academics` | Stats and AI panel render | `GET /api/v1/admin/academics/ai/stats` returned `200` | PASS |
