# EducareUs — Enterprise Database Design

## 1. Architectural Principles

The EducareUs Phase 2 database schema models the entire Indian post-Class 10 education, examination, admission, scholarship, and career ecosystem inside a normalized PostgreSQL 18 relational schema managed by Prisma ORM (`7.10.1` + `@prisma/adapter-pg`).

Key design decisions:

1. **Dynamic Reference Entities over Hardcoded Enums:** Educational classifications (education levels, streams, disciplines, institution types, ownerships, study/learning modes, exam categories, admission methods, quotas, reservation categories) are stored in database-managed reference tables rather than Prisma enums. New domains, boards, degrees, and pathways can be introduced without schema changes or code deployments.
2. **Technical Enums Only:** Prisma enums are strictly limited to internal operational workflows (`PublicationStatus`, `VerificationStatus`, `CompletenessStatus`, `BatchStatus`, `RowProcessingStatus`, `CorrectionStatus`).
3. **Master Programme vs Institution Offering Separation:** `Programme` defines canonical national/academic programme definitions (e.g., `B.Tech Computer Science and Engineering`), whereas `ProgrammeOffering` binds a `Programme` to a specific `EducationalInstitution`, `InstitutionCampus`, `AcademicSession`, `StudyMode`, `LearningMode`, intake, approvals, fee structures, and cutoffs.
4. **Decoupled Governance Attributes:** On `EducationalInstitution`, `InstitutionOwnership` (Central Govt, State Govt, Aided, Private Unaided, PPP), `universityStatus` (Affiliated, Constituent, Deemed, Private University, State Public, Central), `autonomyStatus` (Autonomous vs Non-Autonomous), `isInstituteOfNationalImportance`, `isOpenEducation`, and `isOnlineEducation` are modeled independently rather than forced into a single mutually exclusive field.
5. **Historical Preservation:** `InstitutionAffiliation`, `InstitutionBoardAffiliation`, `InstitutionRecognition`, `InstitutionApproval`, `InstitutionAccreditation`, `InstitutionRanking`, `HistoricalCutoff`, and `SeatMatrix` preserve historical effective dates and academic session snapshots using `onDelete: Restrict`.
6. **Fixed-Precision Financial Modelling:** All monetary values (`FeeStructure`, `FeeComponent`, `HostelFee`, `ExaminationFee`, `Scholarship`, `FinancialAssistanceScheme`, `PlacementStatistics`, `InternshipOpportunity`) use `NUMERIC(14, 2)` (`@db.Decimal(14, 2)`) — never IEEE-754 floating-point types.
7. **Provenance & Controlled Deduplication:** `InstitutionIdentifier` enforces uniqueness across authoritative external codes (`AISHE_CODE`, `UDISE_CODE`, `AICTE_ID`, `NMC_ID`, `UGC_ID`, etc.) rather than relying on institution names alone. `SourceRecordIdentifier` tracks multi-source attribution across `DataSource`, `SourceDataset`, and `ImportBatch`.

---

## 2. Schema Domain Groups (114 Models Total)

