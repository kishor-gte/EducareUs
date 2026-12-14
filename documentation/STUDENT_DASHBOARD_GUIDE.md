# EducareUs — Student Dashboard Guide

- **Overview (`/student/dashboard`):** Displays student name, verification badge, live profile completion percentage & checklist, academic/examination counts, and budget/hostel summary.
- **My Profile (`/student/profile`):** Edit full name, date of birth, gender, preferred language, and PIN/postal code (`PATCH /api/v1/students/me`).
- **Academic History (`/student/education`):** Full CRUD for Class 10, Class 12 / PUC, ITI, Diploma, Undergraduate, and Postgraduate records with grading-scale validation.
- **Examination Records (`/student/examinations`):** Full CRUD for entrance and competitive examination attempts, scores, percentiles, and ranks.
- **Education Preferences (`/student/preferences`):** Configure annual fee budget, scholarship interest, hostel requirements, and notes.
- **Security & Privacy (`/student/security`):** Change password, send email verification, manage active sessions (`Revoke` / `Logout All`), toggle optional marketing consent, and submit verified account deletion requests.
