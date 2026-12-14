# EducareUs — Administrator TOTP MFA Setup & Verification

## 1. Enrolment Workflow

1. Administrator signs in with email and password (`POST /api/v1/auth/admin/login`).
2. Before MFA is enrolled (`mfaEnabled = false`):
   - In **development / test**, login returns an `accessToken` with `mfaEnrolmentRequired: true` so the administrator can enrol TOTP.
   - In **production**, `AdminMfaGuard` blocks access to all `@RequireAdminMfa()` routes (`/api/v1/admin/*`) until MFA enrolment is completed (`403 MFA_ENROLMENT_REQUIRED`).
3. Call `POST /api/v1/auth/admin/mfa/enroll` (Bearer JWT, `ADMIN` role):
   - Generates a random 160-bit Base32 TOTP secret (`TotpService.generateSecret()`).
   - Encrypts it temporarily in Redis (`auth:mfa:enroll:<userId>`, 600s TTL) with AES-256-GCM (`MFA_ENCRYPTION_KEY`).
   - Returns `otpauthUri` (for Google Authenticator / Microsoft Authenticator / Authy) and `manualEntryKey`.
4. Call `POST /api/v1/auth/admin/mfa/confirm` with `{ totpCode }`:
   - Verifies the 6-digit RFC 6238 TOTP (`SHA-1`, 30s period, ±1 window).
   - Generates **8 single-use recovery codes**, stores HMAC-SHA256 hashes in `users.mfa_recovery_code_hashes`, stores `mfa_secret_encrypted`, sets `mfa_enabled = true`, and issues an upgraded access token with `mfaVerifiedInSession = true`.

---

## 2. Runtime MFA Login Verification

1. `POST /api/v1/auth/admin/login` verifies password and returns `{ mfaRequired: true, challengeToken, expiresInSeconds }` (300s TTL in Redis).
2. `POST /api/v1/auth/admin/mfa/verify` accepts `{ challengeToken, totpCode }` or `{ challengeToken, recoveryCode }`:
   - **Replay protection:** Matched TOTP counter (`Math.floor(nowMs / 1000 / 30)`) is claimed atomically in Redis (`SET auth:mfa:used:<userId>:<counter> 1 EX 90 NX`), blocking reuse within the same window.
   - **Recovery code consumption:** Verified in constant time (`timingSafeEqualHex`) and atomically removed from `users.mfa_recovery_code_hashes` before creating the authenticated session.
