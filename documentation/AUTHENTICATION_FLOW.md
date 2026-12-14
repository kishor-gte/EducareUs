# EducareUs — Authentication & Session Flows

## 1. Student Login Flows

### A. Email / Mobile + Password (`POST /api/v1/auth/student/login`)
1. Client sends either `email` (trimmed/lowercased) or `mobileNumber` (normalised to `+91XXXXXXXXXX`) plus `password` and optional `deviceName`.
2. `AuthService.loginStudentWithPassword()` looks up the user by email or mobile.
3. If the account does not exist, lacks a password hash, or has role `ADMIN`, a constant-time dummy Argon2id check runs and a generic `401 INVALID_CREDENTIALS` is returned (preventing role & account enumeration).
4. `accountStatus` is verified:
   - `PENDING_VERIFICATION` or unverified mobile → `403 ACCOUNT_UNVERIFIED`
   - `SUSPENDED` → `403 ACCOUNT_SUSPENDED`
   - `DEACTIVATED` → `403 ACCOUNT_DEACTIVATED`
   - `DELETION_PENDING` → `403 ACCOUNT_DELETION_PENDING`
5. `SessionsService.createSession()` persists a `UserSession` and hashed `RefreshToken`, issues JWT access + refresh credentials, sets `HttpOnly` cookie `educareus_refresh_token`, records `LoginAttempt`, `UserSecurityEvent`, and `AuditLog`.

### B. Mobile OTP Login (`POST /api/v1/auth/otp/send` + `POST /api/v1/auth/student/login/otp`)
1. Client calls `POST /api/v1/auth/otp/send` with `{ mobileNumber, purpose: "login" }`.
2. Non-existent or non-`STUDENT` numbers return an enumeration-safe `200` without sending SMS; suspended/deactivated accounts fail explicitly.
3. `OtpService.sendOtp()` enforces per-mobile cooldown (`OTP_RESEND_COOLDOWN_SECONDS`), per-window send limits (`OTP_MAX_SENDS_PER_WINDOW`), and per-IP caps (`30/hour`), stores HMAC-SHA256 OTP hash in Redis (`educareus:auth:otp:login:<digest>`), and dispatches via `SmsService`.
4. Client posts `{ mobileNumber, otp, deviceName? }` to `POST /api/v1/auth/student/login/otp`.
5. `OtpService.verifyOtp()` executes an atomic Redis Lua script checking attempt counts (`OTP_MAX_ATTEMPTS`), deleting on match (preventing replay), or returning `EXPIRED` / `ATTEMPTS_EXCEEDED` / `INVALID`.

---

## 2. Token Refresh & Reuse Detection (`POST /api/v1/auth/refresh`)

1. Accepts refresh credential from `HttpOnly` cookie `educareus_refresh_token` or request body `refreshToken`.
2. Verifies signature (`JWT_REFRESH_SECRET`), issuer (`JWT_ISSUER`), audience (`JWT_AUDIENCE`), expiration, and `tokenType === "refresh"`.
3. Runs atomic conditional update inside `prisma.$transaction()`:
   - Checks `tokenStatus` and `session.status`.
   - If the token was already `ROTATED` or `REVOKED` or belongs to a `REVOKED` / `COMPROMISED` session, the entire session and all family tokens are immediately marked `COMPROMISED` / `REUSED_COMPROMISED`, cached in Redis revocation cache (`auth:session:revoked:<sid>`), logged as `CRITICAL` `REFRESH_TOKEN_REUSE_DETECTED`, and `401 TOKEN_REUSE_DETECTED` is thrown.
   - Otherwise `updateMany` with `where: { id, status: 'ACTIVE' }` atomically rotates the token (`ROTATED`), preventing concurrent double-spend races.

---

## 3. Email Verification & Password Recovery

- **Email Verification:** `POST /api/v1/auth/email/send-verification` creates a single-use random token (`sha256` stored in `email_verifications`) and enqueues an email job on BullMQ (`educareus-mail-tasks`). `POST /api/v1/auth/email/verify` validates and consumes it atomically inside a transaction.
- **Forgot / Reset Password:** `POST /api/v1/auth/forgot-password` returns an enumeration-safe response (`200`) for all valid email syntax requests and dispatches a single-use token (`password_reset_requests`) when an active account matches. `POST /api/v1/auth/reset-password` enforces Argon2id policy, invalidates the token, updates `passwordHash`, and revokes all active sessions.
- **Authenticated Password Change:** `POST /api/v1/auth/change-password` verifies the current password, rejects reusing the same password, updates `passwordHash`, and optionally revokes other active sessions (`revokeOtherSessions`, defaulting to `true`).
