# EducareUs — Student Academic History & Examination Records

## 1. Universal Pathway Support (After Class 10 Onwards)

`StudentEducationHistory` supports every Indian educational pathway without forcing Class 12 or graduation prerequisites:
- **Class 10 / Secondary:** Board (`educationBoardId` or `customBoardName`), School (`institutionId` or `customInstitutionName`), passing year, marks/CGPA/grade.
- **Class 11–12 / PUC:** Stream (`streamId`), `subjectCombinationId`, Board, Junior/PUC College, marks/CGPA.
- **ITI & Vocational Trades:** `tradeOrCourseName`, ITI/Training centre (`institutionId` or `customInstitutionName`), completion status (`IN_PROGRESS`, `COMPLETED`, `DISCONTINUED`).
- **Polytechnic & Diploma:** `qualificationId`, `programmeId`, `branchId`, Polytechnic institution, duration/years.
- **Undergraduate, Postgraduate & Doctoral:** `universityId` or `customUniversityName`, `disciplineId`, `specialisationId`, `academicSessionId`, grading scale.

Master entities (`institutionId`, `educationBoardId`, `universityId`, `examinationId`) validate against PostgreSQL Phase 2 tables whenever IDs are provided, while `customInstitutionName`, `customBoardName`, `customUniversityName`, and `customExaminationName` ensure students are never blocked while nationwide official datasets are still being ingested.

---

## 2. Marks Validation by Grading Scale (`GradingScaleType`)

- `PERCENTAGE`: `percentage` must be in `0..100`
- `CGPA_10`: `cgpa` must be in `0..10`
- `CGPA_4`: `cgpa` must be in `0..4`
- `LETTER_GRADE` / `PASS_FAIL`: `grade` string accepted

---

## 3. Student Examination Records (`/api/v1/students/me/examinations`)

`StudentExaminationRecord` stores multiple examination attempts across any dynamically defined examination (`examinationId` or `customExaminationName`), `examinationCategoryId`, `examinationSessionId`, `academicYear`, `score`, `maxScore` (validated `score <= maxScore`), `scoreTypeId`, `percentile` (`0..100`), `rank`, `rankTypeId` (distinguishing All India Rank, State Rank, Category Rank via Phase 2 `ExaminationRankType`), `qualificationStatus` (`APPEARED`, `QUALIFIED`, `NOT_QUALIFIED`, `RESULT_AWAITED`, `ABSENT`), `attemptNumber`, and `examDate`.

Examination names are **never hardcoded** in application code or DTO enums.
