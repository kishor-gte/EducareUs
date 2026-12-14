# EducareUs — Official Data Source Registry

## Registry Architecture

Every authoritative data provider is registered in `data_sources` (`DataSource`), its annual/regional releases in `source_datasets` (`SourceDataset`), and per-record provenance in `source_record_identifiers` (`SourceRecordIdentifier`). No single source covers all Indian institutions or programmes; multi-source cross-referencing is a first-class schema feature.

---

## Verified Official National Sources Seeded in Phase 2 (24 Sources)

| Code | Authority / Registry | Category | Official URL | Coverage Scope |
| :--- | :--- | :--- | :--- | :--- |
| `UDISE_PLUS` | Unified District Information System for Education Plus | `SCHOOL_REGISTRY` | https://udiseplus.gov.in | Secondary & Higher Secondary Schools (Class 11–12) |
| `AISHE` | All India Survey on Higher Education | `HIGHER_ED_REGISTRY` | https://aishe.gov.in | Universities, Colleges, Standalone Higher Ed Institutions |
| `UGC` | University Grants Commission | `REGULATOR` | https://www.ugc.gov.in | Universities, 2(f)/12(B), ODL/Online approvals |
| `AICTE` | All India Council for Technical Education | `REGULATOR` | https://www.aicte-india.org | Engineering, Polytechnic, MBA, MCA, Design, Hotel Mgmt |
| `NIRF` | National Institutional Ranking Framework | `RANKING` | https://www.nirfindia.org | Annual India rankings across 16+ categories |
| `NMC` | National Medical Commission | `REGULATOR` | https://www.nmc.org.in | Medical colleges, MBBS, MD/MS, DM/MCh seats |
| `MCC` | Medical Counselling Committee | `COUNSELLING` | https://mcc.nic.in | All India Quota (AIQ), Deemed, Central medical/dental counselling |
| `DCI` | Dental Council of India / National Dental Commission | `REGULATOR` | https://dciindia.gov.in | Dental colleges, BDS, MDS |
| `INC` | Indian Nursing Council | `REGULATOR` | https://www.indiannursingcouncil.org | Nursing institutions (ANM, GNM, B.Sc/M.Sc Nursing) |
| `PCI` | Pharmacy Council of India | `REGULATOR` | https://pci.gov.in | D.Pharm, B.Pharm, M.Pharm, Pharm.D |
| `NCISM` | National Commission for Indian System of Medicine | `REGULATOR` | https://ncismindia.org | BAMS, BUMS, BSMS, Sowa-Rigpa |
| `NCH` | National Commission for Homoeopathy | `REGULATOR` | https://nch.org.in | BHMS, MD (Hom) |
| `VCI` | Veterinary Council of India | `REGULATOR` | https://vci.dahd.gov.in | BVSc & AH |
| `BCI` | Bar Council of India | `REGULATOR` | https://www.barcouncilofindia.org | LL.B, Integrated Law (BA LL.B, BBA LL.B, etc.) |
| `NCTE` | National Council for Teacher Education | `REGULATOR` | https://ncte.gov.in | D.El.Ed, B.Ed, M.Ed, Integrated Teacher Education |
| `COA` | Council of Architecture | `REGULATOR` | https://coa.gov.in | B.Arch, M.Arch |
| `ICAR` | Indian Council of Agricultural Research | `REGULATOR` | https://icar.org.in | Agricultural Universities, B.Sc Agri, Forestry, Fisheries |
| `DGT` | Directorate General of Training | `REGULATOR` | https://dgt.gov.in | ITIs (NCVT MIS), CTS, CITS, NAPS apprenticeships |
| `NCVET` | National Council for Vocational Education and Training | `REGULATOR` | https://ncvet.gov.in | NSQF vocational/skill awarding bodies & credentials |
| `NTA` | National Testing Agency | `EXAM_AUTHORITY` | https://nta.ac.in | JEE Main, NEET UG, CUET UG/PG, UGC NET, GPAT, etc. |
| `NBEMS` | National Board of Examinations in Medical Sciences | `EXAM_AUTHORITY` | https://www.natboard.edu.in | NEET PG, NEET MDS, NEET SS, FMGE, DNB |
| `CBSE` | Central Board of Secondary Education | `EDUCATION_BOARD` | https://www.cbse.gov.in | Class 10 & Class 12 CBSE schools and syllabi |
| `CISCE` | Council for the Indian School Certificate Examinations | `EDUCATION_BOARD` | https://cisce.org | ICSE (Class 10) & ISC (Class 12) |
| `NSP` | National Scholarship Portal | `SCHOLARSHIP_PORTAL` | https://scholarships.gov.in | Central, UGC, AICTE & State scholarship schemes |

> **State Sources Readiness:** `DataSource.state_id` supports registering all State Education Boards, State Technical Education Departments (DTEs), State CET/Counselling Authorities, and State Scholarship Portals once verified per state in Phase 3+.
