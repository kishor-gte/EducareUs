# Phase 5: Playwright Browser Test Report

| Test ID | Scenario | Route | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| ADM-001 | Admin Login | `/admin/login` | Sign in and redirect to `/admin/dashboard` | `200 OK`, redirected to `/admin/dashboard` | PASS |
| ADM-002 | Admissions Dashboard & Stats | `/admin/admissions` | Stats and AI panel render | `GET /api/v1/admin/admissions/ai/stats` returned `200 OK` | PASS |
| ADM-031 | Cutoff Analytics | `/admin/admissions` | Deterministic trends render | `GET /api/v1/admin/admissions/analytics/cutoff-trends` returned `200 OK` | PASS |
| ADM-054 | Data Quality | `/admin/admissions` | Data quality issues render | `GET /api/v1/admin/admissions/ai/data-quality` returned `200 OK` | PASS |
| ADM-014 | Live Gemini Extraction | `/admin/admissions` | Live Gemini extraction | External quota `429 RESOURCE_EXHAUSTED` | BLOCKED |
| ADM-RESP | Mobile Responsiveness (390px) | `/admin/admissions` | Zero horizontal overflow | `body` and `main` measured `375px` inside `390px` viewport | PASS |
