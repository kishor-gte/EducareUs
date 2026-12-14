# EducareUs — Enterprise Platform Foundation

**EducareUs** is a nationwide Indian education discovery, career guidance, entrance examination, and admission counselling platform built to support every recognised post-Class 10 educational pathway across India (PUC/10+2, ITI, Polytechnic, Engineering, Medical, Commerce, Arts, Science, Law, Management, Agriculture, Architecture, Aviation, Pharmacy, Nursing, Professional Qualifications, UG/PG/PhD, Distance/Online Education, Scholarships, and Entrance Examinations).

## Repository Structure

```text
EducareUs/
├── backend/              # NestJS modular monolith API, Prisma 7, PostgreSQL, Redis, BullMQ
├── frontend/             # Next.js App Router, TypeScript, Tailwind CSS shell
├── documentation/        # Architecture, setup, stack, roadmap, completion report
├── .github/workflows/    # GitHub Actions CI pipeline
├── docker-compose.yml    # PostgreSQL, Redis, and optional backend container stack
├── .editorconfig
└── .gitignore
```

## Quick Start

1. Inspect [ENVIRONMENT_SETUP.md](documentation/ENVIRONMENT_SETUP.md) for prerequisite services (PostgreSQL, Redis / Docker).
2. Configure environment files:
   - Copy `backend/.env.example` to `backend/.env` and `backend/.env.test` (with dedicated `educareus_dev` and `educareus_test` databases and strong secrets).
   - Copy `frontend/.env.example` to `frontend/.env.local`.
3. Install dependencies & run database migrations:
   ```bash
   cd backend
   npm install
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   npm run start:dev
   ```
4. Start frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Endpoints (Phase 1)

- **API Base URL:** `http://localhost:4000/api/v1`
- **Health:** `GET /api/v1/health`, `GET /api/v1/health/live`, `GET /api/v1/health/ready`
- **Swagger Docs (non-production):** `http://localhost:4000/api/docs`
- **Frontend:** `http://localhost:3000`
