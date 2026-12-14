# EducareUs — API Authentication Integration Guide (Future Frontend & Clients)

## 1. Response Envelope Conventions

- **Success:** `{ "success": true, "message": "...", "data": { ... } }`
- **Paginated List:** `{ "success": true, "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }`
- **Error:** `{ "success": false, "statusCode": 4xx/5xx, "code": "ERROR_CODE", "message": "...", "errors": [], "correlationId": "..." }`

---

## 2. Browser Integration Pattern (Next.js App Router)

- Enable `credentials: "include"` on `fetch` / API client calls to `http://localhost:4000/api/v1` (dev) or HTTPS API origin (prod) so the browser automatically sends and stores the `HttpOnly` `educareus_refresh_token` cookie (`SameSite=lax`).
- Store the short-lived `accessToken` (`15m`) **only in memory** (React state / auth context) and attach `Authorization: Bearer <accessToken>` on authenticated requests. **Never store refresh tokens in `localStorage` or `sessionStorage`.**
- On app mount or when an access token expires (`401`), call `POST /api/v1/auth/refresh` with `credentials: "include"` and empty JSON `{}` to rotate both cookie and in-memory access token atomically.
- On logout, call `POST /api/v1/auth/logout` with Bearer token + `credentials: "include"` to revoke the server session and clear the `HttpOnly` cookie.

---

## 3. Core Endpoint Groups (`/api/v1`)

### Public Auth & Consent
- `GET /consent/policies`
- `POST /auth/register/student`
- `POST /auth/otp/send`, `POST /auth/otp/resend`, `POST /auth/otp/verify`
- `POST /auth/student/login`, `POST /auth/student/login/otp`
- `POST /auth/admin/login`, `POST /auth/admin/mfa/verify`
- `POST /auth/refresh`
- `POST /auth/email/verify`
- `POST /auth/forgot-password`, `POST /auth/reset-password`

### Authenticated Session & Account
- `GET /auth/me`, `GET /auth/sessions`, `DELETE /auth/sessions/:id`
- `POST /auth/logout`, `POST /auth/logout-all`
- `POST /auth/email/send-verification`, `POST /auth/change-password`
- `POST /auth/admin/mfa/enroll`, `POST /auth/admin/mfa/confirm` (`ADMIN` only)

### Student Self-Service (`/students/me/*`, `STUDENT` role + Verified Account)
- `GET/PATCH /students/me`
- `GET /students/me/profile-completion`
- `GET/POST /students/me/education`, `PATCH/DELETE /students/me/education/:id`
- `GET/PUT /students/me/preferences`
- `GET/POST /students/me/examinations`, `PATCH/DELETE /students/me/examinations/:id`
- `GET/PATCH /students/me/settings`
- `GET/PATCH /consent/me`, `POST /consent/deletion-request`

### Administrator Governance (`/admin/*`, `ADMIN` role + MFA)
- `GET/PATCH /admin/me`
- `GET /admin/students`, `GET /admin/students/:id`
- `GET /admin/students/:id/education`, `/preferences`, `/examinations`
- `POST /admin/students/:id/suspend`, `/reactivate`, `/revoke-sessions`
- `GET /admin/roles`, `GET /admin/permissions`
- `GET /admin/audit-logs`, `GET /admin/security-events`
- `GET /admin/deletion-requests`, `POST /admin/deletion-requests/:id/review`
- `GET /admin/dashboard/statistics`
