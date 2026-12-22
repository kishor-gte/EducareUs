# Phase 6: Requirement Traceability Matrix & Capability Registry

| Capability / Tool | Risk Level | Backend | Frontend | Status |
| :--- | :--- | :--- | :--- | :--- |
| `getInstitutionStats`, `getAcademicStats`, `getExaminationStats`, `getAdmissionStats` | Level 1 (Read-Only) | `AssistantOrchestratorService` | `/admin/ai-assistant` | Implemented & Verified |
| `runGlobalDataQualityAudit` | Level 1 (Read-Only) | `AssistantOrchestratorService` | `/admin/ai-assistant` | Implemented & Verified |
| `prepareCutoffImport` | Level 2 (Confirmation Required) | `AssistantController` (`/confirmations`) | `/admin/ai-assistant` | Implemented & Unit-Tested |
| Prompt Injection & Secret Guard | Security | `AssistantOrchestratorService` | `/admin/ai-assistant` | Implemented & Verified |
| Live Gemini Function Calling | External | `GeminiProvider` | `/admin/ai-assistant` | Blocked by External Quota (`429`) |
