# EducareUs — User & Administrator Student Management

## 1. Account Lifecycle & Statuses

`AccountStatus` workflow enum:
- `PENDING_VERIFICATION` — Assigned on initial student registration until Indian mobile OTP verification succeeds.
- `ACTIVE` — Standard verified state permitting authenticated API access.
- `SUSPENDED` — Administrative suspension; blocks logins (`403 ACCOUNT_SUSPENDED`) and immediately revokes all active sessions.
- `DEACTIVATED` — Finalised account deactivation or completed anonymised deletion (`deletedAt != null`).
- `DELETION_PENDING` — Student submitted a verified account deletion request awaiting review.

---

## 2. Administrator Student Governance (`/api/v1/admin/*`)

Every administrative endpoint requires `@RequireRoles('ADMIN')`, `@RequireAdminMfa()`, and explicit permission (`users.read`, `users.suspend`, `users.reactivate`, `users.revoke_sessions`, `users.update`, `roles.read`, `permissions.read`, `audit_logs.read`, `reports.read`).

### Implemented Capabilities
- **Search & Filter (`GET /api/v1/admin/students`):** Server-side pagination (`page`, `limit` default 20 / max 100), allowlisted sorting (`createdAt`, `lastLoginAt`, `accountStatus`, `completionPercentage`), search across `fullName`, normalised `email`, and E.164 `mobileNumber`, plus filters (`accountStatus`, `verificationStatus`, `stateId`, `educationLevelId`, `registeredFrom`, `registeredTo`, `profileCompletionStatus`).
- **Inspection (`GET /api/v1/admin/students/:id` + `/education`, `/preferences`, `/examinations`):** Returns only safe, non-secret student data (`passwordHash`, `mfaSecretEncrypted`, `mfaRecoveryCodeHashes`, OTPs, and refresh token hashes are never selected or exposed) and records `ADMIN_STUDENT_*_VIEWED` audit entries.
- **Suspend / Reactivate / Revoke Sessions:** Updates account state, revokes all active sessions & caches session IDs in Redis, and writes `UserSecurityEvent` + `AuditLog`.
- **Anonymised Deletion Review (`GET /admin/deletion-requests`, `POST /admin/deletion-requests/:id/review`):** Supports `APPROVE`, `REJECT`, and `COMPLETE` (scrubs PII while keeping referential audit integrity).
- **Dynamic Dashboard Statistics (`GET /api/v1/admin/dashboard/statistics`):** Computes all metrics directly from PostgreSQL (`totalStudents`, `activeStudents`, `pendingVerificationStudents`, `verifiedStudents`, `emailVerifiedStudents`, `suspendedStudents`, `deactivatedOrDeletionPendingStudents`, 7-day & 30-day registration counts, profile completion counts, breakdown by level, pending deletion requests) with zero hardcoded metrics or future-module placeholders.
