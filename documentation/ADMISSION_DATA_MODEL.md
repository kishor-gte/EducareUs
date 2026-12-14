# EducareUs — Admission & Counselling Data Model

## India-Wide Counselling Complexity

Admissions across India vary significantly by state, regulator, institution type, and academic year. A single programme offering can accept multiple admission authorities, quotas, domicile rules, and multi-round counselling schedules. The schema explicitly avoids assuming uniform reservation or counselling mechanics nationwide.

---

## Core Admission Models (14 Models)

| Model | Purpose |
| :--- | :--- |
| `AdmissionAuthority` | Counselling/admission body (e.g., MCC, JoSAA/CSAB, State CET/DTE/AYUSH authorities, Institutional committees) |
| `AdmissionMethod` | Admission mechanism (`ENTRANCE_EXAM_RANK`, `QUALIFYING_MARKS_MERIT`, `DIRECT_ADMISSION`, `LATERAL_ENTRY`, `INTERVIEW_PORTFOLIO`, `TRADE_COUNSELLING`) |
| `AdmissionCycle` | Academic-session + authority + optional state admission cycle (`academic_session_id`, `authority_id`, `state_id`) |
| `CounsellingScheme` | Specific counselling scheme within a cycle (e.g., AIQ 15%, State 85%, Institutional Stray) |
| `CounsellingRound` | Sequential numbered rounds (`round_number`, `round_name`, `round_type`, `start_date`, `end_date`) |
| `AdmissionQuota` | National, state, home-state, other-state, institutional, NRI, EWS/TFW supernumerary quotas |
| `ReservationCategory` | Central (`GEN`, `OBC_NCL`, `SC`, `ST`, `EWS`, `PWD`) and state-specific reservation categories (`state_id` optional) |
| `EligibilityRule` | Cycle/offering/programme-specific percentage and qualification eligibility criteria |
| `DomicileRule` | State and quota-specific domicile & residency-year rules |
| `SeatMatrix` | Approved intake snapshot per `AdmissionCycle`, `ProgrammeOffering`, and `AcademicSession` |
| `SeatAvailability` | Breakdown of total, available, and filled seats by `CounsellingRound`, `AdmissionQuota`, and `ReservationCategory` |
| `HistoricalCutoff` | Preserved rank/score/percentage cutoffs (`opening_rank`, `closing_rank`, `opening_score`, `closing_score`, `cutoff_percentage`) per offering, session, exam, round, quota, and category |
| `AdmissionSchedule` | Round-level registration, choice filling, allotment, and reporting event dates |
| `AdmissionDocumentRequirement` | Required verification documents per cycle or programme offering |
