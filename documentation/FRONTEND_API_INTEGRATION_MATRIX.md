# EducareUs — Frontend API Integration Matrix

| Feature / Page | Backend Endpoint | Auth | Status |
| :--- | :--- | :--- | :--- |
| Consent Policies (`/register`) | `GET /api/v1/consent/policies` | Public | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Student Registration (`/register`) | `POST /api/v1/auth/register/student` | Public | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| OTP Send / Resend / Verify (`/verify-otp`) | `POST /api/v1/auth/otp/send`, `/resend`, `/verify` | Public | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Student Login (`/login`) | `POST /api/v1/auth/student/login`, `/login/otp` | Public | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Admin Login & MFA (`/admin/login`) | `POST /api/v1/auth/admin/login`, `/mfa/verify` | Public | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Session Refresh & Me (`AuthProvider`) | `POST /api/v1/auth/refresh`, `GET /auth/me`, `POST /logout` | Cookie / JWT | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Password Recovery & Email Verify | `POST /auth/forgot-password`, `/reset-password`, `/email/verify` | Public | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Student Profile & Completion (`/student/*`) | `GET/PATCH /students/me`, `GET /students/me/profile-completion` | `STUDENT` | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Student Education / Exams / Preferences | `CRUD /students/me/education`, `/examinations`, `GET/PUT /preferences` | `STUDENT` | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Student Security, Sessions & Consent | `POST /auth/change-password`, `GET/DELETE /auth/sessions`, `GET/PATCH /consent/me`, `POST /consent/deletion-request` | `STUDENT` | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Admin Stats, Students, Roles & Audit | `GET /admin/dashboard/statistics`, `GET /admin/students*`, `POST /suspend`, `/reactivate`, `/revoke-sessions`, `GET /roles`, `GET /audit-logs`, `GET /security-events` | `ADMIN` + MFA | **IMPLEMENTED AND VERIFIED WITH LIVE BACKEND** |
| Public Colleges, Courses, Exams, Cutoffs | Master-data discovery APIs | Public | **UI IMPLEMENTED — BACKEND API PENDING** |
