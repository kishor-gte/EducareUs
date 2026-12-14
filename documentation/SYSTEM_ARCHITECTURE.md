# EducareUs — System Architecture

## Architectural Style: Modular Monolith

EducareUs uses a **Modular Monolith** architecture inside `backend/`. This avoids premature microservice operational overhead while enforcing strict domain and infrastructure boundaries via NestJS modules, SOLID principles, and dependency injection.

```text
+-------------------------------------------------------------------+
|                        Client Layer                               |
|        Next.js App Router Frontend (http://localhost:3000)        |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST (/api/v1) + WS
                                  v
+-------------------------------------------------------------------+
|                     Backend API Gateway Layer                     |
|   NestJS (http://localhost:4000/api/v1)                           |
|   - CorrelationIdMiddleware   - Helmet & CORS                     |
|   - ThrottlerGuard            - ValidationPipe (strict whitelist) |
|   - ResponseTransformInterceptor                                  |
|   - GlobalExceptionFilter                                         |
+---------------------------------+---------------------------------+
                                  |
         +------------------------+------------------------+
         |                                                 |
         v                                                 v
+------------------------+                       +------------------+
|    Feature Modules     |                       |  Infrastructure  |
|  (src/modules/*)       |                       |  (src/infra/*)   |
|  - health              |                       |  - database      |
|  - (future: auth,      |                       |  - redis         |
|     catalog, exams,    |                       |  - queues        |
|     counselling, etc.) |                       |  - logging       |
+------------------------+                       |  - security      |
                                                 +--------+---------+
                                                          |
                         +--------------------------------+----------------+
                         |                                                 |
                         v                                                 v
              +--------------------+                            +--------------------+
              |   PostgreSQL 18    |                            |       Redis        |
              |   (Prisma 7 + pg)  |                            |  Cache / BullMQ /  |
              +--------------------+                            |  Rate Limit / OTP  |
                                                                +--------------------+
```

## Layer Separation

1. **`src/config/`**: Typed, validated environment configuration (`app`, `database`, `redis`, `auth`) using `@nestjs/config` and `class-validator` (`env.validation.ts`). Startup fails fast if required secrets or connection strings are missing or invalid.
2. **`src/common/`**: Framework-agnostic cross-cutting primitives:
   - `constants/`, `enums/`, `interfaces/`, `types/`
   - `dto/` (e.g., pagination and sorting query DTOs)
   - `exceptions/` (structured `AppException` with canonical error codes)
   - `filters/` (`GlobalExceptionFilter` outputting standardized error envelopes with `correlationId`)
   - `interceptors/` (`ResponseTransformInterceptor` wrapping standard JSON responses while skipping streams, downloads, and HTTP 204)
   - `middleware/` (`CorrelationIdMiddleware` propagating/generating `X-Correlation-Id`)
   - `pipes/`, `guards/`, `decorators/`, `utils/`
3. **`src/infrastructure/`**: Reusable technical capabilities shared globally:
   - `database/` (`PrismaModule`, `PrismaService` using `@prisma/adapter-pg` and `pg.Pool`, lifecycle hooks, graceful shutdown, health check)
   - `redis/` (`RedisModule`, `RedisService` wrapping `ioredis` with key namespacing, retry strategy, error logging, TTL helpers, health check, graceful shutdown)
   - `queues/` (`QueuesModule`, `SystemQueueService`, `SystemQueueProcessor` backed by BullMQ with exponential backoff, job status tracking, worker lifecycle)
   - `logging/` (`LoggingModule` built on `nestjs-pino` with correlation IDs and strict secret/PII redaction)
   - `security/` (CORS, Helmet, throttler configuration, Passport/JWT readiness)
4. **`src/modules/`**: Domain and operational feature modules. Phase 1 includes `health/` (`GET /api/v1/health`, `/live`, `/ready`). Future phases add independent modules (`auth`, `institutions`, `pathways`, `examinations`, `counselling`, etc.) without modifying core plumbing.

## Future Dynamic Data Architecture Principle

When Phase 2+ educational schemas are introduced, institutions, streams, qualification levels, branches, courses, entrance exams, eligibility rules, and admission counselling rounds will be modeled dynamically through normalized lookup/taxonomy tables and attribute mappings rather than hardcoding a single discipline (e.g., medical or engineering).
