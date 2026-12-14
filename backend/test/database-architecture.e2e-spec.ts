import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { config as loadDotenv } from 'dotenv';
import { resolve } from 'node:path';
import { seedReferenceData } from '../prisma/seed';
import { databaseConfig } from '../src/config/database.config';
import { Prisma } from '../src/generated/prisma/client';
import { DatabaseModule } from '../src/infrastructure/database/database.module';
import { PrismaService } from '../src/infrastructure/database/prisma.service';

describe('Phase 2 All-India Educational Database Architecture (Integration)', () => {
  let moduleRef: TestingModule;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    loadDotenv({ path: resolve(process.cwd(), '.env.test'), override: true });

    const dbUrl = process.env.DATABASE_URL ?? '';
    if (!dbUrl.includes('educareus_test')) {
      throw new Error(
        `Refusing to run DB integration tests against non-test database: ${dbUrl}`,
      );
    }

    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          load: [databaseConfig],
        }),
        DatabaseModule,
      ],
    }).compile();

    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
  });

  it('verifies PostgreSQL connectivity and applied Prisma migration history', async () => {
    const health = await prisma.checkHealth();
    expect(health.status).toBe('up');

    const migrations = await prisma.$queryRaw<
      Array<{ migration_name: string; finished_at: Date | null }>
    >`SELECT migration_name, finished_at FROM "_prisma_migrations" ORDER BY started_at ASC`;

    const appliedNames = migrations
      .filter((m) => m.finished_at !== null)
      .map((m) => m.migration_name);

    expect(appliedNames).toEqual(
      expect.arrayContaining([
        '20261211083500_phase1_system_settings',
        '20261211083823_phase2_educational_architecture',
      ]),
    );

    // Phase 1 SystemSetting model must remain intact
    const settingCount = await prisma.systemSetting.count();
    expect(settingCount).toBeGreaterThanOrEqual(0);
  });

  it('executes reference seed idempotently on educareus_test', async () => {
    const first = await seedReferenceData(prisma);
    const second = await seedReferenceData(prisma);

    expect(first).toEqual(second);
    expect(first.countries).toBe(1);
    expect(first.statesAndUts).toBe(36);

    const stateCount = await prisma.stateUnionTerritory.count({
      where: { isUnionTerritory: false },
    });
    const utCount = await prisma.stateUnionTerritory.count({
      where: { isUnionTerritory: true },
    });
    expect(stateCount).toBe(28);
    expect(utCount).toBe(8);
  }, 30_000);

  it('rolls back transactions cleanly on constraint failure', async () => {
    const txKey = `tx.rollback.${Date.now()}`;

    await expect(
      prisma.$transaction(async (tx) => {
        await tx.systemSetting.create({
          data: {
            key: txKey,
            value: { ok: true },
            isPublic: false,
          },
        });
        // Force a unique constraint violation inside the same transaction
        await tx.systemSetting.create({
          data: {
            key: txKey,
            value: { duplicate: true },
            isPublic: false,
          },
        });
      }),
    ).rejects.toThrow();

    const persisted = await prisma.systemSetting.findUnique({
      where: { key: txKey },
    });
    expect(persisted).toBeNull();
  });

  it('enforces geography hierarchy, institution identifiers, campuses, university affiliations, programmes, offerings, exams, admissions, fees, and provenance', async () => {
    const suffix = Date.now().toString();
    const india = await prisma.country.findUniqueOrThrow({
      where: { iso2: 'IN' },
    });
    const karnataka = await prisma.stateUnionTerritory.findUniqueOrThrow({
      where: { countryId_code: { countryId: india.id, code: 'KA' } },
    });

    const ugLevel = await prisma.educationLevel.findUniqueOrThrow({
      where: { code: 'UNDERGRADUATE' },
    });
    const diplomaLevel = await prisma.educationLevel.findUniqueOrThrow({
      where: { code: 'POLYTECHNIC_DIPLOMA' },
    });
    const class12PcmEntry =
      await prisma.entryQualificationLevel.findUniqueOrThrow({
        where: { code: 'CLASS_12_SCIENCE_PCM' },
      });
    const diplomaEntry = await prisma.entryQualificationLevel.findUniqueOrThrow(
      {
        where: { code: 'DIPLOMA_3YR_PASS' },
      },
    );
    const bachelorCategory =
      await prisma.qualificationCategory.findUniqueOrThrow({
        where: { code: 'BACHELOR_DEGREE' },
      });
    const engStream = await prisma.stream.findUniqueOrThrow({
      where: { code: 'ENGINEERING_TECHNOLOGY' },
    });
    const aiStream = await prisma.stream.findUniqueOrThrow({
      where: { code: 'COMPUTER_APPLICATIONS_IT' },
    });
    const fullTime = await prisma.studyMode.findUniqueOrThrow({
      where: { code: 'FULL_TIME' },
    });
    const onCampus = await prisma.learningMode.findUniqueOrThrow({
      where: { code: 'ON_CAMPUS' },
    });
    const duration4y = await prisma.programmeDuration.findUniqueOrThrow({
      where: { code: '4Y' },
    });
    const session2025 = await prisma.academicSession.findUniqueOrThrow({
      where: { code: '2025-26' },
    });
    const session2026 = await prisma.academicSession.findUniqueOrThrow({
      where: { code: '2026-27' },
    });
    const engCollegeType = await prisma.institutionType.findUniqueOrThrow({
      where: { code: 'ENGINEERING_COLLEGE' },
    });
    const govtOwnership = await prisma.institutionOwnership.findUniqueOrThrow({
      where: { code: 'STATE_GOVERNMENT' },
    });
    const aicte = await prisma.regulatoryAuthority.findUniqueOrThrow({
      where: { code: 'AICTE' },
    });
    const aisheSource = await prisma.dataSource.findUniqueOrThrow({
      where: { code: 'AISHE' },
    });
    const nirfSource = await prisma.dataSource.findUniqueOrThrow({
      where: { code: 'NIRF' },
    });
    const nationalEntrance = await prisma.examinationCategory.findUniqueOrThrow(
      {
        where: { code: 'NATIONAL_ENTRANCE' },
      },
    );
    const recruitmentCat = await prisma.examinationCategory.findUniqueOrThrow({
      where: { code: 'GOVERNMENT_COMPETITIVE' },
    });
    const entranceMethod = await prisma.admissionMethod.findUniqueOrThrow({
      where: { code: 'ENTRANCE_EXAM_RANK' },
    });
    const aiqQuota = await prisma.admissionQuota.findUniqueOrThrow({
      where: { code: 'AIQ' },
    });
    const genCat = await prisma.reservationCategory.findUniqueOrThrow({
      where: { code: 'GEN' },
    });
    const tuitionCat = await prisma.feeCategory.findUniqueOrThrow({
      where: { code: 'TUITION' },
    });

    // 1. Geography hierarchy (District -> SubDistrict -> City -> PostalArea)
    const district = await prisma.district.create({
      data: {
        stateId: karnataka.id,
        lgdCode: `TEST_LGD_DIST_${suffix}`,
        name: `Test District ${suffix}`,
      },
    });
    const subDistrict = await prisma.subDistrict.create({
      data: {
        districtId: district.id,
        name: `Test Taluk ${suffix}`,
        subDistrictType: 'TALUK',
      },
    });
    const city = await prisma.city.create({
      data: {
        districtId: district.id,
        subDistrictId: subDistrict.id,
        name: `Test City ${suffix}`,
        tier: 'TIER_1',
      },
    });
    const postalArea = await prisma.postalArea.create({
      data: {
        districtId: district.id,
        subDistrictId: subDistrict.id,
        cityId: city.id,
        pincode: '560001',
        postOffice: `Test GPO ${suffix}`,
      },
    });

    // Foreign key restriction check: cannot delete district while city exists
    await expect(
      prisma.district.delete({ where: { id: district.id } }),
    ).rejects.toThrow();

    // 2. Interdisciplinary discipline, branch, specialisation, qualification & programme
    const discipline = await prisma.discipline.create({
      data: {
        code: `TEST_DISC_${suffix}`,
        name: `Computer Science & AI ${suffix}`,
        slug: `test-cs-ai-${suffix}`,
        isInterdisciplinary: true,
      },
    });
    await prisma.disciplineStreamMapping.createMany({
      data: [
        {
          disciplineId: discipline.id,
          streamId: engStream.id,
          isPrimary: true,
        },
        {
          disciplineId: discipline.id,
          streamId: aiStream.id,
          isPrimary: false,
        },
      ],
    });
    const branch = await prisma.branch.create({
      data: {
        disciplineId: discipline.id,
        code: `TEST_BR_CSE_${suffix}`,
        name: `Computer Science and Engineering ${suffix}`,
        slug: `test-br-cse-${suffix}`,
      },
    });
    const specialisation = await prisma.specialisation.create({
      data: {
        branchId: branch.id,
        disciplineId: discipline.id,
        code: `TEST_SPEC_AIML_${suffix}`,
        name: `Artificial Intelligence & Machine Learning ${suffix}`,
        slug: `test-spec-aiml-${suffix}`,
      },
    });
    const degreeType = await prisma.degreeType.create({
      data: {
        code: `TEST_BTECH_${suffix}`,
        name: `Bachelor of Technology ${suffix}`,
        shortName: 'B.Tech',
      },
    });
    const qualification = await prisma.qualification.create({
      data: {
        qualificationCategoryId: bachelorCategory.id,
        degreeTypeId: degreeType.id,
        educationLevelId: ugLevel.id,
        code: `TEST_QUAL_BTECH_${suffix}`,
        name: `B.Tech Degree ${suffix}`,
        shortName: 'B.Tech',
      },
    });
    const programme = await prisma.programme.create({
      data: {
        code: `TEST_PROG_BTECH_CSE_${suffix}`,
        name: `B.Tech Computer Science (AI & ML) ${suffix}`,
        slug: `test-btech-cse-aiml-${suffix}`,
        educationLevelId: ugLevel.id,
        qualificationId: qualification.id,
        streamId: engStream.id,
        disciplineId: discipline.id,
        branchId: branch.id,
        specialisationId: specialisation.id,
        defaultDurationId: duration4y.id,
        defaultStudyModeId: fullTime.id,
        defaultLearningModeId: onCampus.id,
        isLateralEntryAllowed: true,
        isInterdisciplinary: true,
      },
    });

    // Regular + Lateral Entry Pathways
    await prisma.programmeEligibility.createMany({
      data: [
        {
          programmeId: programme.id,
          entryQualificationLevelId: class12PcmEntry.id,
          pathwayType: 'REGULAR',
          minPercentage: new Prisma.Decimal('45.00'),
          isLateralEntry: false,
        },
        {
          programmeId: programme.id,
          entryQualificationLevelId: diplomaEntry.id,
          pathwayType: 'LATERAL_ENTRY',
          minPercentage: new Prisma.Decimal('45.00'),
          isLateralEntry: true,
        },
      ],
    });
    await prisma.higherEducationPathway.create({
      data: {
        sourceEducationLevelId: diplomaLevel.id,
        targetProgrammeId: programme.id,
        pathwayName: `Diploma to B.Tech Lateral Entry ${suffix}`,
        isLateralEntry: true,
      },
    });

    // 3. University, EducationalInstitution, Identifier uniqueness, Campuses, Historical Affiliations
    const oldUniversity = await prisma.university.create({
      data: {
        name: `Test Legacy University ${suffix}`,
        slug: `test-legacy-univ-${suffix}`,
        universityCategory: 'STATE_PUBLIC',
        countryId: india.id,
        stateId: karnataka.id,
      },
    });
    const currentUniversity = await prisma.university.create({
      data: {
        name: `Test Technical University ${suffix}`,
        slug: `test-tech-univ-${suffix}`,
        universityCategory: 'STATE_PUBLIC',
        aisheCode: `TEST_U_${suffix}`,
        countryId: india.id,
        stateId: karnataka.id,
      },
    });

    const institution = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `Test Institute of Technology ${suffix}`,
        shortName: `TIT-${suffix}`,
        slug: `test-inst-${suffix}`,
        institutionTypeId: engCollegeType.id,
        ownershipId: govtOwnership.id,
        universityStatus: 'AFFILIATED_COLLEGE',
        autonomyStatus: 'AUTONOMOUS',
        parentUniversityId: currentUniversity.id,
        countryId: india.id,
        stateId: karnataka.id,
        districtId: district.id,
      },
    });

    const aisheCode = `C-${suffix}`;
    await prisma.institutionIdentifier.create({
      data: {
        institutionId: institution.id,
        identifierType: 'AISHE_CODE',
        identifierValue: aisheCode,
        issuingAuthority: 'AISHE',
        isPrimary: true,
      },
    });

    // Duplicate Institution Prevention via authoritative identifier uniqueness
    const duplicateInstitution = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `Duplicate Name Institute ${suffix}`,
        slug: `test-dup-inst-${suffix}`,
        institutionTypeId: engCollegeType.id,
        ownershipId: govtOwnership.id,
        countryId: india.id,
      },
    });
    await expect(
      prisma.institutionIdentifier.create({
        data: {
          institutionId: duplicateInstitution.id,
          identifierType: 'AISHE_CODE',
          identifierValue: aisheCode,
        },
      }),
    ).rejects.toThrow();

    // Multi-campus & historical affiliation preservation
    const mainCampus = await prisma.institutionCampus.create({
      data: {
        institutionId: institution.id,
        campusName: 'Main Campus',
        isMainCampus: true,
        countryId: india.id,
        stateId: karnataka.id,
        districtId: district.id,
        subDistrictId: subDistrict.id,
        cityId: city.id,
        postalAreaId: postalArea.id,
      },
    });
    await prisma.institutionCampus.create({
      data: {
        institutionId: institution.id,
        campusName: 'City Innovation Campus',
        isMainCampus: false,
        countryId: india.id,
        stateId: karnataka.id,
        districtId: district.id,
      },
    });
    await prisma.institutionAffiliation.createMany({
      data: [
        {
          institutionId: institution.id,
          universityId: oldUniversity.id,
          affiliationType: 'AFFILIATED',
          effectiveFrom: new Date('1998-06-01'),
          effectiveTo: new Date('2015-05-31'),
          isCurrent: false,
        },
        {
          institutionId: institution.id,
          universityId: currentUniversity.id,
          affiliationType: 'AUTONOMOUS_AFFILIATED',
          effectiveFrom: new Date('2015-06-01'),
          isCurrent: true,
        },
      ],
    });

    // 4. Institution-specific ProgrammeOfferings & Academic-Year Isolation
    const offering2025 = await prisma.programmeOffering.create({
      data: {
        institutionId: institution.id,
        campusId: mainCampus.id,
        programmeId: programme.id,
        academicSessionId: session2025.id,
        studyModeId: fullTime.id,
        learningModeId: onCampus.id,
        durationId: duration4y.id,
        admissionMethodId: entranceMethod.id,
        totalIntake: 120,
      },
    });
    const offering2026 = await prisma.programmeOffering.create({
      data: {
        institutionId: institution.id,
        campusId: mainCampus.id,
        programmeId: programme.id,
        academicSessionId: session2026.id,
        studyModeId: fullTime.id,
        learningModeId: onCampus.id,
        durationId: duration4y.id,
        admissionMethodId: entranceMethod.id,
        totalIntake: 180,
      },
    });

    // Duplicate offering within same session/campus/mode must fail
    await expect(
      prisma.programmeOffering.create({
        data: {
          institutionId: institution.id,
          campusId: mainCampus.id,
          programmeId: programme.id,
          academicSessionId: session2026.id,
          studyModeId: fullTime.id,
          learningModeId: onCampus.id,
        },
      }),
    ).rejects.toThrow();

    await prisma.programmeApproval.create({
      data: {
        offeringId: offering2026.id,
        authorityId: aicte.id,
        academicSessionId: session2026.id,
        approvedSeats: 180,
      },
    });

    // 5. Examinations (separating Admission vs Employment/Competitive) & Mappings
    const examAuthority = await prisma.examinationAuthority.create({
      data: {
        code: `TEST_EA_${suffix}`,
        name: `Test Exam Authority ${suffix}`,
        scope: 'NATIONAL',
        countryId: india.id,
      },
    });
    const entranceExam = await prisma.examination.create({
      data: {
        code: `TEST_EXAM_ENT_${suffix}`,
        name: `Test Entrance Exam ${suffix}`,
        slug: `test-exam-ent-${suffix}`,
        categoryId: nationalEntrance.id,
        authorityId: examAuthority.id,
        examPurpose: 'EDUCATIONAL_ADMISSION',
        scopeLevel: 'NATIONAL',
        countryId: india.id,
      },
    });
    const employmentExam = await prisma.examination.create({
      data: {
        code: `TEST_EXAM_REC_${suffix}`,
        name: `Test Recruitment Exam ${suffix}`,
        slug: `test-exam-rec-${suffix}`,
        categoryId: recruitmentCat.id,
        authorityId: examAuthority.id,
        examPurpose: 'EMPLOYMENT_RECRUITMENT',
        scopeLevel: 'NATIONAL',
        countryId: india.id,
      },
    });
    expect(entranceExam.examPurpose).not.toBe(employmentExam.examPurpose);

    await prisma.examinationProgrammeMapping.create({
      data: {
        examinationId: entranceExam.id,
        programmeId: programme.id,
        isPrimaryPathway: true,
      },
    });
    await prisma.examinationInstitutionMapping.create({
      data: {
        examinationId: entranceExam.id,
        institutionId: institution.id,
        offeringId: offering2026.id,
        academicSessionId: session2026.id,
      },
    });

    // 6. Historical Admission Records (Cycles, Rounds, SeatMatrix, HistoricalCutoff)
    const admAuthority = await prisma.admissionAuthority.create({
      data: {
        code: `TEST_AA_${suffix}`,
        name: `Test Admission Authority ${suffix}`,
        authorityScope: 'NATIONAL',
        countryId: india.id,
      },
    });
    const cycle2025 = await prisma.admissionCycle.create({
      data: {
        academicSessionId: session2025.id,
        authorityId: admAuthority.id,
        cycleCode: `CYCLE_2025_${suffix}`,
        cycleName: `Counselling 2025-26`,
      },
    });
    const scheme = await prisma.counsellingScheme.create({
      data: {
        admissionCycleId: cycle2025.id,
        schemeCode: 'MAIN',
        schemeName: 'Main Counselling Scheme',
      },
    });
    const round1 = await prisma.counsellingRound.create({
      data: {
        counsellingSchemeId: scheme.id,
        roundNumber: 1,
        roundName: 'Round 1',
        roundType: 'REGULAR',
      },
    });
    const seatMatrix = await prisma.seatMatrix.create({
      data: {
        admissionCycleId: cycle2025.id,
        offeringId: offering2025.id,
        academicSessionId: session2025.id,
        totalApprovedSeats: 120,
      },
    });
    await prisma.seatAvailability.create({
      data: {
        seatMatrixId: seatMatrix.id,
        counsellingRoundId: round1.id,
        quotaId: aiqQuota.id,
        reservationCategoryId: genCat.id,
        totalSeats: 30,
        availableSeats: 30,
      },
    });
    const cutoff = await prisma.historicalCutoff.create({
      data: {
        offeringId: offering2025.id,
        academicSessionId: session2025.id,
        examinationId: entranceExam.id,
        counsellingRoundId: round1.id,
        quotaId: aiqQuota.id,
        reservationCategoryId: genCat.id,
        cutoffType: 'RANK',
        openingRank: 1020,
        closingRank: 4580,
      },
    });
    expect(cutoff.closingRank).toBe(4580);

    // 7. Fixed-precision Financial Amounts (Decimal(14, 2) without float drift)
    const feeStructure = await prisma.feeStructure.create({
      data: {
        offeringId: offering2026.id,
        academicSessionId: session2026.id,
        quotaId: aiqQuota.id,
        reservationCategoryId: genCat.id,
        totalAnnualAmount: new Prisma.Decimal('125450.75'),
        totalProgrammeAmount: new Prisma.Decimal('501803.00'),
      },
    });
    const feeComponent = await prisma.feeComponent.create({
      data: {
        feeStructureId: feeStructure.id,
        feeCategoryId: tuitionCat.id,
        frequency: 'ANNUAL',
        amount: new Prisma.Decimal('110000.50'),
      },
    });
    expect(feeStructure.totalAnnualAmount.toFixed(2)).toBe('125450.75');
    expect(feeComponent.amount.toFixed(2)).toBe('110000.50');

    // 8. Data Provenance & Bulk Import Batch Architecture
    const batch = await prisma.importBatch.create({
      data: {
        dataSourceId: aisheSource.id,
        academicSessionId: session2026.id,
        batchCode: `TEST_BATCH_${suffix}`,
        status: 'COMPLETED',
        totalRows: 1,
        processedRows: 1,
        succeededRows: 1,
        failedRows: 0,
      },
    });
    const importFile = await prisma.importFile.create({
      data: {
        importBatchId: batch.id,
        fileName: 'aishe_sample.csv',
        mimeType: 'text/csv',
        fileSizeBytes: BigInt(1024),
        checksumSha256: 'a'.repeat(64),
        rowCount: 1,
      },
    });
    const importRow = await prisma.importRow.create({
      data: {
        importBatchId: batch.id,
        importFileId: importFile.id,
        rowNumber: 1,
        externalRowKey: aisheCode,
        rawPayloadHash: 'b'.repeat(64),
        rawPayload: { aisheCode, name: institution.canonicalName },
        status: 'APPLIED',
        targetEntityType: 'EducationalInstitution',
        targetEntityId: institution.id,
      },
    });
    expect(importRow.status).toBe('APPLIED');

    // Multi-source provenance for same EducationalInstitution
    await prisma.sourceRecordIdentifier.createMany({
      data: [
        {
          dataSourceId: aisheSource.id,
          importBatchId: batch.id,
          entityType: 'EducationalInstitution',
          entityId: institution.id,
          externalIdentifier: aisheCode,
          isPrimary: true,
        },
        {
          dataSourceId: nirfSource.id,
          entityType: 'EducationalInstitution',
          entityId: institution.id,
          externalIdentifier: `NIRF-ENG-${suffix}`,
          isPrimary: false,
        },
      ],
    });
    const sources = await prisma.sourceRecordIdentifier.findMany({
      where: {
        entityType: 'EducationalInstitution',
        entityId: institution.id,
      },
    });
    expect(sources).toHaveLength(2);
  });
});
