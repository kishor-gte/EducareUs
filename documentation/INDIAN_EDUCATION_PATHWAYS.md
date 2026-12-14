# EducareUs — Indian Education Pathways Model

## Pathway Representation Strategy

EducareUs models Indian post-Class 10 pathways explicitly through three complementary mechanisms:

1. **`EducationLevel` + `EntryQualificationLevel`:** Separates *what a programme awards* from *what a learner must already hold to enter*.
2. **`ProgrammeEligibility` (`programme_eligibilities`):** Associates a target `Programme` with one or more valid entry pathways:
   - `pathway_type`: e.g., `REGULAR`, `LATERAL_ENTRY`, `ALTERNATIVE`
   - `is_lateral_entry`: `true` for 3-year Diploma / B.Sc -> B.Tech 2nd-year entry, or ITI -> Polytechnic lateral entry
   - `is_alternative_pathway`: `true` for bridge/vocational/NIOS/NSQF equivalence routes
   - Optional `required_stream_id`, `required_subject_combination_id`, `min_percentage`, `min_age`, `max_age`
3. **`HigherEducationPathway` (`higher_education_pathways`):** Connects source `EducationLevel` or `Programme` to target `EducationLevel` or `Programme` for progression mapping across the Indian education graph.

---

## Supported Post-Class 10 Pathway Matrix

| Entry Point | Next Pathway Options Modeled | Mode / Delivery Support |
| :--- | :--- | :--- |
| **After Class 10 (`CLASS_10_PASS`)** | Higher Secondary / PUC (Class 11–12), ITI Trades (NCVT/SCVT), Polytechnic Engineering/Non-Engineering Diploma, Vocational/NSQF Certificates, Apprenticeships | Regular, Vocational, Apprenticeship/Dual, Open Schooling |
| **After Class 12 / PUC (`CLASS_12_*`)** | UG Degrees (B.Tech, B.E, MBBS, BDS, AYUSH, B.Sc Nursing, B.Pharm, BVSc, B.Sc Agri, B.Arch, BA/BSc/BCom/BBA/BCA, B.Des), Integrated 5-Yr Degrees (BA LL.B, Integrated M.Sc), Professional Foundations (CA/CS/CMA) | Full-Time, Distance (ODL), Online, Hybrid |
| **After ITI (`ITI_TRADE_PASS`)** | Polytechnic Diploma (Lateral Entry), Advanced Skill Diplomas, Apprenticeship Schemes | Regular, Apprenticeship/Dual |
| **After 3-Yr Diploma (`DIPLOMA_3YR_PASS`)** | B.Tech / B.E. (Lateral Entry), B.Sc / Vocational Degree Progression | Full-Time, Part-Time, Evening |
| **After UG (`UG_ANY` / `UG_RELEVANT`)** | PG Degrees (M.Tech, MD/MS, MBA, MCA, LL.M, M.Sc, M.Com, M.A, B.Ed/M.Ed), PG Diplomas, Professional Finals, UPSC/SSC/Banking/Defence Competitive Exams | Full-Time, Weekend/Executive, Online, ODL |
| **After PG (`PG_RELEVANT`)** | Doctoral (`Ph.D`, `DM`/`MCh`), Research Fellowships, Postdoctoral Programmes | Full-Time, Part-Time Research |
