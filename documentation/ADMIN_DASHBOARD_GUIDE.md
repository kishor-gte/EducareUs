# EducareUs — Administrator Dashboard Guide

- **Login & MFA (`/admin/login`):** Dedicated email/password login with TOTP 6-digit challenge or single-use recovery code verification (`POST /api/v1/auth/admin/login`, `POST /api/v1/auth/admin/mfa/verify`).
- **Overview (`/admin/dashboard`):** Displays live PostgreSQL student & profile completion statistics (`GET /api/v1/admin/dashboard/statistics`).
- **Student Management (`/admin/students` & `/admin/students/[id]`):** Server-side paginated, searchable, filterable student table with detail tabs (Overview, Academic History, Examinations, Preferences), suspension with reason, reactivation, and forced session revocation.
- **Roles & Permissions (`/admin/roles`):** Read-only inspection of `STUDENT` and `ADMIN` roles and `42` seeded permissions.
- **Audit Logs & Security Events (`/admin/audit-logs`):** Filterable, paginated audit trail and account security event viewer.
- **My Profile (`/admin/profile`):** Update administrator display name, designation, and department, and inspect MFA status.
