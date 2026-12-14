# EducareUs — Consent, Privacy & Account Deletion Architecture

## 1. Consent Models & Principles

- **`ConsentPolicyVersion`:** Versioned policy registry seeded idempotently with:
  - `TERMS_OF_SERVICE` (`v1.0.0`, `isMandatory: true`)
  - `PRIVACY_POLICY` (`v1.0.0`, `isMandatory: true`)
  - `DATA_PROCESSING` (`v1.0.0`, `isMandatory: true`)
  - `MARKETING_COMMUNICATION` (`v1.0.0`, `isMandatory: false`)
- **`UserConsent`:** Records `isGranted`, `acceptedAt`, `withdrawnAt`, `ipAddressHash`, and `userAgent` per `(userId, policyVersionId)`.
- **Strict Separation:** Optional marketing consent (`marketingOptIn`) defaults to `false`, is never preselected, and can be granted or withdrawn freely via `PATCH /api/v1/consent/me` or `PATCH /api/v1/students/me/settings`. Mandatory policies cannot be withdrawn while keeping an active account (users withdraw by submitting an account deletion request).

---

## 2. Account Deletion & Anonymisation Lifecycle

1. Student calls `POST /api/v1/consent/deletion-request` with password re-verification (`password` field when password auth is configured) and optional `reason`.
2. Backend checks `UsersService.countActiveAdminsExcluding()` so the final active `ADMIN` can never request/execute self-deletion (`403 LAST_ADMIN_PROTECTED`).
3. Inside a PostgreSQL transaction:
   - `User.accountStatus` transitions to `DELETION_PENDING` (`deletionRequestedAt = now`).
   - `AccountDeletionRequest` row is created (`status = PENDING`, 30-day `retentionUntil`).
   - All active user sessions are immediately revoked across PostgreSQL and Redis.
4. Administrators review requests via `POST /api/v1/admin/deletion-requests/:id/review` (`APPROVE`, `REJECT`, `COMPLETE`):
   - **`COMPLETE`** performs **PII anonymisation** (`email = null`, `mobileNumber = null`, `passwordHash = null`, `mfaSecretEncrypted = null`, `mfaRecoveryCodeHashes = []`, `UserProfile.fullName = "Deleted User"`, `accountStatus = DEACTIVATED`, `deletedAt = now`) rather than destructive `DELETE FROM users`, preserving foreign-key integrity and immutable audit trails.

---

## 3. Minor Student & DPDP Production Safeguard Notice

> [!WARNING]
> **Production Blocker — Minor Consent & Age Verification:** Because EducareUs serves students after Class 10 (typically aged 15–17+ as well as adults), production deployment under India's **Digital Personal Data Protection Act, 2023 (DPDPA)** requires **legal review** and **verifiable parental/guardian consent workflows** for users under 18 before onboarding minor students in live production. Phase 3 implements versioned consent records and withdrawal/deletion primitives, **without** claiming regulatory certification or implementing parent/guardian account types.
