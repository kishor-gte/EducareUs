# EducareUs — OTP & SMS Provider Setup

## 1. Architecture (`OtpService` + `SmsService`)

- **`OtpService` (`backend/src/modules/verification/otp.service.ts`):**
  - Generates 6-digit OTPs via `crypto.randomInt`.
  - Stores only HMAC-SHA256 digests (`OTP_HASH_SECRET`) in Redis (`auth:otp:<purpose>:<subjectDigest>`) with expiration (`OTP_EXPIRY_SECONDS=300`).
  - Enforces resend cooldown (`OTP_RESEND_COOLDOWN_SECONDS=60`), per-window send limits (`OTP_MAX_SENDS_PER_WINDOW=5`), per-IP cap (`30/hour`), and atomic Lua script attempt lockout (`OTP_MAX_ATTEMPTS=5`) + single-use deletion on match.
  - Fails closed (`503 SERVICE_UNAVAILABLE`) when Redis is unreachable; rolls back OTP/cooldown keys if SMS dispatch throws.
- **`SmsService` (`backend/src/infrastructure/sms/sms.service.ts`):**
  - Supports `test`, `msg91`, or `disabled` (`SMS_PROVIDER`).
  - **Production Block:** `NODE_ENV=production` rejects `OTP_PROVIDER=test` and `SMS_PROVIDER=test` both at startup (`env.validation.ts`) and at runtime (`OtpService` / `SmsService`).

---

## 2. Environment Configuration

```env
OTP_PROVIDER=test        # Production: msg91
OTP_EXPIRY_SECONDS=300
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_MAX_ATTEMPTS=5
OTP_MAX_SENDS_PER_WINDOW=5
OTP_SEND_WINDOW_SECONDS=3600
OTP_HASH_SECRET=<min-32-char-random-secret>

SMS_PROVIDER=test        # Production: msg91
SMS_API_KEY=<provider-api-key>
SMS_SENDER_ID=<approved-dlt-sender-id>
SMS_TEMPLATE_ID=<approved-dlt-template-id>
```

> **Live Delivery Status:** In local development and automated test suites, `SMS_PROVIDER=test` captures OTPs strictly in-memory for test assertions (`SmsService.getLastTestOtp()`) without logging OTP values in production. Live MSG91 SMS gateway transmission requires production DLT template credentials and remains **NOT VERIFIED** against a live Indian telecom gateway until credentials are provisioned.
