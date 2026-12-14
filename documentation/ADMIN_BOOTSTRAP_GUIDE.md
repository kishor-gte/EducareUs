# EducareUs — Secure Administrator Bootstrap Guide

## 1. Design Principles

- **No hardcoded administrator accounts** exist in source code or migration SQL.
- **No default credentials** (e.g., `admin/admin`) are ever seeded.
- **No public admin registration** endpoint exists.
- **`npm run db:seed` does NOT create admin users automatically** — only system roles (`STUDENT`, `ADMIN`), permissions, consent policies, and Phase 2 reference data are seeded.
- **No automatic elevation:** `bootstrapAdmin()` refuses to elevate an existing `STUDENT` email to `ADMIN`.
- **Password preservation:** Re-running bootstrap on an existing `ADMIN` account returns `status=already_exists` without overwriting its password.

---

## 2. Bootstrap Environment Variables

Set in `backend/.env` or inject per-command in shell without committing to Git:

```env
ADMIN_EMAIL=admin@educareus.in
ADMIN_PASSWORD=<strong-12+-char-upper-lower-digit-special>
ADMIN_NAME="Platform Administrator"
```

### Password Requirements (`ADMIN_PASSWORD`)
- Length: 12 to 128 characters
- Must include uppercase letter, lowercase letter, digit, and special character
- Hashed with **Argon2id** (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`)
- Never logged to stdout/stderr

---

## 3. Running the Bootstrap Command

```powershell
cd backend
npm run admin:bootstrap
```

Expected output (password is never printed):
```text
Admin bootstrap completed: status=created, userId=<uuid>. MFA enrolment is required on login before privileged production access.
```

---

## 4. Post-Bootstrap Production Checklist

1. Sign in via `POST /api/v1/auth/admin/login` using the bootstrapped credentials.
2. Enrol TOTP MFA immediately via `POST /api/v1/auth/admin/mfa/enroll` and `POST /api/v1/auth/admin/mfa/confirm`.
3. Store the 8 one-time recovery codes in an encrypted password manager.
4. Remove plaintext `ADMIN_PASSWORD` from `.env` or secret stores once verified.
