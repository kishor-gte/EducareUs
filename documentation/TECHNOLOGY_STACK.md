# EducareUs — Technology Stack

## Runtime & Tooling

| Component | Version | Notes |
| :--- | :--- | :--- |
| **OS (Dev Environment)** | Windows (`Win32NT 10.0.22621.0`) | PowerShell 5.1 |
| **Node.js** | `v26.13.0` | Compatible with NestJS 12 & Next.js 16 |
| **npm** | `11.20.0` | Committed `package-lock.json` in `backend/` and `frontend/` |
| **Git** | `2.56.0.windows.4` | Single root repository at `EducareUs/` |

---

## Backend (`backend/`)

| Layer | Package(s) | Version Range / Exact |
| :--- | :--- | :--- |
| **Framework** | `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express` | `^12.0.1` |
| **Language** | `typescript` (strict mode, `nodenext`) | `^6.0.2` |
| **Configuration** | `@nestjs/config`, `dotenv` | `^12.1.1` / `^18.0.10` |
| **Validation** | `class-validator`, `class-transformer` | `^0.15.1` / `^0.5.1` |
| **Database & ORM** | `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg` | `7.10.1` / `^8.23.1` |
| **Relational DB** | PostgreSQL | `18.6` (local) / `17-alpine` (Docker) |
| **Redis Client** | `ioredis` | `^6.1.1` |
| **Job Queues** | `@nestjs/bullmq`, `bullmq` | `^12.0.2` / `^6.7.13` |
| **Auth Readiness** | `@nestjs/passport`, `passport`, `passport-jwt`, `@nestjs/jwt` | `^12.0.2`, `^0.7.0`, `^4.0.1`, `^12.0.5` |
| **Security** | `helmet`, `@nestjs/throttler` | `^9.0.0`, `^6.8.0` |
| **API Docs** | `@nestjs/swagger` | `^12.1.3` |
| **Logging** | `nestjs-pino`, `pino`, `pino-http`, `pino-pretty` | `^5.3.2`, `^10.4.0`, `^11.0.0`, `^13.2.0` |
| **Realtime Readiness** | `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io` | `^12.6.3`, `^4.8.4` |
| **Testing** | `jest`, `ts-jest`, `supertest`, `@nestjs/testing` | `^30.0.0`, `^29.4.0`, `^7.0.0`, `^12.0.1` |
| **Code Quality** | `eslint`, `typescript-eslint`, `prettier` | `^10.16.0`, `^8.75.0`, `^3.4.2` |

---

## Frontend (`frontend/`)

| Layer | Package(s) | Version |
| :--- | :--- | :--- |
| **Framework** | `next` (App Router + Turbopack) | `16.5.1` |
| **UI Library** | `react`, `react-dom` | `19.3.1` |
| **Styling** | `tailwindcss`, `@tailwindcss/turbopack` | `4.3.3` |
| **Language** | `typescript` (`strict: true`, `@/*` -> `./src/*`) | `^5` |
| **Code Quality** | `eslint`, `eslint-config-next`, `prettier` | `^10`, `16.5.1` |
