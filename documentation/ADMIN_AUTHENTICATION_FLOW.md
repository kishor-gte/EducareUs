# EducareUs — Administrator Authentication & Governance Flow

## 1. Provisioning & Separation Rules

- Administrators **cannot** register via `/api/v1/auth/register/student`.
- Administrator accounts are created strictly via the idempotent CLI bootstrap (`npm run admin:bootstrap`, implemented in `backend/scripts/bootstrap-admin.ts`).
- `POST /api/v1/auth/student/login` rejects `ADMIN` credentials with a generic `401 INVALID_CREDENTIALS`.
- `POST /api/v1/auth/admin/login` rejects `STUDENT` credentials with `401 INVALID_CREDENTIALS`.
- Admin authentication routes apply stricter throttling (`@Throttle({ default: { limit: 10, ttl: 60000 } })`).

---

## 2. Administrator Login & MFA Lifecycle

```text
POST /api/v1/auth/admin/login { email, password, deviceName? }
  │
  ├── Invalid creds / non-ADMIN → 401 INVALID_CREDENTIALS (+ LoginAttempt & SecurityEvent)
  ├── Suspended / inactive     → 403 ACCOUNT_SUSPENDED / DEACTIVATED
  │
  ├── If mfaEnabled === true:
  │     • Create short-lived SHA-256 hashed Redis challenge (auth:mfa:challenge:<hash>)
  │     • Return { mfaRequired: true, challengeToken, expiresInSeconds }
  │     • Admin submits POST /api/v1/auth/admin/mfa/verify { challengeToken, totpCode | recoveryCode }
  │         ├── TOTP verified (±1 30s step window) + Redis counter replay key set (NX)
  │         └── OR single-use HMAC recovery code consumed atomically
  │     • Create UserSession (mfaVerifiedInSession=true), set HttpOnly refresh cookie, issue tokens
  │
  └── If mfaEnabled === false:
        • In development/test: returns accessToken with mfaEnrolmentRequired=true
          so admin can immediately call POST /auth/admin/mfa/enroll & POST /auth/admin/mfa/confirm
        • On all @RequireAdminMfa() endpoints (/api/v1/admin/*):
          AdminMfaGuard blocks un-enrolled admins in production with 403 MFA_ENROLMENT_REQUIRED,
          and blocks enrolled admins whose session JWT lacks mfaVerifiedInSession=true with 403 MFA_REQUIRED.
```

---

## 3. Secret Protection

- `mfaSecretEncrypted` (AES-256-GCM encrypted using `MFA_ENCRYPTION_KEY`) and `mfaRecoveryCodeHashes` (HMAC-SHA256) are stored in PostgreSQL `users` and **never returned** by `/api/v1/auth/me` or `/api/v1/admin/me`.
- Manual TOTP key (`manualEntryKey`) and plain recovery codes are shown **only once** during enrolment/confirmation.
