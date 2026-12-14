# EducareUs — Data Dictionary (Core Model Inventory)

This dictionary documents all **114 Prisma models** implemented in `backend/prisma/schema.prisma`.

## 1. Technical Foundation & Academic Context (6 Models)
- **`SystemSetting` (`system_settings`)**: Key-value platform metadata preserved from Phase 1.
- **`AcademicSession` (`academic_sessions`)**: Academic year windows (`code`, `start_year`, `end_year`, `is_current`).
- **`CreditSystem` (`credit_systems`)**: Credit frameworks (`CBCS`, `NEP_2020_ABC`, `NSQF_CREDIT`, etc.).
- **`StudyMode` (`study_modes`)**: Pacing modes (`FULL_TIME`, `PART_TIME`, `WEEKEND`, `EVENING`, `MODULAR`).
- **`LearningMode` (`learning_modes`)**: Delivery modes (`ON_CAMPUS`, `DISTANCE`, `ONLINE`, `HYBRID`, `APPRENTICESHIP_DUAL`).
- **`ProgrammeDuration` (`programme_durations`)**: Normalized durations (`years`, `months`, `semesters`, `min_years`, `max_years`).

## 2. Geography Hierarchy (8 Models)
- **`Country` (`countries`)**: ISO 3166-1 country records with phone/currency codes and alternate names.
- **`StateUnionTerritory` (`states_and_uts`)**: States and Union Territories with LGD/Census codes, `is_union_territory` flag, and capital.
- **`District` (`districts`)**: Administrative districts linked to `StateUnionTerritory` with LGD/Census codes.
- **`SubDistrict` (`sub_districts`)**: Taluks / Tehsils / Mandals / Blocks linked to `District`.
- **`City` (`cities`)**: Urban cities linked to `District` and optional `SubDistrict`, with tier and coordinates.
- **`Town` (`towns`)**: Towns linked to `District` and optional `SubDistrict`.
- **`Village` (`villages`)**: Rural/semi-urban villages linked to `District` and optional `SubDistrict`.
- **`PostalArea` (`postal_areas`)**: India Post pincode and post office mappings linked to district/subdistrict/settlement.

## 3. Classification, Pathways & Programmes (18 Models)
- **`EducationLevel` (`education_levels`)**: Self-referencing education levels (`CLASS_10` through `POSTDOCTORAL`).
- **`EntryQualificationLevel` (`entry_qualification_levels`)**: Minimum entry criteria (`CLASS_10_PASS`, `DIPLOMA_3YR_PASS`, etc.).
- **`Stream` (`streams`)**: Academic/vocational streams (`ENGINEERING_TECHNOLOGY`, `MEDICAL_HEALTHCARE`, `VOCATIONAL_SKILL`, etc.).
- **`Discipline` (`disciplines`)**: Subject domains supporting `is_interdisciplinary`.
- **`DisciplineStreamMapping` (`discipline_stream_mappings`)**: Many-to-many stream membership for disciplines.
- **`SubDiscipline` (`sub_disciplines`)**: Sub-domains within a discipline.
- **`QualificationCategory` (`qualification_categories`)**: Broad credential classes (`TRADE_CERT`, `DIPLOMA`, `BACHELOR_DEGREE`, `PROFESSIONAL_CHARTER`).
- **`DegreeType` (`degree_types`)**: Specific degree types (`B.Tech`, `MBBS`, `LL.B`, `MBA`, etc.).
- **`Qualification` (`qualifications`)**: Recognised awardable qualification linking category, degree type, and level.
- **`Branch` (`branches`)**: Academic/engineering/trade branches under a discipline.
- **`Specialisation` (`specialisations`)**: Focused specialisations under an optional branch and discipline.
- **`Subject` (`subjects`)**: Canonical subjects (core, elective, language, vocational).
- **`SubjectCombination` (`subject_combinations`)**: Subject bundles (e.g., `PCM`, `PCB`, `PCMB`).
- **`SubjectCombinationItem` (`subject_combination_items`)**: Subjects inside a combination (`is_mandatory`).
- **`Programme` (`programmes`)**: Canonical master programme record with provenance and publication workflow.
- **`ProgrammeSubject` (`programme_subjects`)**: Curriculum subject mapping per semester with credits.
- **`ProgrammeEligibility` (`programme_eligibilities`)**: Explicit regular, lateral-entry, and alternative entry pathways.
- **`HigherEducationPathway` (`higher_education_pathways`)**: Directed progression links between levels and programmes.

