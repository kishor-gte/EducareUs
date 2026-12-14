import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';
import {
  ACADEMIC_SESSIONS,
  ADMISSION_METHODS,
  ADMISSION_QUOTAS,
  CENTRAL_RESERVATION_CATEGORIES,
  CREDIT_SYSTEMS,
  EDUCATIONAL_STREAMS,
  EDUCATION_LEVELS,
  ENTRY_QUALIFICATION_LEVELS,
  EXAMINATION_CATEGORIES,
  EXAMINATION_RANK_TYPES,
  EXAMINATION_SCORE_TYPES,
  FEE_CATEGORIES,
  INDIA_COUNTRY,
  INDIAN_STATES_AND_UTS,
  INSTITUTION_OWNERSHIPS,
  INSTITUTION_TYPES,
  LEARNING_MODES,
  OFFICIAL_REGULATORY_AND_DATA_SOURCES,
  PROGRAMME_DURATIONS,
  QUALIFICATION_CATEGORIES,
  STUDY_MODES,
} from './seeds/reference-data';
import { type RbacSeedSummary, seedRbacAndConsents } from './seeds/rbac-seed';

export interface SeedSummary {
  countries: number;
  statesAndUts: number;
  educationLevels: number;
  entryQualificationLevels: number;
  streams: number;
  institutionTypes: number;
  institutionOwnerships: number;
  studyModes: number;
  learningModes: number;
  creditSystems: number;
  programmeDurations: number;
  academicSessions: number;
  qualificationCategories: number;
  examinationCategories: number;
  examinationScoreTypes: number;
  examinationRankTypes: number;
  admissionMethods: number;
  feeCategories: number;
  admissionQuotas: number;
  reservationCategories: number;
  regulatoryAuthorities: number;
  dataSources: number;
  rbac: RbacSeedSummary;
}

