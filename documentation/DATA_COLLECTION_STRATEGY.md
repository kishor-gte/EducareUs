# EducareUs — Data Collection & Ingestion Strategy

## Core Governance Rules

1. **Official Sources First:** All production institution, course, seat, fee, exam, and scholarship records must originate from verified official portals, open government datasets, official APIs, or officially published PDFs/CSVs — never unrestricted scraping.
2. **Authoritative Identifier Matching:** Deduplication relies on `InstitutionIdentifier` (`AISHE_CODE`, `UDISE_CODE`, `AICTE_ID`, `NMC_ID`, `DGT_MIS_CODE`, `UGC_ID`) and `SourceRecordIdentifier` rather than fuzzy institution name equality alone.
3. **Streaming & Chunked Ingestion:** Bulk ingestion uses `ImportBatch` -> `ImportFile` -> `ImportRow` + `ImportError` backed by BullMQ workers (Phase 3+). Files are streamed row-by-row with SHA-256 payload hashing (`raw_payload_hash`) to prevent loading entire nationwide files into memory and to enable idempotent re-runs.
4. **Publication & Verification Gate:** Newly ingested records default to `VerificationStatus.UNVERIFIED` and `PublicationStatus.DRAFT`, transitioning to `VERIFIED` and `PUBLISHED` only after validation rules and provenance checks pass (`DataVerification`, `DataVersion`).

---

## Phased Ingestion Pipeline

```mermaid
flowchart TD
    SRC["Verified Official Dataset (CSV / JSON / Official API)"] --> REG["Register SourceDataset & SHA-256 Checksum"]
    REG --> BATCH["Create ImportBatch (QUEUED) & ImportFile"]
    BATCH --> STREAM["Stream Rows via BullMQ Worker into ImportRow"]
    STREAM --> VALIDATE["Validate Schema, Geography & Authoritative IDs"]
    VALIDATE -->|Error| ERR["Log ImportError & Mark Row FAILED"]
    VALIDATE -->|Valid| MATCH["Match Existing Record via InstitutionIdentifier / SourceRecordIdentifier"]
    MATCH --> UPSERT["Upsert Domain Entities in Transaction & Record DataVersion"]
    UPSERT --> VERIFY["Update VerificationStatus, CompletenessStatus & PublicationStatus"]
```
