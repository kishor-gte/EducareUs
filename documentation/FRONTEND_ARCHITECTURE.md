# EducareUs — Frontend Architecture (Phase 4)

## 1. Installed Technology Stack (`frontend/package.json`)

- **Next.js:** `16.5.1` (App Router, `cacheComponents: true`, `partialPrefetching: true`, Turbopack)
- **React:** `19.3.1` (`react-dom` `19.3.1`)
- **TypeScript:** `^5` (`strict: true`, `@/*` path alias)
- **Tailwind CSS:** `4.3.3` (`@tailwindcss/turbopack`)
- **UI & Forms:** `lucide-react`, `react-hook-form`, `@hookform/resolvers`, `zod`, `sonner`
- **Server State & Tables:** `@tanstack/react-query`, `@tanstack/react-table`
- **Browser QA:** `@playwright/test`

## 2. Rendering & State Strategy

- **Server Components by Default:** Public informational pages (`/`, `/colleges`, `/universities`, `/courses`, `/streams`, `/pathways/*`, `/exams`, `/careers`, `/scholarships`, `/about`, `/contact`, `/faq`, `/privacy-policy`, `/terms`) render as Server Components.
- **Client Components Only for Interactivity:** Forms, OTP inputs, dropdowns, modals, and authenticated dashboards (`student/*`, `admin/*`, `(auth)/*`) use `'use client'` with TanStack Query caching and `AuthProvider` memory-held access tokens.
- **Centralized API Client (`frontend/src/lib/api-client.ts`):** Handles `credentials: 'include'`, `Authorization: Bearer` headers, single-flight refresh coordination (`refreshInFlight`), and structured `ApiClientError` parsing.
