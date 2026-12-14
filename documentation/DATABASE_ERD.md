# EducareUs — Entity Relationship Diagrams (ERD)

## 1. High-Level Domain Architecture

```mermaid
flowchart LR
    GEO["Geography Hierarchy (Country to PostalArea)"] --> INST["EducationalInstitution & Campuses"]
    TAX["Taxonomy (Levels, Streams, Disciplines, Branches)"] --> PROG["Programme Master"]
    INST --> OFF["ProgrammeOffering (Per Session/Mode)"]
    PROG --> OFF
    EXAM["Examinations & Sessions"] --> OFF
    EXAM --> PROG
    ADM["AdmissionCycles, Quotas & SeatMatrix"] --> OFF
    OFF --> FEE["FeeStructures & HostelFees"]
    OFF --> CUTOFF["HistoricalCutoffs & Placements"]
    PROV["DataSource, ImportBatch & Provenance"] --> INST
    PROV --> PROG
    PROV --> EXAM
```

---

## 2. Geography Hierarchy ERD

```mermaid
erDiagram
    Country ||--o{ StateUnionTerritory : contains
    StateUnionTerritory ||--o{ District : contains
    District ||--o{ SubDistrict : contains
    District ||--o{ City : contains
    District ||--o{ Town : contains
    District ||--o{ Village : contains
    SubDistrict ||--o{ City : locates
    SubDistrict ||--o{ Town : locates
    SubDistrict ||--o{ Village : locates
    District ||--o{ PostalArea : serves
    City ||--o{ PostalArea : maps_to
    Town ||--o{ PostalArea : maps_to
    Village ||--o{ PostalArea : maps_to
```

---

## 3. Classification, Pathways & Programmes ERD

```mermaid
erDiagram
    EducationLevel ||--o{ EducationLevel : parent_child
    EducationLevel ||--o{ Qualification : defines_level
    QualificationCategory ||--o{ Qualification : categorises
    DegreeType ||--o{ Qualification : specifies
    Stream ||--o{ DisciplineStreamMapping : groups
    Discipline ||--o{ DisciplineStreamMapping : cross_maps
    Discipline ||--o{ SubDiscipline : subdivides
    Discipline ||--o{ Branch : contains
    Branch ||--o{ Specialisation : specialises
    EducationLevel ||--o{ Programme : level_of
    Qualification ||--o{ Programme : awards
    Stream ||--o{ Programme : primary_stream
    Discipline ||--o{ Programme : domain_of
    Branch ||--o{ Programme : branch_of
    Specialisation ||--o{ Programme : focus_of
    Programme ||--o{ ProgrammeSubject : includes
    Subject ||--o{ ProgrammeSubject : taught_in
    Programme ||--o{ ProgrammeEligibility : requires
    EntryQualificationLevel ||--o{ ProgrammeEligibility : entry_criterion
    Programme ||--o{ HigherEducationPathway : progresses
```

---

## 4. Institutions, Governance & Programme Offerings ERD

```mermaid
erDiagram
    InstitutionType ||--o{ EducationalInstitution : classifies
    InstitutionOwnership ||--o{ EducationalInstitution : governs_ownership
    University ||--o{ EducationalInstitution : parent_university
    EducationalInstitution ||--o{ InstitutionIdentifier : identified_by
    EducationalInstitution ||--o{ InstitutionCampus : operates
    InstitutionCampus ||--o{ InstitutionDepartment : houses
    EducationalInstitution ||--o{ InstitutionAddress : located_at
    EducationalInstitution ||--o{ InstitutionContact : contacted_via
    EducationalInstitution ||--o{ InstitutionAffiliation : affiliated_to
    University ||--o{ InstitutionAffiliation : affiliates
    EducationalInstitution ||--o{ InstitutionBoardAffiliation : board_linked
    EducationBoard ||--o{ InstitutionBoardAffiliation : governs
    EducationalInstitution ||--o{ InstitutionRecognition : recognised_by
    RegulatoryAuthority ||--o{ InstitutionRecognition : grants
    EducationalInstitution ||--o{ InstitutionApproval : approved_by
    RegulatoryAuthority ||--o{ InstitutionApproval : issues
    EducationalInstitution ||--o{ InstitutionAccreditation : accredited
    EducationalInstitution ||--o{ InstitutionRanking : ranked
    EducationalInstitution ||--o{ ProgrammeOffering : offers
    InstitutionCampus ||--o{ ProgrammeOffering : hosted_at
    Programme ||--o{ ProgrammeOffering : instantiated_as
    AcademicSession ||--o{ ProgrammeOffering : offered_in
    StudyMode ||--o{ ProgrammeOffering : studied_via
    LearningMode ||--o{ ProgrammeOffering : delivered_via
    ProgrammeOffering ||--o{ ProgrammeApproval : seat_approved
```

