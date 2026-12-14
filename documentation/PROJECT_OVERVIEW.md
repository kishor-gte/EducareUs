# EducareUs — Project Overview

## Vision & Purpose

**EducareUs** is a nationwide Indian education discovery, career guidance, entrance examination, and admission counselling platform designed to support students across every recognised educational pathway after Class 10.

## Supported Post-Class-10 Pathways (Target Platform Scope)

The platform architecture is intentionally domain-agnostic and extensible so future phases can model any Indian educational pathway dynamically without core schema or architectural redesign:

- Pre-University Course (PUC) and Higher Secondary (Class 11–12 across State, CBSE, ICSE, IB, NIOS boards)
- Industrial Training Institutes (ITI) and vocational/skill education
- Polytechnic and diploma programmes
- Engineering and technology
- Medical and healthcare education
- Commerce and finance
- Arts and humanities
- Science and research
- Law
- Management
- Agriculture and allied sciences
- Architecture and planning
- Aviation
- Pharmacy
- Nursing and allied health sciences
- Professional qualifications (CA, CS, CMA, etc.)
- Undergraduate (UG), Postgraduate (PG), and Doctoral (PhD) programmes
- Distance and online education
- Entrance and competitive examinations
- Career guidance and pathway mapping
- Admission counselling and seat allocation guidance
- Scholarships and financial aid
- Educational institutions across India

## Phase 1 Objectives

Phase 1 establishes the **enterprise project setup and backend foundation** only:

1. Unified Git repository at workspace root with clean separation between `backend/` and `frontend/`.
2. Production-grade **NestJS** modular monolith backend with strict TypeScript, configuration validation, structured logging, security hardening, health monitoring, Swagger/OpenAPI documentation, PostgreSQL + Prisma ORM, Redis, BullMQ background queues, Socket.IO readiness, and automated Jest + Supertest testing.
3. Initialised **Next.js** (App Router, TypeScript, Tailwind CSS, ESLint, Prettier, `src/` directory, `@/*` path aliases) frontend shell ready for Phase 2 UI development.
4. Containerised infrastructure definitions via Docker and Docker Compose, plus GitHub Actions CI readiness.

> **Strict Phase 1 Boundary:** No business modules (colleges, courses, exams, student onboarding, counsellors, predictions, payments, or dashboards) are implemented in Phase 1.
