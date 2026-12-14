# EducareUs — Database Index & Constraint Strategy

## 1. Uniqueness & Deduplication Constraints

| Model | Unique Constraint | Purpose |
| :--- | :--- | :--- |
| `InstitutionIdentifier` | `@@unique([identifierType, identifierValue])` | Prevents duplicate institutions across national registries using authoritative IDs (`AISHE_CODE`, `UDISE_CODE`, etc.). |
| `SourceRecordIdentifier` | `@@unique([dataSourceId, entityType, externalIdentifier])` | Guarantees idempotent external-source-to-internal-entity mapping across incremental syncs. |
| `ProgrammeOffering` | `@@unique([institutionId, campusId, programmeId, academicSessionId, studyModeId, learningModeId])` | Prevents duplicate session/mode offerings at a campus while enabling multi-year and multi-mode offerings. |
| `StateUnionTerritory` | `@@unique([countryId, code])`, `@@unique([countryId, name])`, `@unique lgdCode`, `@unique censusCode` | Ensures clean state/UT resolution by ISO, LGD, or Census identifiers. |
| `PostalArea` | `@@unique([pincode, postOffice, districtId])` | Supports shared pincodes across post offices cleanly. |
| `FeeStructure` | `@@unique([offeringId, academicSessionId, quotaId, reservationCategoryId])` | Separates fee slabs by session, quota, and reservation category. |
| `SeatMatrix` | `@@unique([admissionCycleId, offeringId, academicSessionId])` | One approved seat matrix per admission cycle, offering, and year. |
| `ImportRow` | `@@unique([importBatchId, rowNumber])` | Ensures deterministic row-level checkpointing and idempotent retry processing. |

---

## 2. Nationwide Search & Filtering Indexes

- **Geography Search:** `districts(state_id)`, `districts(name)`, `cities(district_id)`, `cities(name)`, `postal_areas(pincode)`, `postal_areas(district_id)`.
- **Institution Discovery:** `educational_institutions(state_id, district_id)`, `educational_institutions(institution_type_id, ownership_id)`, `educational_institutions(university_status, autonomy_status)`, `educational_institutions(publication_status, verification_status, is_active)`, `educational_institutions(canonical_name)`.
- **Programme Discovery:** `programmes(education_level_id, stream_id, discipline_id)`, `programmes(qualification_id, branch_id, specialisation_id)`, `programmes(publication_status, is_active)`.
- **Offering & Fee Filtering:** `programme_offerings(programme_id, academic_session_id, is_active)`, `programme_offerings(institution_id, academic_session_id)`, `fee_structures(offering_id, academic_session_id)`.
- **Cutoff & Rank Lookups:** `historical_cutoffs(offering_id, academic_session_id, quota_id, reservation_category_id)`, `historical_cutoffs(examination_id, academic_session_id)`, `historical_cutoffs(closing_rank)`.
- **Examination Discovery:** `examinations(category_id, exam_purpose)`, `examinations(scope_level, state_id)`, `examinations(publication_status, is_active)`.
- **Provenance & Batch Monitoring:** `source_record_identifiers(entity_type, entity_id)`, `import_batches(data_source_id, status)`, `import_rows(import_batch_id, status)`.

---

## 3. Referential Integrity & Delete Policies

- **`onDelete: Restrict`** is enforced on all core geography, taxonomy, master programme, institution, university, authority, session, quota, reservation, and provenance references so historical cutoffs, approvals, and affiliations cannot be silently orphaned or wiped.
- **`onDelete: Cascade`** is strictly limited to owned child composition tables (`SubjectCombinationItem`, `ProgrammeSubject`, `ProgrammeEligibility`, `InstitutionIdentifier`, `InstitutionCampus`, `InstitutionAddress`, `InstitutionContact`, `InstitutionWebsite`, `InstitutionMedia`, `InstitutionFacility`, `FeeComponent`, `ImportFile`, `ImportRow`, `ImportError`, etc.).