---

## 5. Examinations & Admissions ERD

```mermaid
erDiagram
    ExaminationCategory ||--o{ Examination : categorises
    ExaminationAuthority ||--o{ Examination : conducts
    Examination ||--o{ ExaminationSession : scheduled_in
    AcademicSession ||--o{ ExaminationSession : cycle
    ExaminationSession ||--o{ ExaminationSchedule : timelines
    ExaminationSession ||--o{ ExaminationFee : fee_slabs
    Examination ||--o{ ExaminationProgrammeMapping : qualifies_for
    Programme ||--o{ ExaminationProgrammeMapping : accepts
    Examination ||--o{ ExaminationInstitutionMapping : accepted_by
    ProgrammeOffering ||--o{ ExaminationInstitutionMapping : requires
    AdmissionAuthority ||--o{ AdmissionCycle : manages
    AdmissionCycle ||--o{ CounsellingScheme : runs
    CounsellingScheme ||--o{ CounsellingRound : divides_into
    AdmissionCycle ||--o{ SeatMatrix : allocates
    ProgrammeOffering ||--o{ SeatMatrix : seats_for
    SeatMatrix ||--o{ SeatAvailability : splits_by_quota
    AdmissionQuota ||--o{ SeatAvailability : quota
    ReservationCategory ||--o{ SeatAvailability : category
    ProgrammeOffering ||--o{ HistoricalCutoff : cutoff_history
    CounsellingRound ||--o{ HistoricalCutoff : round_cutoff
```

---

## 6. Fees, Scholarships, Careers & Provenance ERD

```mermaid
erDiagram
    ProgrammeOffering ||--o{ FeeStructure : priced_by
    FeeStructure ||--o{ FeeComponent : itemised_by
    FeeCategory ||--o{ FeeComponent : classifies
    ScholarshipProvider ||--o{ Scholarship : sponsors
    Scholarship ||--o{ ScholarshipEligibility : rules
    Scholarship ||--o{ ScholarshipProgrammeMapping : covers
    Programme ||--o{ ProgrammeCareerMapping : leads_to
    CareerRole ||--o{ ProgrammeCareerMapping : target_role
    EducationalInstitution ||--o{ PlacementStatistics : reports
    PlacementStatistics ||--o{ PlacementRecruiter : recruiters
    DataSource ||--o{ SourceDataset : publishes
    DataSource ||--o{ ImportBatch : ingests
    ImportBatch ||--o{ ImportFile : contains
    ImportBatch ||--o{ ImportRow : stages
    ImportRow ||--o{ ImportError : logs
    DataSource ||--o{ SourceRecordIdentifier : attributes
```

---

## 7. Phase 3 Authentication, RBAC, Students, Consent & Audit ERD

```mermaid
erDiagram
    Role ||--o{ User : assigns
    Role ||--o{ RolePermission : grants
    Permission ||--o{ RolePermission : linked_to
    User ||--o| UserProfile : has_base
    User ||--o| StudentProfile : has_student
    User ||--o| AdminProfile : has_admin
    User ||--o| UserPreference : settings
    User ||--o{ UserSession : opens
    UserSession ||--o{ RefreshToken : issues
    User ||--o{ RefreshToken : owns
    User ||--o{ EmailVerification : requests
    User ||--o{ PasswordResetRequest : requests
    User ||--o{ LoginAttempt : logs
    User ||--o{ UserSecurityEvent : records
    User ||--o{ UserConsent : accepts
    ConsentPolicyVersion ||--o{ UserConsent : policy_version
    User ||--o{ AuditLog : performs
    User ||--o{ AccountDeletionRequest : submits
    StudentProfile ||--o{ StudentEducationHistory : records
    StudentProfile ||--o| StudentEducationPreference : configures
    StudentProfile ||--o{ StudentExaminationRecord : tracks
    StudentEducationPreference ||--o{ StudentPreferredStream : streams
    StudentEducationPreference ||--o{ StudentPreferredState : states
    StudentEducationPreference ||--o{ StudentPreferredProgramme : programmes
    StudentEducationPreference ||--o{ StudentPreferredStudyMode : study_modes
```
