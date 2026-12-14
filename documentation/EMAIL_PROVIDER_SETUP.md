# EducareUs — Email Delivery & Verification Setup

## 1. Architecture (`MailModule` + BullMQ)

- **`MailService` (`backend/src/infrastructure/mail/mail.service.ts`):**
  - Enqueues email dispatch jobs onto BullMQ queue `educareus-mail-tasks` (`MAIL_SEND_JOB_NAME`) with deterministic `jobId` deduplication keys to prevent duplicate email sends on job retries.
  - Supports `test`, `smtp` (via `nodemailer` transporter with TLS, connection/greeting/socket timeouts), or `disabled`.
  - **Production Enforcement:** Both `env.validation.ts` and runtime checks forbid `EMAIL_PROVIDER=test` when `NODE_ENV=production`.
- **`MailProcessor` (`backend/src/infrastructure/mail/mail.processor.ts`):**
  - Asynchronous BullMQ `WorkerHost` calling `MailService.deliverNow()`.

---

## 2. Environment Variables

```env
EMAIL_PROVIDER=test      # Production: smtp
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=<smtp-username>
SMTP_PASSWORD=<smtp-password>
SMTP_FROM=no-reply@educareus.in

EMAIL_VERIFICATION_EXPIRY=24h
PASSWORD_RESET_EXPIRY=30m
```

---

## 3. Token Security Guarantees

- Email verification (`email_verifications`) and password reset (`password_reset_requests`) tokens are random 32-byte tokens (`cryptoService.generateSecureToken(32)`).
- Only their **SHA-256 hashes** (`token_hash`) are stored in PostgreSQL.
- Tokens are **single-use** (`consumedAt` set atomically) and prior unconsumed tokens for the user are invalidated whenever a new token is issued.
- `POST /api/v1/auth/forgot-password` returns a generic enumeration-safe message regardless of whether the email exists.

> **Live Delivery Status:** In local development and test suites, `EMAIL_PROVIDER=test` captures verification/reset tokens in an in-memory outbox for automated verification (`MailService.getLastTestEmail()`). Live SMTP delivery requires real provider credentials in `SMTP_*` and remains **NOT VERIFIED** against an external mail server.
