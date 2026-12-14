# EducareUs — Environment Setup Guide

## 1. Prerequisite Software

| Software | Role | Required Version | Local Status |
| :--- | :--- | :--- | :--- |
| **Node.js** | JavaScript runtime | LTS (v20.19+ / v22.12+ / v24+ / v26+) | Installed (`v26.13.0`) |
| **npm** | Package manager | v10+ / v11+ | Installed (`11.20.0`) |
| **Git** | Version control | v2.40+ | Installed (`2.56.0`) |
| **PostgreSQL** | Primary relational database | v16+ / v17+ / v18 | Installed (`18.6`, running on port `5432`) |
| **Redis** | Cache, rate limiting, BullMQ queues, OTP/session store | v7+ (or Memurai on Windows) | Installed (Memurai Developer, running on port `6379`) |
| **Docker & Docker Compose** | Containerised local infrastructure & production image builds | Docker Desktop / Engine v24+ | Not installed |

---

## 2. Native Windows Setup (PostgreSQL + Redis)

### A. PostgreSQL Setup

PostgreSQL 18 is installed natively on `localhost:5432` with `scram-sha-256` authentication. Create dedicated databases and a dedicated application role using `psql` (run from PowerShell):

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -h localhost -p 5432
```

Inside `psql`, create the databases without touching any unrelated existing databases:

```sql
CREATE USER educareus WITH PASSWORD 'replace-with-strong-local-password';
ALTER USER educareus CREATEDB;

CREATE DATABASE educareus OWNER educareus;
CREATE DATABASE educareus_dev OWNER educareus;
CREATE DATABASE educareus_test OWNER educareus;
```

Update `backend/.env` and `backend/.env.test` with the corresponding connection strings:

- `backend/.env`: `DATABASE_URL="postgresql://educareus:<password>@localhost:5432/educareus_dev?schema=public"`
- `backend/.env.test`: `DATABASE_URL="postgresql://educareus:<password>@localhost:5432/educareus_test?schema=public"` and `TEST_DATABASE_URL="postgresql://educareus:<password>@localhost:5432/educareus_test?schema=public"`

### B. Redis Setup on Windows

BullMQ and the Redis infrastructure module require a live Redis-compatible server on `localhost:6379`. Choose one of the following options:

1. **Docker Desktop (Recommended if WSL2/Hyper-V is enabled):**
   ```powershell
   winget install -e --id Docker.DockerDesktop
   ```
   After installing and starting Docker Desktop, start Redis (and/or PostgreSQL on an alternate port if native PostgreSQL already uses `5432`):
   ```powershell
   docker compose up -d redis
   ```
2. **WSL2 Ubuntu + Native Redis (Lightweight alternative without Docker Desktop):**
   ```powershell
   wsl --install -d Ubuntu
   ```
   Inside Ubuntu:
   ```bash
   sudo apt update && sudo apt install -y redis-server
   sudo service redis-server start
   redis-cli ping
   ```
3. **Memurai Developer Edition (Native Windows Redis-compatible server):**
   Download and install from https://www.memurai.com/get-memurai (requires Administrator elevation for the Windows service).

---

## 3. Environment Files

### Backend (`backend/.env` and `backend/.env.test`)

Copy `backend/.env.example` to `backend/.env` (development) and `backend/.env.test` (automated testing). Generate strong JWT secrets (minimum 32 characters):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env` or `.env.test` to Git.

### Frontend (`frontend/.env.local`)

Copy `frontend/.env.example` to `frontend/.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api/v1
```

---

## 4. Database Migrations & Seeding (Development vs Production)

| Command | Environment | Behaviour |
| :--- | :--- | :--- |
| `npm run db:validate` | Any | Validates `prisma/schema.prisma` syntax and configuration (`prisma validate`). |
| `npm run db:generate` | Any | Generates Prisma Client into `src/generated/prisma` (`prisma generate`). |
| `npm run db:migrate` | Development | Creates and applies new SQL migrations interactively (`prisma migrate dev`). Never use in production. |
| `npm run db:deploy` | Staging / Production / CI | Applies existing committed migrations non-interactively (`prisma migrate deploy`). |
| `npm run db:seed` | Development / Test | Executes `prisma/seed.ts` idempotently. |
| `npm run db:studio` | Development | Opens Prisma Studio visual database browser. |
| `npm run admin:bootstrap` | Development / Staging / Prod | Idempotently creates an initial `ADMIN` user from `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` (Argon2id). |

### Phase 3 Security & Provider Variables (`backend/.env`)

See `backend/.env.example` for all Phase 3 variables including `JWT_ISSUER`, `JWT_AUDIENCE`, `OTP_HASH_SECRET`, `MFA_ENCRYPTION_KEY`, `OTP_PROVIDER`, `SMS_PROVIDER`, `EMAIL_PROVIDER`, `AUTH_COOKIE_SECURE`, `AUTH_COOKIE_SAME_SITE`, and bootstrap credentials. In `NODE_ENV=production`, `test` OTP/SMS/Email providers, `AUTH_COOKIE_SECURE=false`, and `SWAGGER_ENABLED=true` are rejected at startup.

---

## 5. Local Startup Commands

### Backend

```powershell
cd backend
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run start:dev
```

- API Base URL: `http://localhost:4000/api/v1`
- Health Check: `http://localhost:4000/api/v1/health`
- Swagger UI (when `SWAGGER_ENABLED=true` and `NODE_ENV!=production`): `http://localhost:4000/api/docs`

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

- Frontend URL: `http://localhost:3000`
