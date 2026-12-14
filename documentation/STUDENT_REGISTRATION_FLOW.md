# EducareUs — Student Registration & Activation Workflow

## 1. Workflow Diagram

```text
Student submits POST /api/v1/auth/register/student
  (fullName, mobileNumber, email?, password, confirmPassword,
   termsAccepted=true, privacyAccepted=true, marketingOptIn=false)
    │
    ▼
GlobalValidationPipe (whitelist + forbidNonWhitelisted rejects role / extra fields)
    │
    ▼
Normalize Indian Mobile (+91XXXXXXXXXX) & Email (trimmed lowercase)
Validate Password Policy (8-128 chars, upper, lower, digit, special) & Confirm Match
Validate Mandatory Consents (termsAccepted & privacyAccepted must be true)
    │
    ▼
Check Existing Mobile / Email
  ├── Active/verified duplicate → 409 CONFLICT
  └── Existing PENDING_VERIFICATION STUDENT with unverified mobile → Recovery Update
    │
    ▼
PostgreSQL Transaction:
  • Create/Update User (role=STUDENT server-assigned, accountStatus=PENDING_VERIFICATION)
  • Create/Update UserProfile & StudentProfile (dynamic initial sections)
  • Create UserPreference (marketingOptIn never preselected)
  • Record UserConsent acceptance snapshots (TERMS, PRIVACY, DATA_PROCESSING, optional MARKETING)
    │
    ▼
Dispatch 6-digit Mobile OTP via Redis + SmsService (purpose=registration)
Enqueue optional Email Verification via BullMQ MailService
    │
    ▼
Student submits POST /api/v1/auth/otp/verify (mobileNumber, otp, purpose=registration)
    │
    ▼
Atomic Redis Lua OTP check + single-use consumption
    │
    ▼
Update User: mobileVerifiedAt=now, accountStatus=ACTIVE, lastLoginAt=now
Create UserSession + RefreshToken + HttpOnly cookie + Audit/Security Events
```

## 2. Security Safeguards

1. **No Self-Promotion:** Attempting to inject `"role": "ADMIN"` in registration returns `400 VALIDATION_ERROR` (`forbidNonWhitelisted`), and `AuthService` always fetches the `STUDENT` role directly from PostgreSQL.
2. **Unverified Login Blocked:** Until `POST /api/v1/auth/otp/verify` completes, `POST /api/v1/auth/student/login` returns `403 ACCOUNT_UNVERIFIED`.
3. **Concurrent Registration Race Protection:** PostgreSQL unique constraints on normalised `mobile_number` and `email` catch concurrent requests (`P2002` → `409 CONFLICT`).
4. **Incomplete Registration Recovery:** If a student drops off before verifying OTP, resubmitting registration with the same unverified `PENDING_VERIFICATION` mobile number safely resumes and rotates their verification OTP without creating duplicate student accounts.
5. **Minor Student Consideration:** Mandatory consent records (`TERMS_OF_SERVICE`, `PRIVACY_POLICY`, `DATA_PROCESSING`) are versioned and tracked separately from optional `MARKETING_COMMUNICATION`; optional marketing consent defaults to `false`. See `CONSENT_AND_PRIVACY.md` for production DPDP/age-gating requirements before go-live.
