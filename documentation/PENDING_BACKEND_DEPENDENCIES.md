# EducareUs — Pending Backend Dependencies (Phase 5+)

The following frontend sections are implemented as clean, honest route templates or upcoming banners (`UnavailableFeatureBanner`) and await Phase 5 backend APIs + official dataset ingestion:

1. **Public Geography & Taxonomy Lookups:** Public endpoints for `States`, `Districts`, `Cities`, `EducationLevels`, `Streams`, `Qualifications`, `Branches`, and `Examinations` (used for dropdowns on `/student/profile`, `/student/education`, `/student/preferences`, and public filter sidebars).
2. **Institution & University Directories:** Public search, filtering, and detail endpoints for `/colleges`, `/universities`, and `/compare`.
3. **Course & Stream Directories:** Public programme discovery endpoints for `/courses` and `/streams/[slug]`.
4. **Examination & Calendar Directories:** Public verified examination schedules and cutoffs for `/exams`, `/exam-calendar`, and `/predictors`.
5. **Careers, Scholarships & Updates:** Public endpoints for `/careers`, `/scholarships`, and `/updates`.
6. **External Messaging & Legal Blockers:** Live MSG91/DLT SMS credentials, live SMTP credentials, and DPDPA minor (<18) parental consent workflows remain external/legal prerequisites prior to public production launch.
