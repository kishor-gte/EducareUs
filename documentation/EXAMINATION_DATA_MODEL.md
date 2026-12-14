# EducareUs — Examination Data Model

## Scope & Purpose Separation

The examination schema strictly separates examination **purposes** (`exam_purpose`) and **categories** (`ExaminationCategory`) so admission counselling, board verification, professional licensing, and government recruitment exams coexist cleanly without polluting college admission lookups:

- **Board Examinations:** CBSE, CISCE, NIOS, and State Boards (`BOARD_EXAM`)
- **Educational Admission Entrances:** National (`NATIONAL_ENTRANCE` — e.g., JEE Main/Advanced, NEET UG/PG, CUET, CLAT, GATE, CAT, NATA, UCEED), State (`STATE_ENTRANCE` — e.g., KCET, MHT-CET, WBJEE, EAPCET), University (`UNIVERSITY_ENTRANCE` — e.g., VITEEE, BITSAT)
- **Professional Qualification Exams:** `PROFESSIONAL_QUALIFICATION_EXAM` (e.g., ICAI CA, ICSI CS, ICMAI CMA)
- **Scholarship & Fellowship Exams:** `SCHOLARSHIP_EXAM`
- **Employment, Government & Competitive Exams:** `GOVERNMENT_COMPETITIVE`, `BANKING_EXAM`, `RAILWAY_EXAM`, `DEFENCE_EXAM`, `CIVIL_SERVICES_EXAM`, `TEACHING_ELIGIBILITY_EXAM`, `RESEARCH_ELIGIBILITY_EXAM`, `SKILL_CERTIFICATION_EXAM`

---

## Core Examination Models (16 Models)

| Model | Purpose |
| :--- | :--- |
| `ExaminationCategory` | Database-managed exam classification (14 categories seeded) |
| `ExaminationAuthority` | Conducting body (NTA, NBEMS, UPSC, SSC, State CET Cells, Universities) with national/state scope |
| `ExaminationScoreType` | Marks, Percentage, Percentile, CGPA, Grade |
| `ExaminationRankType` | All India Rank, Category Rank, State Merit Rank, Institute Merit Rank |
| `Examination` | Canonical examination master record with `exam_purpose`, `scope_level`, publication/verification status |
| `ExaminationSession` | Academic-year and attempt-specific exam instance (e.g., Session 1 / Session 2) |
| `ExaminationSchedule` | Dynamic event timeline rows (Registration, Correction, Admit Card, Exam Date, Answer Key) — never hardcoded annually |
| `ExaminationEligibility` | Qualification, stream, age, attempts, percentage, and domicile summary |
| `ExaminationPattern` | Paper-wise mode (CBT/Pen-Paper), duration, marks, negative marking, and languages |
| `ExaminationSubject` | Subject weightage and mandatory status per exam/paper |
| `ExaminationSyllabus` | Session-aware official syllabus metadata and official document URL |
| `ExaminationApplication` | Application mode, portal URL, and correction window notes |
| `ExaminationFee` | Fixed-precision `NUMERIC(14,2)` fee amounts per `ReservationCategory` / applicant group |
| `ExaminationProgrammeMapping` | Maps examinations to eligible `Programme` master records |
| `ExaminationInstitutionMapping` | Maps examinations to specific `EducationalInstitution` / `ProgrammeOffering` per `AcademicSession` |
| `ExaminationResultSchedule` | Result type, expected/declared timestamps, and official result portal URL |
