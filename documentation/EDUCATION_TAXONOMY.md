# EducareUs — Dynamic Education Taxonomy

## Design Rationale

Indian post-Class 10 education cannot be modeled as a static single-tree hierarchy. A student may pursue:
- Interdisciplinary degrees (e.g., B.Tech in Biotechnology, BBA LL.B, B.Sc Data Science & Economics) spanning multiple streams.
- Lateral entry pathways (Class 10 -> 3-year Polytechnic Diploma -> 2nd Year B.Tech).
- Professional charters alongside or after degrees (CA, CS, CMA, CFA).
- Modular/NSQF skill credentials, apprenticeships, open/distance degrees, and online programmes.

Accordingly, EducareUs separates taxonomy into composable reference tables rather than hardcoded Prisma enums.

---

## Classification Layers

1. **`EducationLevel` (`education_levels`):** Self-referencing hierarchy (`parent_id`, `hierarchy_order`, `is_post_class_10`) covering Class 10, Class 11–12 / PUC, ITI, Vocational, Polytechnic/Diploma, Certificate, Apprenticeship, Undergraduate, Integrated Degree, Professional Qualification, PG Diploma, Postgraduate, Doctoral, Postdoctoral, Research, and Continuing Education.
2. **`EntryQualificationLevel` (`entry_qualification_levels`):** Explicit entry prerequisites (`CLASS_10_PASS`, `CLASS_12_SCIENCE_PCM`, `CLASS_12_SCIENCE_PCB`, `DIPLOMA_3YR_PASS`, `ITI_TRADE_PASS`, `UG_ANY`, etc.).
3. **`Stream` (`streams`):** Top-level academic & vocational groupings (21 seeded baseline streams across Engineering, Medical, AYUSH, Dental, Nursing, Pharmacy, Veterinary, Agriculture, Architecture, Law, Management, Commerce, Science, Arts/Humanities, Computer/AI, Design/Media, Hospitality, Aviation/Marine/Defence, Teaching, Vocational/Skill, Interdisciplinary).
4. **`Discipline` (`disciplines`) & `DisciplineStreamMapping` (`discipline_stream_mappings`):** Supports many-to-many stream membership (`is_primary` + `is_interdisciplinary` flag) so emerging and cross-disciplinary domains attach cleanly to multiple streams without schema changes.
5. **`SubDiscipline` (`sub_disciplines`), `Branch` (`branches`), `Specialisation` (`specialisations`):** Allows fine-grained academic subdivisions (e.g., Engineering -> Computer Science -> AI & ML) while remaining optional (`nullable` foreign keys on `Programme`) for programmes without branches (e.g., MBBS, Class 12 Humanities).
6. **`QualificationCategory` (`qualification_categories`), `DegreeType` (`degree_types`), `Qualification` (`qualifications`):** Separates credential class (`BACHELOR_DEGREE`, `TRADE_CERT`, `PROFESSIONAL_CHARTER`) from specific degree nomenclature (`B.Tech`, `B.E.`, `MBBS`, `B.A. LL.B`, `NCVT ITI`).
7. **`Subject` (`subjects`), `SubjectCombination` (`subject_combinations`), `SubjectCombinationItem`:** Models prerequisite and taught subjects (e.g., `PCM`, `PCB`, `PCMB`, `Commerce with Mathematics`).
8. **`StudyMode`, `LearningMode`, `ProgrammeDuration`, `CreditSystem`:** Decouples full-time/part-time pacing from on-campus/distance/online/hybrid/apprenticeship delivery, duration (`years`, `months`, `semesters`), and credit frameworks (`CBCS`, `NEP_2020_ABC`, `NSQF_CREDIT`).