## 4. Institutions, Governance & Offerings (22 Models)
- **`InstitutionType` (`institution_types`)**: Reference classification (PUC, ITI, Polytechnic, Medical, Engineering, Research, Open University, etc.).
- **`InstitutionOwnership` (`institution_ownerships`)**: Governance ownership (Central Govt, State Govt, Aided, Private Unaided, PPP, Trust/Society).
- **`University` (`universities`)**: Degree-awarding universities (`university_category`, `aishe_code`, `ugc_id`).
- **`EducationalInstitution` (`educational_institutions`)**: Institution master record decoupling ownership, `university_status`, `autonomy_status`, INI, open, and online flags.
- **`InstitutionIdentifier` (`institution_identifiers`)**: Globally unique `(identifier_type, identifier_value)` codes preventing duplicate institutions.
- **`InstitutionCampus` (`institution_campuses`)**: Physical/regional campuses with granular geography links and geo-coordinates.
- **`InstitutionDepartment` (`institution_departments`)**: Academic departments per institution/campus.
- **`InstitutionAddress` (`institution_addresses`)**: Typed physical/correspondence addresses.
- **`InstitutionContact` (`institution_contacts`)**: Public admission/registrar/helpline contacts.
- **`InstitutionWebsite` (`institution_websites`)**: Official main, admission, and placement URLs.
- **`InstitutionMedia` (`institution_media`)**: Verified institutional media assets.
- **`InstitutionFacility` (`institution_facilities`)**: Campus facilities (hostel, library, labs, hospital, workshop).
- **`InstitutionAffiliation` (`institution_affiliations`)**: Historical & current university affiliations (`effective_from`, `effective_to`, `is_current`).
- **`EducationBoard` (`education_boards`)**: National/State/International Class 10–12 boards.
- **`InstitutionBoardAffiliation` (`institution_board_affiliations`)**: School/PUC/Junior College board affiliations.
- **`RegulatoryAuthority` (`regulatory_authorities`)**: Statutory regulators (UGC, AICTE, NMC, PCI, BCI, DGT, NCVET, etc.).
- **`InstitutionRecognition` (`institution_recognitions`)**: Statutory recognition records (e.g., UGC 2(f)/12(B)).
- **`InstitutionApproval` (`institution_approvals`)**: Periodic regulator approvals and intake sanctions.
- **`InstitutionAccreditation` (`institution_accreditations`)**: NAAC/NBA/NABH accreditation cycles, grades, scores, and validity.
- **`InstitutionRanking` (`institution_rankings`)**: Year-wise rankings (e.g., NIRF) per category and agency.
- **`ProgrammeOffering` (`programme_offerings`)**: Institution + campus + programme + session + study/learning mode offering with intake and publication state.
- **`ProgrammeApproval` (`programme_approvals`)**: Offering-level regulatory seat approvals.

## 5. Examinations (16 Models)
- **`ExaminationCategory`**, **`ExaminationAuthority`**, **`ExaminationScoreType`**, **`ExaminationRankType`**, **`Examination`**, **`ExaminationSession`**, **`ExaminationSchedule`**, **`ExaminationEligibility`**, **`ExaminationPattern`**, **`ExaminationSubject`**, **`ExaminationSyllabus`**, **`ExaminationApplication`**, **`ExaminationFee`**, **`ExaminationProgrammeMapping`**, **`ExaminationInstitutionMapping`**, **`ExaminationResultSchedule`**.

## 6. Admissions & Counselling (14 Models)
- **`AdmissionAuthority`**, **`AdmissionMethod`**, **`AdmissionCycle`**, **`CounsellingScheme`**, **`CounsellingRound`**, **`AdmissionQuota`**, **`ReservationCategory`**, **`EligibilityRule`**, **`DomicileRule`**, **`SeatMatrix`**, **`SeatAvailability`**, **`HistoricalCutoff`**, **`AdmissionSchedule`**, **`AdmissionDocumentRequirement`**.

## 7. Fees & Scholarships (10 Models)
- **`FeeCategory`**, **`FeeStructure`**, **`FeeComponent`**, **`HostelFee`**, **`ScholarshipProvider`**, **`Scholarship`**, **`ScholarshipEligibility`**, **`ScholarshipApplicationSchedule`**, **`ScholarshipProgrammeMapping`**, **`FinancialAssistanceScheme`**.

## 8. Career, Skills & Placements (10 Models)
- **`CareerCategory`**, **`CareerRole`**, **`CareerPathway`**, **`ProgrammeCareerMapping`**, **`Skill`**, **`ProgrammeSkillMapping`**, **`ProfessionalCertification`**, **`PlacementStatistics`**, **`PlacementRecruiter`**, **`InternshipOpportunity`**.

## 9. Provenance & Bulk Ingestion (10 Models)
- **`DataSource`**, **`SourceDataset`**, **`SourceRecordIdentifier`**, **`DataVerification`**, **`DataVersion`**, **`ImportBatch`**, **`ImportFile`**, **`ImportRow`**, **`ImportError`**, **`DataCorrection`**.

## 10. Phase 3: Authentication, RBAC, Students, Consent & Audit (35 Models)
- **`Role`**, **`Permission`**, **`RolePermission`**: Database-managed roles (`STUDENT` and `ADMIN` only) and permission grants (`42` seeded permissions).
- **`User`**, **`UserProfile`**, **`StudentProfile`**, **`AdminProfile`**, **`UserPreference`**: Core account identity, Argon2id password & AES-GCM MFA storage, profile metadata, student geography/education level completion state, admin details, and notification/language preferences.
- **`StudentEducationHistory`**, **`StudentExaminationRecord`**: Multi-pathway academic history (Class 10 through Doctoral/ITI/Polytechnic) and examination attempts linked to Phase 2 masters with custom name fallbacks.
- **`StudentEducationPreference`** & 14 relational preference mappings (**`StudentPreferredStream`**, **`StudentPreferredDiscipline`**, **`StudentPreferredProgramme`**, **`StudentPreferredQualification`**, **`StudentPreferredBranch`**, **`StudentPreferredSpecialisation`**, **`StudentPreferredState`**, **`StudentPreferredDistrict`**, **`StudentPreferredCity`**, **`StudentPreferredInstitution`**, **`StudentPreferredInstitutionType`**, **`StudentPreferredOwnership`**, **`StudentPreferredStudyMode`**, **`StudentPreferredAdmissionMethod`**).
- **`UserSession`**, **`RefreshToken`**, **`EmailVerification`**, **`PasswordResetRequest`**: Multi-device sessions, SHA-256 refresh token families with reuse detection, and single-use verification/reset tokens.
- **`LoginAttempt`**, **`UserSecurityEvent`**, **`AuditLog`**, **`ConsentPolicyVersion`**, **`UserConsent`**, **`AccountDeletionRequest`**: Security telemetry, tamper-resistant audit logs, versioned consent acceptance/withdrawal, and controlled deletion/anonymisation lifecycle.
