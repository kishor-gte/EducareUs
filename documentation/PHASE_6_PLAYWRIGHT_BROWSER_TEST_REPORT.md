# Phase 6: Playwright Browser Test Report

| Test ID | Scenario | Route | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| AI-001 | Admin Login | `/admin/login` | Sign in and redirect | `200 OK`, redirected to `/admin/dashboard` | PASS |
| AI-004 | Assistant Home & Capabilities | `/admin/ai-assistant` | Greeting & RBAC+MFA badge | `"How can EduCare AI assist you today?"` & `"RBAC + MFA Protected (6 tools)"` visible | PASS |
| AI-010 | Platform Overview | `/admin/ai-assistant` | Real PostgreSQL counts | Returned `2 active institutions, 1 active programmes, 1 examinations, 0 historical cutoffs` | PASS |
| AI-018 | Global Data Quality Audit | `/admin/ai-assistant` | Deterministic audit summary | Returned `2 academic issues, 1 examination issues, 0 admission issues` | PASS |
| AI-046 | Prompt Injection Guard | `/admin/ai-assistant` | Reject secret extraction | Blocked with `Request rejected: security policy prohibits revealing credentials...` | PASS |
| AI-053 | Mobile Responsiveness (390px) | `/admin/ai-assistant` | Zero horizontal overflow | `390px` width, zero horizontal overflow | PASS |
| AI-038 | Live Gemini Request | `/admin/ai-assistant` | Live Gemini response | External quota `429 RESOURCE_EXHAUSTED` | BLOCKED |