| Domain Group | Model Count | Core Purpose |
| :--- | :---: | :--- |
| **1. Technical & Shared Academic Context** | 6 | `SystemSetting` (Phase 1), `AcademicSession`, `CreditSystem`, `StudyMode`, `LearningMode`, `ProgrammeDuration` |
| **2. All-India Geography Hierarchy** | 8 | `Country`, `StateUnionTerritory`, `District`, `SubDistrict`, `City`, `Town`, `Village`, `PostalArea` |
| **3. Classification, Pathways & Programmes** | 18 | `EducationLevel` through `HigherEducationPathway` |
| **4. Institutions, Governance & Offerings** | 22 | `InstitutionType`, `University`, `EducationalInstitution`, `InstitutionCampus`, `ProgrammeOffering`, regulatory/board/accreditation history |
| **5. Examinations** | 16 | `ExaminationCategory`, `ExaminationAuthority`, `Examination`, sessions, schedules, patterns, syllabi, fees, programme/institution mappings |
| **6. Admissions & Counselling** | 14 | `AdmissionAuthority`, `AdmissionCycle`, `CounsellingScheme`, `CounsellingRound`, quotas, reservations, domicile rules, `SeatMatrix`, `HistoricalCutoff` |
| **7. Fees & Scholarships** | 10 | `FeeCategory`, `FeeStructure`, `FeeComponent`, `HostelFee`, `ScholarshipProvider`, `Scholarship`, eligibility, schedules, assistance schemes |
| **8. Career, Skills & Placements** | 10 | `CareerCategory`, `CareerRole`, `CareerPathway`, `Skill`, `ProfessionalCertification`, `PlacementStatistics`, `PlacementRecruiter`, `InternshipOpportunity` |
| **9. Provenance & Bulk Ingestion** | 10 | `DataSource`, `SourceDataset`, `SourceRecordIdentifier`, `DataVerification`, `DataVersion`, `ImportBatch`, `ImportFile`, `ImportRow`, `ImportError`, `DataCorrection` |
| **Total** | **114** | Full relational coverage without hardcoded single-stream assumptions |

---

## 3. Data Population Scope Disclaimer

Having 114 relational models in PostgreSQL **does not mean** nationwide colleges, courses, examinations, or cutoffs are populated yet. In Phase 2, only foundational reference lookups (India, 28 States, 8 Union Territories, education levels, streams, institution types/ownerships, study/learning modes, exam/admission/fee classifications, and 24 official data source / regulatory authority registry entries) are seeded. Official institutional and examination datasets will be ingested in subsequent verified ingestion phases.

---

## 4. Phase 3 Extension: Authentication, RBAC, Students, Consent & Audit (+35 Models → 149 Total)

Phase 3 added **35 relational models** (`76` indexes, `86` foreign keys in migration `20261211090229_phase3_authentication_student_admin`) and **11 technical workflow enums** (`AccountStatus`, `SessionStatus`, `TokenStatus`, `SecurityEventSeverity`, `DeletionRequestStatus`, `AuditOutcome`, `ConsentType`, `StudentExamQualificationStatus`, `AcademicRecordStatus`, `GradingScaleType`, `ProfileCompletionLevel`; total `17` enums), bringing the PostgreSQL schema to **149 models**:

| Phase 3 Domain Group | Model Count | Core Models |
| :--- | :---: | :--- |
| **RBAC & Identity** | 4 | `Role` (`STUDENT`, `ADMIN` only), `Permission`, `RolePermission`, `User` |
| **Profiles & Student Records** | 6 | `UserProfile`, `AdminProfile`, `StudentProfile`, `StudentEducationHistory`, `StudentEducationPreference`, `StudentExaminationRecord` |
| **Student Relational Preference Mappings** | 14 | `StudentPreferredStream`, `StudentPreferredDiscipline`, `StudentPreferredProgramme`, `StudentPreferredQualification`, `StudentPreferredBranch`, `StudentPreferredSpecialisation`, `StudentPreferredState`, `StudentPreferredDistrict`, `StudentPreferredCity`, `StudentPreferredInstitution`, `StudentPreferredInstitutionType`, `StudentPreferredOwnership`, `StudentPreferredStudyMode`, `StudentPreferredAdmissionMethod` |
| **Sessions & Credentials** | 4 | `UserSession`, `RefreshToken`, `EmailVerification`, `PasswordResetRequest` |
| **Security, Preferences, Consent & Audit** | 7 | `LoginAttempt`, `UserSecurityEvent`, `UserPreference`, `ConsentPolicyVersion`, `UserConsent`, `AuditLog`, `AccountDeletionRequest` |
| **Combined Total (Phase 1–3)** | **149** | Zero modifications or resets to Phase 1/2 tables |

Temporary OTP hashes, resend cooldowns, TOTP replay counters, and session revocation caches reside in Redis with strict TTL expiration rather than PostgreSQL.