export async function seedReferenceData(
  prisma: PrismaClient,
): Promise<SeedSummary> {
  // 1. Preserve & update baseline system_settings
  const baselineSettings = [
    {
      key: 'platform.name',
      value: 'EducareUs',
      description: 'Canonical platform display name',
      isPublic: true,
    },
    {
      key: 'platform.phase',
      value: 'phase-3-auth-student-admin',
      description: 'Active platform phase marker',
      isPublic: false,
    },
    {
      key: 'platform.timezone',
      value: process.env.APP_TIMEZONE ?? 'Asia/Kolkata',
      description: 'Default platform timezone',
      isPublic: true,
    },
  ];

  for (const setting of baselineSettings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: {
        value: setting.value,
        description: setting.description,
        isPublic: setting.isPublic,
      },
      create: setting,
    });
  }

  // 2. Country (India) & all 28 States + 8 Union Territories
  const india = await prisma.country.upsert({
    where: { iso2: INDIA_COUNTRY.iso2 },
    update: {
      iso3: INDIA_COUNTRY.iso3,
      numericCode: INDIA_COUNTRY.numericCode,
      name: INDIA_COUNTRY.name,
      officialName: INDIA_COUNTRY.officialName,
      phoneCode: INDIA_COUNTRY.phoneCode,
      currencyCode: INDIA_COUNTRY.currencyCode,
      alternateNames: [...INDIA_COUNTRY.alternateNames],
    },
    create: {
      iso2: INDIA_COUNTRY.iso2,
      iso3: INDIA_COUNTRY.iso3,
      numericCode: INDIA_COUNTRY.numericCode,
      name: INDIA_COUNTRY.name,
      officialName: INDIA_COUNTRY.officialName,
      phoneCode: INDIA_COUNTRY.phoneCode,
      currencyCode: INDIA_COUNTRY.currencyCode,
      alternateNames: [...INDIA_COUNTRY.alternateNames],
    },
  });

  for (const state of INDIAN_STATES_AND_UTS) {
    await prisma.stateUnionTerritory.upsert({
      where: {
        countryId_code: {
          countryId: india.id,
          code: state.code,
        },
      },
      update: {
        name: state.name,
        shortName: state.shortName,
        isUnionTerritory: state.isUnionTerritory,
        capitalName: state.capitalName,
        alternateNames: [...state.alternateNames],
      },
      create: {
        countryId: india.id,
        code: state.code,
        name: state.name,
        shortName: state.shortName,
        isUnionTerritory: state.isUnionTerritory,
        capitalName: state.capitalName,
        alternateNames: [...state.alternateNames],
      },
    });
  }

  // 3. Academic context reference tables
  for (const session of ACADEMIC_SESSIONS) {
    await prisma.academicSession.upsert({
      where: { code: session.code },
      update: {
        name: session.name,
        startYear: session.startYear,
        endYear: session.endYear,
        isCurrent: session.isCurrent,
      },
      create: session,
    });
  }

  for (const cs of CREDIT_SYSTEMS) {
    await prisma.creditSystem.upsert({
      where: { code: cs.code },
      update: { name: cs.name, description: cs.description },
      create: cs,
    });
  }

  for (const mode of STUDY_MODES) {
    await prisma.studyMode.upsert({
      where: { code: mode.code },
      update: { name: mode.name, sortOrder: mode.sortOrder },
      create: mode,
    });
  }

  for (const lMode of LEARNING_MODES) {
    await prisma.learningMode.upsert({
      where: { code: lMode.code },
      update: { name: lMode.name, sortOrder: lMode.sortOrder },
      create: lMode,
    });
  }

  for (const dur of PROGRAMME_DURATIONS) {
    await prisma.programmeDuration.upsert({
      where: { code: dur.code },
      update: {
        displayLabel: dur.displayLabel,
        years: dur.years,
        months: dur.months,
        semesters: dur.semesters,
      },
      create: dur,
    });
  }

  // 4. Classification & pathway reference tables
  for (const level of EDUCATION_LEVELS) {
    await prisma.educationLevel.upsert({
      where: { code: level.code },
      update: {
        name: level.name,
        slug: level.slug,
        hierarchyOrder: level.hierarchyOrder,
        isPostClass10: level.isPostClass10,
      },
      create: level,
    });
  }

  for (const entry of ENTRY_QUALIFICATION_LEVELS) {
    await prisma.entryQualificationLevel.upsert({
      where: { code: entry.code },
      update: { name: entry.name, rankOrder: entry.rankOrder },
      create: entry,
    });
  }

  for (const cat of QUALIFICATION_CATEGORIES) {
    await prisma.qualificationCategory.upsert({
      where: { code: cat.code },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  for (const stream of EDUCATIONAL_STREAMS) {
    await prisma.stream.upsert({
      where: { code: stream.code },
      update: {
        name: stream.name,
        slug: stream.slug,
        sortOrder: stream.sortOrder,
      },
      create: stream,
    });
  }

  // 5. Institution classifications
  for (const instType of INSTITUTION_TYPES) {
    await prisma.institutionType.upsert({
      where: { code: instType.code },
      update: { name: instType.name, sortOrder: instType.sortOrder },
      create: instType,
    });
  }

  for (const ownership of INSTITUTION_OWNERSHIPS) {
    await prisma.institutionOwnership.upsert({
      where: { code: ownership.code },
      update: { name: ownership.name, sortOrder: ownership.sortOrder },
      create: ownership,
    });
  }

  // 6. Examination & admission reference tables
  for (const examCat of EXAMINATION_CATEGORIES) {
    await prisma.examinationCategory.upsert({
      where: { code: examCat.code },
      update: { name: examCat.name, sortOrder: examCat.sortOrder },
      create: examCat,
    });
  }

  for (const scoreType of EXAMINATION_SCORE_TYPES) {
    await prisma.examinationScoreType.upsert({
      where: { code: scoreType.code },
      update: {
        name: scoreType.name,
        scaleDescription: scoreType.scaleDescription,
      },
      create: scoreType,
    });
  }

  for (const rankType of EXAMINATION_RANK_TYPES) {
    await prisma.examinationRankType.upsert({
      where: { code: rankType.code },
      update: { name: rankType.name, description: rankType.description },
      create: rankType,
    });
  }

  for (const method of ADMISSION_METHODS) {
    await prisma.admissionMethod.upsert({
      where: { code: method.code },
      update: { name: method.name, sortOrder: method.sortOrder },
      create: method,
    });
  }

  for (const feeCat of FEE_CATEGORIES) {
    await prisma.feeCategory.upsert({
      where: { code: feeCat.code },
      update: { name: feeCat.name },
      create: feeCat,
    });
  }

  for (const quota of ADMISSION_QUOTAS) {
    await prisma.admissionQuota.upsert({
      where: { code: quota.code },
      update: { name: quota.name, scope: quota.scope },
      create: quota,
    });
  }

  for (const category of CENTRAL_RESERVATION_CATEGORIES) {
    await prisma.reservationCategory.upsert({
      where: { code: category.code },
      update: {
        name: category.name,
        isCentralCategory: category.isCentralCategory,
      },
      create: category,
    });
  }

  // 7. Official Regulatory Authorities & Data Sources Registry
  let regulatorsSeeded = 0;
  for (const source of OFFICIAL_REGULATORY_AND_DATA_SOURCES) {
    await prisma.dataSource.upsert({
      where: { code: source.code },
      update: {
        name: source.name,
        shortName: source.shortName,
        organisationName: source.org,
        sourceCategory: source.category,
        officialDomain: source.domain,
        officialUrl: source.url,
        jurisdictionScope: source.scope,
        isOfficial: true,
      },
      create: {
        code: source.code,
        name: source.name,
        shortName: source.shortName,
        organisationName: source.org,
        sourceCategory: source.category,
        officialDomain: source.domain,
        officialUrl: source.url,
        jurisdictionScope: source.scope,
        isOfficial: true,
      },
    });

    if (source.isRegulator) {
      await prisma.regulatoryAuthority.upsert({
        where: { code: source.code },
        update: {
          name: source.name,
          shortName: source.shortName,
          jurisdictionScope: source.scope,
          websiteUrl: source.url,
        },
        create: {
          code: source.code,
          name: source.name,
          shortName: source.shortName,
          jurisdictionScope: source.scope,
          websiteUrl: source.url,
        },
      });
      regulatorsSeeded += 1;
    }
  }

  return {
    countries: 1,
    statesAndUts: INDIAN_STATES_AND_UTS.length,
    educationLevels: EDUCATION_LEVELS.length,
    entryQualificationLevels: ENTRY_QUALIFICATION_LEVELS.length,
    streams: EDUCATIONAL_STREAMS.length,
    institutionTypes: INSTITUTION_TYPES.length,
    institutionOwnerships: INSTITUTION_OWNERSHIPS.length,
    studyModes: STUDY_MODES.length,
    learningModes: LEARNING_MODES.length,
    creditSystems: CREDIT_SYSTEMS.length,
    programmeDurations: PROGRAMME_DURATIONS.length,
    academicSessions: ACADEMIC_SESSIONS.length,
    qualificationCategories: QUALIFICATION_CATEGORIES.length,
    examinationCategories: EXAMINATION_CATEGORIES.length,
    examinationScoreTypes: EXAMINATION_SCORE_TYPES.length,
    examinationRankTypes: EXAMINATION_RANK_TYPES.length,
    admissionMethods: ADMISSION_METHODS.length,
    feeCategories: FEE_CATEGORIES.length,
    admissionQuotas: ADMISSION_QUOTAS.length,
    reservationCategories: CENTRAL_RESERVATION_CATEGORIES.length,
    regulatoryAuthorities: regulatorsSeeded,
    dataSources: OFFICIAL_REGULATORY_AND_DATA_SOURCES.length,
    rbac: await seedRbacAndConsents(prisma),
  };
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be defined before running seed.');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const summary = await seedReferenceData(prisma);
    console.log('EducareUs Phase 2 reference seed completed:', summary);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

const isDirectExecution =
  typeof require !== 'undefined' && require.main === module;

if (isDirectExecution) {
  main().catch((error: unknown) => {
    console.error('Database seed failed:', error);
    process.exit(1);
  });
}
