# EducareUs — Student Profile & Dynamic Completion Model

## 1. Relational Reuse of Phase 2 Architecture

`StudentProfile` (`student_profiles`) directly references Phase 2 geographical and academic master tables — creating zero duplicate lookup tables:
- Geography: `Country`, `StateUnionTerritory` (residential `stateId` & `domicileStateId`), `District`, `City`, `SubDistrict`, `Town`, `Village`, `PostalArea`.
- Academic classification: `EducationLevel`, `Qualification`, `Stream`.
- Related student modules:
  - `StudentEducationHistory` (`student_education_histories`)
  - `StudentEducationPreference` (`student_education_preferences` + 11 relational junction tables)
  - `StudentExaminationRecord` (`student_examination_records`)

---

## 2. Relational Preference Mappings (`PUT /api/v1/students/me/preferences`)

Student preferences avoid unvalidated JSON blobs and map directly via join tables (`student_preferred_*`) to Phase 2 models:
- Streams (`preferredStreamIds`)
- Disciplines (`preferredDisciplineIds`)
- Programmes (`preferredProgrammeIds`)
- Qualifications (`preferredQualificationIds`)
- Branches (`preferredBranchIds`)
- Specialisations (`preferredSpecialisationIds`)
- States (`preferredStateIds`), Districts (`preferredDistrictIds`), Cities (`preferredCityIds`)
- Institutions (`preferredInstitutionIds`), Institution Types (`preferredInstitutionTypeIds`), Ownership Types (`preferredOwnershipIds`)
- Study Modes (`preferredStudyModeIds`), Admission Methods (`preferredAdmissionMethodIds`)
- Plus `desiredEducationLevelId`, `minAnnualBudget`, `maxAnnualBudget` (validated `min <= max`), `scholarshipInterest`, and `hostelRequired`.

---

## 3. Pathway-Aware Profile Completion Engine (`GET /api/v1/students/me/profile-completion`)

`StudentsService.recalculateProfileCompletion()` dynamically computes:
- `completionPercentage` (0–100)
- `completionStatus` (`INCOMPLETE`, `BASIC`, `INTERMEDIATE`, `COMPLETE`)
- `completedSections` and `pendingSections`
- `recommendedNextAction`

Evaluated sections adapt to the student's `currentEducationLevelId`:
1. Account mobile verification (`mobileVerifiedAt != null`)
2. Basic personal information (`fullName` + `dateOfBirth` / `preferredLanguage`)
3. Location & domicile (`stateId` + `countryId`/`districtId`/`postalCode`)
4. Current education level (`currentEducationLevelId` / `currentStreamId` / `highestQualificationId`)
5. Academic history (at least one `StudentEducationHistory` row — a Class 10 student is never required to provide undergraduate history)
6. Educational preferences (`StudentEducationPreference` configured)
7. Examination records (contributes bonus/completion when `StudentExaminationRecord` rows exist, without penalising pre-exam students where examinations are not yet taken)
