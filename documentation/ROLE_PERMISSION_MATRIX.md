# EducareUs — Role & Permission Matrix (Phase 3)

## 1. Strict Phase 3 Roles

Only **two** database roles are seeded in `prisma/seeds/rbac-seed.ts`:

- **`STUDENT`** — 11 self-service permissions.
- **`ADMIN`** — 35 platform governance permissions.

> **Important:** `GUEST` is **not** created as a database role. Unauthenticated visitors access only `@Public()` endpoints. Public registration always assigns `STUDENT` on the server.

---

## 2. Seeded Permissions (42 Definitions)

| Module | Permission Code | STUDENT | ADMIN | Purpose |
| :--- | :--- | :---: | :---: | :--- |
| `profiles` | `profile.read_own` | Yes | Yes | Read own sanitized account summary / admin profile |
| `profiles` | `profile.update_own` | Yes | Yes | Update own permitted profile fields |
| `students` | `students.read_own` | Yes | No | Read own student profile and dynamic completion report |
| `students` | `students.update_own` | Yes | No | Update own student profile fields & location/level |
| `students` | `students.education.manage_own` | Yes | No | Add/edit/delete own academic history records |
| `students` | `students.preferences.manage_own` | Yes | No | Read/update own educational & budget preferences |
| `students` | `students.examinations.manage_own` | Yes | No | Add/edit/delete own examination records |
| `sessions` | `sessions.read_own` | Yes | Yes | List own active & recent sessions |
| `sessions` | `sessions.revoke_own` | Yes | Yes | Revoke one of own sessions |
| `consent` | `consent.manage_own` | Yes | No | View/update optional marketing consent |
| `users` | `account.deletion.request_own` | Yes | No | Submit own verified account deletion request |
| `users` | `users.read` | No | Yes | List, search, filter & view student profiles & deletion requests |
| `users` | `users.update` | No | Yes | Review / process account deletion requests |
| `users` | `users.suspend` | No | Yes | Suspend student accounts & revoke all active sessions |
| `users` | `users.reactivate` | No | Yes | Reactivate suspended/deactivated non-anonymised students |
| `sessions` | `users.revoke_sessions` | No | Yes | Force-revoke all sessions for a target student |
| `roles` | `roles.read` | No | Yes | View platform roles and permission mappings |
| `permissions` | `permissions.read` | No | Yes | View permission registry |
| `reports` | `reports.read` | No | Yes | Read dynamic Phase 3 dashboard student statistics |
| `audit_logs` | `audit_logs.read` | No | Yes | Query audit logs and user security events |
| `institutions` | `institutions.read/create/update/verify/publish/archive` | No | Yes | Reserved for Phase 4+ institution module |
| `universities` | `universities.manage` | No | Yes | Reserved for Phase 4+ university module |
| `programmes` | `programmes.read/create/update/verify/publish` | No | Yes | Reserved for Phase 4+ course/programme module |
| `examinations` | `examinations.read/create/update/verify/publish` | No | Yes | Reserved for Phase 4+ examination master module |
| `imports` | `imports.create/read/approve` | No | Yes | Reserved for bulk official data import workflows |
| `cms` | `cms.manage` | No | Yes | Reserved for content & consent policy publishing |
| `settings` | `settings.manage` | No | Yes | Reserved for platform system settings governance |

---

## 3. Protection Guarantees

- **Permission Caching:** Effective role permissions are cached in Redis (`auth:permissions:role:<ROLE_CODE>`, 300s TTL) via `PermissionsService` with cache invalidation helpers and DB fallback on Redis unavailability.
- **Role Protection:** `RolesService.assertSystemRoleProtected()` protects `ADMIN` and `STUDENT` system roles from modification/deletion (`403 ROLE_PROTECTED`).
- **Ownership Isolation:** All `/api/v1/students/me/*`, `/api/v1/auth/sessions/:id`, and `/api/v1/consent/me` queries derive the target identity exclusively from `@CurrentUser() user.userId` — never trusting user IDs from query or body payloads.
