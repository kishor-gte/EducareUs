# EducareUs — Session Management & Refresh Rotation

## 1. Persistent Session Architecture

Authenticated sessions are persisted in PostgreSQL (`user_sessions` and `refresh_tokens`) with fast revocation checks mirrored to Redis (`auth:session:revoked:<sessionId>`).

Tracked fields on `UserSession`:
- `id` (UUID `sid` embedded in JWTs)
- `userId`, `deviceName`, `userAgent`, `ipAddressHash` (HMAC/SHA-256 hash — raw IP is minimised)
- `tokenFamilyId` (UUID grouping rotated refresh tokens for a single session)
- `status` (`ACTIVE`, `REVOKED`, `EXPIRED`, `COMPROMISED`)
- `mfaVerifiedInSession` (`boolean`)
- `createdAt`, `lastActivityAt`, `expiresAt`, `revokedAt`, `revokedBy`, `revocationReason`

---

## 2. Browser Cookie & Dual-Token Strategy

- **Access Token (Short-Lived):** `15m` (`JWT_ACCESS_EXPIRY`), sent via `Authorization: Bearer <accessToken>` header. Held in memory on future Next.js clients (never store refresh credentials in `localStorage`).
- **Refresh Credential (Long-Lived):** `7d` (`JWT_REFRESH_EXPIRY`), delivered as an **`HttpOnly` cookie** (`educareus_refresh_token`, path `/api/v1/auth`, `SameSite=lax` configurable via `AUTH_COOKIE_SAME_SITE`, `Secure=true` required in production via `AUTH_COOKIE_SECURE`).
- Non-browser API clients (Swagger, mobile, integration tests) may pass `{ refreshToken }` cleanly in `POST /api/v1/auth/refresh` when cookies are absent, with identical atomic rotation and SHA-256 hash verification.

---

## 3. Atomic Refresh Rotation & Replay Detection

1. Client calls `POST /api/v1/auth/refresh`.
2. `SessionsService.rotateRefreshToken()` verifies the refresh JWT (`JWT_REFRESH_SECRET`, `JWT_ISSUER`, `JWT_AUDIENCE`), computes `tokenHash = sha256(rawRefreshToken)`, and executes an atomic PostgreSQL transaction.
3. If the matching `RefreshToken` row has `status !== 'ACTIVE'` or its parent `UserSession.status !== 'ACTIVE'`:
   - The session is immediately marked `COMPROMISED`.
   - All `ACTIVE` refresh tokens for that `tokenFamilyId` are marked `REUSED_COMPROMISED`.
   - `auth:session:revoked:<sessionId>` is written to Redis so existing access tokens fail immediately on the very next request.
   - `CRITICAL` `REFRESH_TOKEN_REUSE_DETECTED` security event + `AuditLog` are written.
   - API returns `401 TOKEN_REUSE_DETECTED`.
4. Otherwise, `refreshToken.updateMany({ where: { id, status: 'ACTIVE' }, data: { status: 'ROTATED', replacedByTokenId } })` guarantees at most one concurrent caller wins rotation; losers trigger replay protection or `TOKEN_INVALID`.

---

## 4. Session Revocation Triggers

- Single session logout (`POST /api/v1/auth/logout`)
- Specific device revocation (`DELETE /api/v1/auth/sessions/:id`, ownership-enforced)
- Logout all devices (`POST /api/v1/auth/logout-all`)
- Password reset (`POST /api/v1/auth/reset-password`) & password change with `revokeOtherSessions !== false`
- Administrative suspension (`POST /api/v1/admin/students/:id/suspend`) or forced session revocation (`POST /api/v1/admin/students/:id/revoke-sessions`)
- Account deletion request (`POST /api/v1/consent/deletion-request`)
