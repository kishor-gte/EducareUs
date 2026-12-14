# EducareUs — Enterprise Security Architecture (Phase 3)

## 1. Threat Mitigations & Security Controls Implemented

| Control Area | Implementation Details |
| :--- | :--- |
| **Password Hashing** | Argon2id (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`), strict policy (8–128 chars, complexity), no silent truncation. |
| **OTP Protection** | Cryptographic 6-digit `randomInt`, HMAC-SHA256 stored hashes (`OTP_HASH_SECRET`), Redis atomic Lua consumption/attempt limit (`OTP_MAX_ATTEMPTS`), cooldown (`60s`), per-window & per-IP limits. |
| **Token & Session Security** | Separate `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` (validated distinct), `issuer`/`audience`/`exp` checks, SHA-256 refresh hashes, atomic PostgreSQL rotation (`status: 'ACTIVE'` conditional update), token-family compromise detection & Redis instant revocation cache. |
| **Admin MFA** | TOTP (RFC 6238, AES-256-GCM encrypted secret), Redis TOTP replay counter block (`NX`), 8 single-use HMAC recovery codes, `AdminMfaGuard` production enforcement. |
| **Authorisation** | Deny-by-default global guards (`JwtAuthGuard`, `AccountStatusGuard`, `RolesGuard`, `PermissionsGuard`, `AdminMfaGuard`); strict object-ownership checks (`403 ACCESS_DENIED` on cross-user access). |
| **Validation & Mass Assignment** | Global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`); public registration rejects injected `role` fields. |
| **Rate Limiting & HTTP Hardening** | Helmet security headers, restricted CORS with `credentials: true`, JSON body limits, `@Throttle()` stricter limits on login/OTP/reset endpoints. |
| **Secret Redaction & Audit** | Pino redacts Authorization headers, cookies, passwords, OTPs, tokens; `AuditLogsService` scrubs sensitive metadata keys before writing immutable audit & security event rows. |
| **Final Admin Protection** | Refuses suspension, deactivation, or deletion requests targeting the last remaining `ACTIVE` `ADMIN` account (`LAST_ADMIN_PROTECTED`). |
| **Environment Safety** | Startup `validateEnv()` forbids `test` OTP/SMS/Email providers, `SWAGGER_ENABLED=true`, and `AUTH_COOKIE_SECURE=false` in `NODE_ENV=production`. |
