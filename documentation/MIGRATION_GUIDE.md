# EducareUs — Database Migration Guide

## Migration History Overview

| Migration Directory | Purpose | Target State |
| :--- | :--- | :--- |
| `20261211083500_phase1_system_settings` | Phase 1 baseline (`system_settings` table) | Baselined on `educareus_dev`; executed cleanly on `educareus_test` |
| `20261211083823_phase2_educational_architecture` | Phase 2 complete 114-model All-India educational architecture | Applied to both `educareus_dev` and `educareus_test` |

---

## Development vs Production Commands

> **Rule:** Never use `prisma db push` or `prisma migrate reset` on shared, staging, or production databases.

### Local Development (`educareus_dev`)
```powershell
cd backend
npm run db:validate      # Validate prisma/schema.prisma
npm run db:migrate       # Create and apply incremental migration (prisma migrate dev)
npm run db:generate      # Regenerate Prisma Client into src/generated/prisma
npm run db:seed          # Run idempotent reference data seed (prisma db seed)
npx prisma migrate status
```

### Dedicated Test Database (`educareus_test`)
```powershell
cd backend
$env:DATABASE_URL="postgresql://postgres:<password>@localhost:5432/educareus_test?schema=public"
npx prisma migrate deploy
npm run db:seed
```

### Staging / Production / CI
```bash
cd backend
npm run db:deploy        # Runs prisma migrate deploy (applies committed SQL migrations only)
npm run db:generate
```

---

## Encoding Note on Windows

When authoring or generating `.sql` migration files on Windows PowerShell 5.1, ensure files are saved as **UTF-8 without BOM** (avoid PowerShell 5.1 `Out-File -Encoding utf8`, which emits `\uFEFF` and causes PostgreSQL syntax error `42601`).
