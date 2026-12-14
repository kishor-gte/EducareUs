# EducareUs — Authentication & Access Control Architecture (Phase 3)

## 1. Architectural Overview

EducareUs implements a **deny-by-default modular monolith** authentication and authorisation architecture built on NestJS 12, PostgreSQL 18 (via Prisma ORM 7.10.1), Memurai/Redis, BullMQ, Passport.js, JWT, Argon2id, and TOTP MFA.

Every HTTP endpoint requires a valid authenticated session unless explicitly decorated with `@Public()`.

---

## 2. Strict Role Model (Phase 3)

Only two roles exist in the database and RBAC layer during Phase 3:

| Role Code | Purpose | Registration Mechanism | MFA Policy |
| :--- | :--- | :--- | :--- |
| `STUDENT` | Student self-service accounts | Public registration (`POST /api/v1/auth/register/student`) + mandatory Indian mobile OTP verification | Optional / not required in Phase 3 |
| `ADMIN` | Platform governance administrators | Secure idempotent CLI bootstrap (`npm run admin:bootstrap`) or authorised provisioning only; public registration forbidden | Mandatory in `production` before accessing `/api/v1/admin/*`; TOTP + 8 single-use recovery codes |

- **No `GUEST` database role exists.** Unauthenticated visitors can only access explicitly `@Public()` endpoints (health probes, active consent policy versions, public auth initiation routes).
- **No role escalation:** `POST /api/v1/auth/register/student` ignores/rejects unknown fields via `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`) and always resolves the `STUDENT` role server-side.
- **Final Admin Safeguard:** `UsersService.countActiveAdminsExcluding()` prevents suspending, deactivating, or deleting the final active `ADMIN` account (`403 LAST_ADMIN_PROTECTED` / `409 LAST_ADMIN_PROTECTED`).

---

## 3. Global Guard Execution Pipeline

Guards are registered globally in strict order inside `AppModule` (`backend/src/app.module.ts`):

```text
Request
  │
  ▼
CorrelationIdMiddleware (assigns / forwards X-Correlation-Id)
  │
  ▼
ThrottlerGuard (SecurityModule — global + per-route rate limits)
  │
  ▼
1. JwtAuthGuard (Passport JWT verification: signature, issuer, audience, exp; skips @Public())
  │
  ▼
2. AccountStatusGuard (verifies User.accountStatus === ACTIVE; optionally requires @RequireVerifiedAccount())
  │
  ▼
3. RolesGuard (enforces @RequireRoles('STUDENT' | 'ADMIN'))
  │
  ▼
4. PermissionsGuard (enforces @RequirePermissions(...) using Redis-cached DB role permissions)
  │
  ▼
5. AdminMfaGuard (enforces @RequireAdminMfa(): verifies mfaVerifiedInSession or production MFA enrolment)
  │
  ▼
Controller → Service → PrismaService / RedisService / AuditLogsService
```

---

## 4. Token & Credential Security

### Access Tokens (JWT)
- **Algorithm / Signing:** Signed with `JWT_ACCESS_SECRET` (`JwtService.signAsync`), validated against `JWT_ISSUER` (`educareus`) and `JWT_AUDIENCE` (`educareus-api`).
- **Default Expiry:** `15m` (`JWT_ACCESS_EXPIRY`).
- **Minimal Claims:** `{ sub, sid, role, mfaVerified, tokenType: 'access' }` — never stores student PII, academic history, or permissions inside JWT claims.
- **Instant Revocation & Suspension Enforcement:** `JwtStrategy` checks Redis revocation cache (`educareus:auth:session:revoked:<sid>`) AND queries live PostgreSQL `UserSession` (`status`, `expiresAt`) and `User` (`accountStatus`, `role.code`, `mfaEnabled`) plus effective DB/cached permissions on every authenticated request.

### Refresh Credentials & Rotation
- **Secret Separation:** Signed independently with `JWT_REFRESH_SECRET` (validated at startup to differ from `JWT_ACCESS_SECRET`).
- **Default Expiry:** `7d` (`JWT_REFRESH_EXPIRY`).
- **Storage:** Stored exclusively as SHA-256 hashes in `refresh_tokens` (`token_hash`) linked to `user_sessions` (`tokenFamilyId`).
- **Atomic Rotation & Reuse Detection:** `SessionsService.rotateRefreshToken()` runs inside `prisma.$transaction()` using an atomic conditional `updateMany` (`where: { id, status: 'ACTIVE' }`). Concurrent replay or reuse of an already-rotated refresh token triggers `TOKEN_REUSE_DETECTED`, revokes the entire session and all active tokens in that family, marks the session `COMPROMISED`, caches revocation in Redis, and writes a `CRITICAL` `UserSecurityEvent` + `AuditLog`.
- **Browser Transport:** `HttpOnly` cookie `educareus_refresh_token` (`AUTH_COOKIE_SECURE`, `AUTH_COOKIE_SAME_SITE=lax`, path `/api/v1/auth`).

### Password Security
- **Algorithm:** Argon2id (`memoryCost: 65536` KiB, `timeCost: 3`, `parallelism: 4`).
- **Policy:** 8–128 characters requiring uppercase, lowercase, digit, and special character; enforced without silent truncation.
- **Reset / Change:** Password reset tokens are single-use random tokens (`crypto.randomBytes(32)`) stored hashed in PostgreSQL (`password_reset_requests`), revoking all active sessions upon reset.

---

## 5. Module Layout (`backend/src/`)

- `modules/auth/` — Registration, OTP send/verify, Student/Admin logins, Admin MFA enroll/confirm/verify, Refresh, Logout, Email verification, Password reset/change, `/auth/me`, `/auth/sessions`.
- `modules/users/` — Sanitized user summary & active admin safeguards.
- `modules/roles/` & `modules/permissions/` — DB-backed RBAC lookup & Redis permission cache (`auth:permissions:role`).
- `modules/sessions/` — Session persistence, token family rotation, replay detection, revocation.
- `modules/verification/` — Redis Lua atomic OTP lifecycle & rate limiting.
- `modules/students/` — Profile, pathway-aware academic history, relational preferences, examination records, dynamic completion engine, settings.
- `modules/admin/` — Admin profile, student search/filter/suspend/reactivate/revoke-sessions, deletion review, RBAC inspection, audit/security logs, dynamic statistics.
- `modules/consent/` — Policy versions, consent grants/withdrawals, verified account deletion requests.
- `modules/audit-logs/` — Immutable-by-API security event, login attempt, and audit log writer with metadata redaction.
- `infrastructure/sms/` & `infrastructure/mail/` — Configurable SMS & BullMQ-backed Nodemailer SMTP abstractions with production guards against test providers.
