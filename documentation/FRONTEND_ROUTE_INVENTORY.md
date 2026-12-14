# EducareUs — Frontend Route Inventory

## Public Routes (`(public)/`)
- `/` — Compact split-hero homepage, pathways, streams grid, tools, and honest directory status
- `/colleges`, `/universities`, `/courses`, `/streams`, `/streams/[slug]`
- `/pathways`, `/pathways/after-10th`, `/pathways/after-12th`, `/pathways/after-graduation`
- `/exams`, `/exams/competitive`, `/exam-calendar`
- `/careers`, `/scholarships`, `/predictors`, `/compare`, `/updates`
- `/about`, `/contact`, `/faq`, `/privacy-policy`, `/terms`
- `/robots.txt`, `/sitemap.xml`

## Authentication Routes (`(auth)/` & `/admin/login`)
- `/register` — Student registration + consent acceptance
- `/verify-otp` — 6-digit Indian mobile OTP verification & resend cooldown
- `/login` — Student login (Email/Mobile + Password or Mobile OTP)
- `/forgot-password`, `/reset-password`, `/verify-email`
- `/admin/login` — Dedicated Administrator login + TOTP MFA / Recovery Code challenge

## Student Workspace (`/student/*`, `STUDENT` Role Only)
- `/student/dashboard`, `/student/profile`, `/student/education`, `/student/examinations`, `/student/preferences`, `/student/security`

## Administrator Console (`/admin/*`, `ADMIN` Role Only)
- `/admin/dashboard`, `/admin/students`, `/admin/students/[id]`, `/admin/roles`, `/admin/audit-logs`, `/admin/profile`, `/admin/upcoming`
