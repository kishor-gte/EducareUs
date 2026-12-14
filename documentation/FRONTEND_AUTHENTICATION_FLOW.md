# EducareUs — Frontend Authentication Flow

1. **In-Memory Access Token:** `accessToken` is held strictly in memory inside `frontend/src/lib/api-client.ts`. Neither `localStorage` nor `sessionStorage` stores refresh tokens or secrets.
2. **HttpOnly Refresh Cookie:** `credentials: 'include'` is sent on all `fetch` calls to `NEXT_PUBLIC_API_BASE_URL` (`http://localhost:4000/api/v1`).
3. **Session Restoration:** On app mount, `AuthProvider` executes `POST /api/v1/auth/refresh` once; if valid, it fetches `GET /api/v1/auth/me` to hydrate `user` (`STUDENT` or `ADMIN`).
4. **Concurrent Refresh Coordination:** `refreshInFlight` deduplicates simultaneous `401` refreshes into a single `POST /auth/refresh` call and aborts retry loops on auth endpoints.
5. **Role-Based Route Protection:** `StudentLayout` redirects unauthenticated users to `/login` and `ADMIN` users to `/admin/dashboard`; `AdminLayout` redirects unauthenticated users to `/admin/login` and `STUDENT` users to `/student/dashboard`. Backend guards remain authoritative.
