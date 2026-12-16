import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

async function main() {
  const cleanup = process.argv.includes('--cleanup');
  const dbUrl = process.env.DATABASE_URL ?? '';
  if (
    !dbUrl ||
    (!dbUrl.includes('educareus_dev') && !dbUrl.includes('educareus_test'))
  ) {
    throw new Error('Refusing to run against non-dev/non-test database.');
  }

  const pool = new Pool({ connectionString: dbUrl });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const qaEmails = [
    'qa.student.p6a@educareus.in',
    'qa.student.p6b@educareus.in',
    'qa.admin.p6@educareus.in',
  ];
  const qaInstSlugs = [
    'qa-p6-inst-alpha',
    'qa-p6-inst-beta',
    'qa-p6-inst-gamma',
    'qa-p6-inst-delta',
    'qa-p6-inst-draft',
  ];
  const qaUniSlugs = [
    'qa-p6-uni-alpha',
    'qa-p6-uni-beta',
    'qa-p6-uni-gamma',
    'qa-p6-uni-delta',
  ];
  const qaProgCodes = [
    'QAP6-BTECH-CSE',
    'QAP6-MBBS-UG',
    'QAP6-MBA-PG',
    'QAP6-LAW-LLB',
  ];
  const qaExamCodes = ['QAP6-EXAM-MAIN', 'QAP6-EXAM-ALT'];

  try {
    if (cleanup) {
      const users = await prisma.user.findMany({
        where: { email: { in: qaEmails } },
        select: { id: true },
      });
      const userIds = users.map((u) => u.id);
      if (userIds.length > 0) {
        const profiles = await prisma.studentProfile.findMany({
          where: { userId: { in: userIds } },
          select: { id: true },
        });
        const profileIds = profiles.map((p) => p.id);
        if (profileIds.length > 0) {
          await prisma.studentComparisonItem.deleteMany({
            where: { comparisonSet: { studentProfileId: { in: profileIds } } },
          });
          await prisma.studentComparisonSet.deleteMany({
            where: { studentProfileId: { in: profileIds } },
          });
          await prisma.studentShortlistItem.deleteMany({
            where: { studentProfileId: { in: profileIds } },
          });
          await prisma.studentShortlistCollection.deleteMany({
            where: { studentProfileId: { in: profileIds } },
          });
        }
        await prisma.userSecurityEvent.deleteMany({
          where: { userId: { in: userIds } },
        });
        await prisma.adminProfile.deleteMany({
          where: { userId: { in: userIds } },
        });
        await prisma.auditLog.deleteMany({
          where: { actorId: { in: userIds } },
        });
        await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      }

      const insts = await prisma.educationalInstitution.findMany({
        where: { slug: { in: qaInstSlugs } },
        select: { id: true },
      });
      const instIds = insts.map((i) => i.id);
      const progs = await prisma.programme.findMany({
        where: { code: { in: qaProgCodes } },
        select: { id: true },
      });
      const progIds = progs.map((p) => p.id);

      const offerings = await prisma.programmeOffering.findMany({
        where: {
          OR: [
            { institutionId: { in: instIds } },
            { programmeId: { in: progIds } },
          ],
        },
        select: { id: true },
      });
      const offIds = offerings.map((o) => o.id);

      if (offIds.length > 0) {
        await prisma.studentComparisonItem.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.studentShortlistItem.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.historicalCutoff.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.seatAvailability.deleteMany({
          where: { seatMatrix: { offeringId: { in: offIds } } },
        });
        await prisma.seatMatrix.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.feeStructure.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.placementStatistics.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.programmeOffering.deleteMany({
          where: { id: { in: offIds } },
        });
      }

      if (instIds.length > 0) {
        await prisma.studentComparisonItem.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.studentShortlistItem.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.placementStatistics.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.institutionRanking.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.institutionAccreditation.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.institutionCampus.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.educationalInstitution.deleteMany({
          where: { id: { in: instIds } },
        });
      }

      if (progIds.length > 0) {
        await prisma.studentComparisonItem.deleteMany({
          where: { programmeId: { in: progIds } },
        });
        await prisma.studentShortlistItem.deleteMany({
          where: { programmeId: { in: progIds } },
        });
        await prisma.programme.deleteMany({ where: { id: { in: progIds } } });
      }

      const unis = await prisma.university.findMany({
        where: { slug: { in: qaUniSlugs } },
        select: { id: true },
      });
      const uniIds = unis.map((u) => u.id);
      if (uniIds.length > 0) {
        await prisma.studentComparisonItem.deleteMany({
          where: { universityId: { in: uniIds } },
        });
        await prisma.studentShortlistItem.deleteMany({
          where: { universityId: { in: uniIds } },
        });
        await prisma.university.deleteMany({ where: { id: { in: uniIds } } });
      }

      const exams = await prisma.examination.findMany({
        where: { code: { in: qaExamCodes } },
        select: { id: true },
      });
      const examIds = exams.map((e) => e.id);
      if (examIds.length > 0) {
        await prisma.historicalCutoff.deleteMany({
          where: { examinationId: { in: examIds } },
        });
        await prisma.examinationSession.deleteMany({
          where: { examinationId: { in: examIds } },
        });
        await prisma.examination.deleteMany({ where: { id: { in: examIds } } });
      }
      await prisma.examinationAuthority.deleteMany({
        where: { code: 'QAP6-EXAUTH' },
      });
      await prisma.examinationCategory.deleteMany({
        where: { code: 'QAP6-EXCAT' },
      });

      await prisma.admissionCycle.deleteMany({
        where: { cycleCode: 'QAP6-CYCLE-2026' },
      });
      await prisma.admissionAuthority.deleteMany({
        where: { code: 'QAP6-ADMAUTH' },
      });
      await prisma.academicSession.deleteMany({
        where: { code: { in: ['QAP6-2026-27', 'QAP6-2025-26'] } },
      });
      await prisma.programmeDuration.deleteMany({
        where: {
          code: {
            in: ['QAP6-DUR-24M', 'QAP6-DUR-36M', 'QAP6-DUR-48M', 'QAP6-DUR-66M'],
          },
        },
      });

      console.log(
        'Cleaned up Phase 6 QA entities, offerings, comparisons, and student accounts.',
      );
      return;
    }

    const [
      india,
      tn,
      ka,
      instType,
      ownerships,
      ug,
      pg,
      streams,
      qual,
      studyMode,
      learningMode,
      quota,
      resCat,
      studentRole,
    ] = await Promise.all([
      prisma.country.findFirstOrThrow(),
      prisma.stateUnionTerritory.findFirst({
        where: { name: { contains: 'Tamil Nadu', mode: 'insensitive' } },
      }),
      prisma.stateUnionTerritory.findFirst({
        where: { name: { contains: 'Karnataka', mode: 'insensitive' } },
      }),
      prisma.institutionType.findFirstOrThrow({ where: { isActive: true } }),
      prisma.institutionOwnership.findMany({
        where: { isActive: true },
        take: 2,
      }),
      prisma.educationLevel.findFirstOrThrow({
        where: { name: { contains: 'Undergraduate', mode: 'insensitive' } },
      }),
      prisma.educationLevel.findFirst({
        where: { name: { contains: 'Postgraduate', mode: 'insensitive' } },
      }),
      prisma.stream.findMany({ where: { isActive: true }, take: 2 }),
      prisma.qualification.findFirstOrThrow({ where: { isActive: true } }),
      prisma.studyMode.findFirstOrThrow({ where: { isActive: true } }),
      prisma.learningMode.findFirstOrThrow({ where: { isActive: true } }),
      prisma.admissionQuota.findFirstOrThrow({ where: { isActive: true } }),
      prisma.reservationCategory.findFirstOrThrow({
        where: { isActive: true },
      }),
      prisma.role.findFirstOrThrow({ where: { code: 'STUDENT' } }),
    ]);

    const ownershipPrimary = ownerships[0];
    const ownershipAlt = ownerships[1] ?? ownerships[0];
    const streamPrimary = streams[0];
    const streamAlt = streams[1] ?? streams[0];

    const sessionPrimary = await prisma.academicSession.upsert({
      where: { code: 'QAP6-2026-27' },
      update: { isActive: true },
      create: {
        code: 'QAP6-2026-27',
        name: '2026-27 QA Session',
        startYear: 2026,
        endYear: 2027,
        isActive: true,
      },
    });
    const sessionAlt = await prisma.academicSession.upsert({
      where: { code: 'QAP6-2025-26' },
      update: { isActive: true },
      create: {
        code: 'QAP6-2025-26',
        name: '2025-26 QA Session',
        startYear: 2025,
        endYear: 2026,
        isActive: true,
      },
    });

    // 4 Published QA Universities
    const uniSeeds = [
      {
        slug: 'qa-p6-uni-alpha',
        name: 'QA Phase 6 Alpha National University',
        shortName: 'QAP6 Alpha U',
        universityCategory: 'CENTRAL_UNIVERSITY',
        stateId: tn?.id ?? null,
        establishedYear: 1965,
        websiteUrl: 'https://qap6-alpha-uni.example.in',
      },
      {
        slug: 'qa-p6-uni-beta',
        name: 'QA Phase 6 Beta State Technical University',
        shortName: 'QAP6 Beta U',
        universityCategory: 'STATE_UNIVERSITY',
        stateId: ka?.id ?? tn?.id ?? null,
        establishedYear: 1998,
        websiteUrl: 'https://qap6-beta-uni.example.in',
      },
      {
        slug: 'qa-p6-uni-gamma',
        name: 'QA Phase 6 Gamma Deemed Research University',
        shortName: 'QAP6 Gamma U',
        universityCategory: 'DEEMED_UNIVERSITY',
        stateId: tn?.id ?? null,
        establishedYear: 2004,
        websiteUrl: 'https://qap6-gamma-uni.example.in',
      },
      {
        slug: 'qa-p6-uni-delta',
        name: 'QA Phase 6 Delta Private Open University',
        shortName: 'QAP6 Delta U',
        universityCategory: 'PRIVATE_UNIVERSITY',
        stateId: ka?.id ?? tn?.id ?? null,
        establishedYear: 2016,
        websiteUrl: null,
      },
    ] as const;

    const unis: Record<string, { id: string; slug: string }> = {};
    for (const u of uniSeeds) {
      const saved = await prisma.university.upsert({
        where: { slug: u.slug },
        update: {
          name: u.name,
          shortName: u.shortName,
          isActive: true,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
        },
        create: {
          name: u.name,
          shortName: u.shortName,
          slug: u.slug,
          universityCategory: u.universityCategory,
          countryId: india.id,
          stateId: u.stateId,
          establishedYear: u.establishedYear,
          websiteUrl: u.websiteUrl,
          isActive: true,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
        },
      });
      unis[u.slug] = { id: saved.id, slug: saved.slug };
    }

    // 4 Published + 1 Draft QA Institutions
    const instSeeds = [
      {
        slug: 'qa-p6-inst-alpha',
        canonicalName: 'QA Phase 6 Alpha Institute of Technology',
        shortName: 'QAP6 Alpha Inst',
        ownershipId: ownershipPrimary.id,
        parentUniversityId: unis['qa-p6-uni-alpha'].id,
        stateId: tn?.id ?? null,
        establishedYear: 1982,
        publicationStatus: 'PUBLISHED' as const,
        verificationStatus: 'VERIFIED' as const,
        isActive: true,
      },
      {
        slug: 'qa-p6-inst-beta',
        canonicalName: 'QA Phase 6 Beta College of Engineering & Management',
        shortName: 'QAP6 Beta Inst',
        ownershipId: ownershipAlt.id,
        parentUniversityId: unis['qa-p6-uni-beta'].id,
        stateId: ka?.id ?? tn?.id ?? null,
        establishedYear: 2001,
        publicationStatus: 'PUBLISHED' as const,
        verificationStatus: 'VERIFIED' as const,
        isActive: true,
      },
      {
        slug: 'qa-p6-inst-gamma',
        canonicalName: 'QA Phase 6 Gamma Science & Computing Academy',
        shortName: 'QAP6 Gamma Inst',
        ownershipId: ownershipPrimary.id,
        parentUniversityId: unis['qa-p6-uni-gamma'].id,
        stateId: tn?.id ?? null,
        establishedYear: 2009,
        publicationStatus: 'PUBLISHED' as const,
        verificationStatus: 'VERIFIED' as const,
        isActive: true,
      },
      {
        slug: 'qa-p6-inst-delta',
        canonicalName: 'QA Phase 6 Delta Emerging Polytechnic & Arts',
        shortName: 'QAP6 Delta Inst',
        ownershipId: ownershipAlt.id,
        parentUniversityId: null,
        stateId: ka?.id ?? tn?.id ?? null,
        establishedYear: 2020,
        publicationStatus: 'PUBLISHED' as const,
        verificationStatus: 'VERIFIED' as const,
        isActive: true,
      },
      {
        slug: 'qa-p6-inst-draft',
        canonicalName: 'QA Phase 6 Hidden Draft College',
        shortName: 'QAP6 Draft Inst',
        ownershipId: ownershipPrimary.id,
        parentUniversityId: unis['qa-p6-uni-alpha'].id,
        stateId: tn?.id ?? null,
        establishedYear: 2024,
        publicationStatus: 'DRAFT' as const,
        verificationStatus: 'UNVERIFIED' as const,
        isActive: true,
      },
    ];

    const insts: Record<string, { id: string; slug: string }> = {};
    const campuses: Record<string, { id: string }> = {};
    for (const s of instSeeds) {
      const saved = await prisma.educationalInstitution.upsert({
        where: { slug: s.slug },
        update: {
          canonicalName: s.canonicalName,
          shortName: s.shortName,
          publicationStatus: s.publicationStatus,
          verificationStatus: s.verificationStatus,
          isActive: s.isActive,
        },
        create: {
          canonicalName: s.canonicalName,
          shortName: s.shortName,
          slug: s.slug,
          institutionTypeId: instType.id,
          ownershipId: s.ownershipId,
          parentUniversityId: s.parentUniversityId,
          countryId: india.id,
          stateId: s.stateId,
          establishedYear: s.establishedYear,
          publicationStatus: s.publicationStatus,
          verificationStatus: s.verificationStatus,
          isActive: s.isActive,
        },
      });
      insts[s.slug] = { id: saved.id, slug: saved.slug };

      const existingCampus = await prisma.institutionCampus.findFirst({
        where: { institutionId: saved.id },
      });
      const campus =
        existingCampus ??
        (await prisma.institutionCampus.create({
          data: {
            institutionId: saved.id,
            countryId: india.id,
            stateId: s.stateId,
            campusName: 'Main QA Campus',
            isMainCampus: true,
          },
        }));
      campuses[s.slug] = { id: campus.id };
    }

    // Accreditations & Rankings
    const ensureAccreditation = async (
      instId: string,
      accreditingBody: string,
      gradeOrStatus: string,
    ) => {
      const existing = await prisma.institutionAccreditation.findFirst({
        where: { institutionId: instId, accreditingBody },
      });
      if (!existing) {
        await prisma.institutionAccreditation.create({
          data: {
            institutionId: instId,
            accreditingBody,
            gradeOrStatus,
            isCurrent: true,
          },
        });
      }
    };
    await ensureAccreditation(insts['qa-p6-inst-alpha'].id, 'NAAC', 'A++');
    await ensureAccreditation(insts['qa-p6-inst-beta'].id, 'NAAC', 'A+');
    await ensureAccreditation(insts['qa-p6-inst-gamma'].id, 'NBA', 'Accredited');

    const ensureRanking = async (
      instId: string,
      rankingAgency: string,
      rankingCategory: string,
      rankPosition: number,
      academicYear: number,
    ) => {
      await prisma.institutionRanking.upsert({
        where: {
          institutionId_rankingAgency_rankingCategory_academicYear: {
            institutionId: instId,
            rankingAgency,
            rankingCategory,
            academicYear,
          },
        },
        update: { rankPosition },
        create: {
          institutionId: instId,
          rankingAgency,
          rankingCategory,
          rankPosition,
          academicYear,
        },
      });
    };
    await ensureRanking(
      insts['qa-p6-inst-alpha'].id,
      'NIRF',
      'Engineering',
      15,
      2025,
    );
    await ensureRanking(
      insts['qa-p6-inst-beta'].id,
      'NIRF',
      'Engineering',
      28,
      2025,
    );
    await ensureRanking(
      insts['qa-p6-inst-gamma'].id,
      'QS India',
      'Overall',
      42,
      2024,
    );

    const [dur24, dur36, dur48, dur66] = await Promise.all([
      prisma.programmeDuration.upsert({
        where: { code: 'QAP6-DUR-24M' },
        update: { years: 2, months: 24, displayLabel: '2 Years' },
        create: {
          code: 'QAP6-DUR-24M',
          displayLabel: '2 Years',
          years: 2,
          months: 24,
          semesters: 4,
        },
      }),
      prisma.programmeDuration.upsert({
        where: { code: 'QAP6-DUR-36M' },
        update: { years: 3, months: 36, displayLabel: '3 Years' },
        create: {
          code: 'QAP6-DUR-36M',
          displayLabel: '3 Years',
          years: 3,
          months: 36,
          semesters: 6,
        },
      }),
      prisma.programmeDuration.upsert({
        where: { code: 'QAP6-DUR-48M' },
        update: { years: 4, months: 48, displayLabel: '4 Years' },
        create: {
          code: 'QAP6-DUR-48M',
          displayLabel: '4 Years',
          years: 4,
          months: 48,
          semesters: 8,
        },
      }),
      prisma.programmeDuration.upsert({
        where: { code: 'QAP6-DUR-66M' },
        update: { years: 5, months: 66, displayLabel: '5.5 Years' },
        create: {
          code: 'QAP6-DUR-66M',
          displayLabel: '5.5 Years',
          years: 5,
          months: 66,
          semesters: 10,
        },
      }),
    ]);

    // 4 Active Programmes
    const progSeeds = [
      {
        code: 'QAP6-BTECH-CSE',
        slug: 'qap6-btech-cse',
        name: 'QA Phase 6 B.Tech Computer Science & Engineering',
        shortName: 'QAP6 B.Tech CSE',
        educationLevelId: ug.id,
        streamId: streamPrimary.id,
        defaultDurationId: dur48.id,
      },
      {
        code: 'QAP6-MBBS-UG',
        slug: 'qap6-mbbs-ug',
        name: 'QA Phase 6 Bachelor of Medical Sciences',
        shortName: 'QAP6 MBBS',
        educationLevelId: ug.id,
        streamId: streamAlt.id,
        defaultDurationId: dur66.id,
      },
      {
        code: 'QAP6-MBA-PG',
        slug: 'qap6-mba-pg',
        name: 'QA Phase 6 Master of Business Administration',
        shortName: 'QAP6 MBA',
        educationLevelId: pg?.id ?? ug.id,
        streamId: streamAlt.id,
        defaultDurationId: dur24.id,
      },
      {
        code: 'QAP6-LAW-LLB',
        slug: 'qap6-law-llb',
        name: 'QA Phase 6 Bachelor of Laws (Honours)',
        shortName: 'QAP6 LLB',
        educationLevelId: ug.id,
        streamId: streamPrimary.id,
        defaultDurationId: dur36.id,
      },
    ];

    const progs: Record<string, { id: string; code: string }> = {};
    for (const p of progSeeds) {
      const saved = await prisma.programme.upsert({
        where: { code: p.code },
        update: {
          name: p.name,
          shortName: p.shortName,
          defaultDurationId: p.defaultDurationId,
          defaultStudyModeId: studyMode.id,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
          isActive: true,
        },
        create: {
          code: p.code,
          slug: p.slug,
          name: p.name,
          shortName: p.shortName,
          educationLevelId: p.educationLevelId,
          streamId: p.streamId,
          qualificationId: qual.id,
          defaultDurationId: p.defaultDurationId,
          defaultStudyModeId: studyMode.id,
          publicationStatus: 'PUBLISHED',
          verificationStatus: 'VERIFIED',
          isActive: true,
        },
      });
      progs[p.code] = { id: saved.id, code: saved.code };
    }

    // 4 Offerings (Alpha, Beta, Gamma on B.Tech CSE; Delta without fees/cutoffs)
    const ensureOffering = async (
      instKey: string,
      progKey: string,
      totalIntake: number,
    ) => {
      const institutionId = insts[instKey].id;
      const campusId = campuses[instKey].id;
      const programmeId = progs[progKey].id;
      const existing = await prisma.programmeOffering.findFirst({
        where: { institutionId, programmeId },
      });
      if (existing) {
        return prisma.programmeOffering.update({
          where: { id: existing.id },
          data: { totalIntake, isActive: true },
        });
      }
      return prisma.programmeOffering.create({
        data: {
          institutionId,
          campusId,
          programmeId,
          academicSessionId: sessionPrimary.id,
          studyModeId: studyMode.id,
          learningModeId: learningMode.id,
          totalIntake,
          isActive: true,
        },
      });
    };

    const offAlpha = await ensureOffering(
      'qa-p6-inst-alpha',
      'QAP6-BTECH-CSE',
      180,
    );
    const offBeta = await ensureOffering(
      'qa-p6-inst-beta',
      'QAP6-BTECH-CSE',
      120,
    );
    const offGamma = await ensureOffering(
      'qa-p6-inst-gamma',
      'QAP6-BTECH-CSE',
      90,
    );
    await ensureOffering('qa-p6-inst-delta', 'QAP6-LAW-LLB', 60);

    // Fee structures (Alpha & Beta on sessionPrimary for comparability; Gamma on sessionAlt to test session mismatch)
    const upsertFee = async (
      offeringId: string,
      academicSessionId: string,
      totalAnnualAmount: number,
      totalProgrammeAmount: number | null,
    ) => {
      const existing = await prisma.feeStructure.findFirst({
        where: { offeringId, academicSessionId, quotaId: quota.id },
      });
      if (!existing) {
        await prisma.feeStructure.create({
          data: {
            offeringId,
            academicSessionId,
            quotaId: quota.id,
            reservationCategoryId: resCat.id,
            totalAnnualAmount,
            totalProgrammeAmount,
            currencyCode: 'INR',
          },
        });
      }
    };
    await upsertFee(offAlpha.id, sessionPrimary.id, 180000, 720000);
    await upsertFee(offBeta.id, sessionPrimary.id, 240000, 960000);
    await upsertFee(offGamma.id, sessionAlt.id, 150000, null);

    // Examination & Cutoffs (Rank + Percentile, Odd/Even median)
    const exCat = await prisma.examinationCategory.upsert({
      where: { code: 'QAP6-EXCAT' },
      update: { isActive: true },
      create: {
        code: 'QAP6-EXCAT',
        name: 'QA Phase 6 Engineering & General',
        isActive: true,
      },
    });
    const exAuth = await prisma.examinationAuthority.upsert({
      where: { code: 'QAP6-EXAUTH' },
      update: { isActive: true },
      create: {
        code: 'QAP6-EXAUTH',
        name: 'QA Phase 6 National Testing Body',
        shortName: 'QAP6-NTB',
        scope: 'NATIONAL',
        countryId: india.id,
        isActive: true,
      },
    });

    const examMain = await prisma.examination.upsert({
      where: { code: 'QAP6-EXAM-MAIN' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QAP6-EXAM-MAIN',
        slug: 'qap6-exam-main',
        name: 'QA Phase 6 National Rank Test',
        shortName: 'QAP6-NRT',
        examPurpose: 'ADMISSION_ENTRANCE',
        scopeLevel: 'NATIONAL',
        countryId: india.id,
        categoryId: exCat.id,
        authorityId: exAuth.id,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
    });
    const examAlt = await prisma.examination.upsert({
      where: { code: 'QAP6-EXAM-ALT' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QAP6-EXAM-ALT',
        slug: 'qap6-exam-alt',
        name: 'QA Phase 6 Percentile Entrance Test',
        shortName: 'QAP6-PET',
        examPurpose: 'ADMISSION_ENTRANCE',
        scopeLevel: 'STATE',
        countryId: india.id,
        stateId: tn?.id ?? null,
        categoryId: exCat.id,
        authorityId: exAuth.id,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
    });

    const admAuth = await prisma.admissionAuthority.upsert({
      where: { code: 'QAP6-ADMAUTH' },
      update: { isActive: true },
      create: {
        code: 'QAP6-ADMAUTH',
        name: 'QA Phase 6 Counselling Authority',
        shortName: 'QAP6-CA',
        authorityScope: 'CENTRAL',
        countryId: india.id,
        isActive: true,
      },
    });
    const cycle = await prisma.admissionCycle.upsert({
      where: {
        academicSessionId_authorityId_cycleCode: {
          academicSessionId: sessionPrimary.id,
          authorityId: admAuth.id,
          cycleCode: 'QAP6-CYCLE-2026',
        },
      },
      update: { isActive: true },
      create: {
        cycleCode: 'QAP6-CYCLE-2026',
        cycleName: 'QA Phase 6 Admissions 2026',
        academicSessionId: sessionPrimary.id,
        authorityId: admAuth.id,
        stateId: tn?.id ?? null,
        isActive: true,
      },
    });

    for (const [offId, seats] of [
      [offAlpha.id, 180],
      [offBeta.id, 120],
      [offGamma.id, 90],
    ] as const) {
      await prisma.seatMatrix.upsert({
        where: {
          admissionCycleId_offeringId_academicSessionId: {
            admissionCycleId: cycle.id,
            offeringId: offId,
            academicSessionId: sessionPrimary.id,
          },
        },
        update: { totalApprovedSeats: seats },
        create: {
          admissionCycleId: cycle.id,
          offeringId: offId,
          academicSessionId: sessionPrimary.id,
          totalApprovedSeats: seats,
        },
      });
    }

    const cutoffCountAlpha = await prisma.historicalCutoff.count({
      where: { offeringId: offAlpha.id },
    });
    if (cutoffCountAlpha === 0) {
      // Even sample count (2 entries -> median of 1250 & 1350 = 1300)
      await prisma.historicalCutoff.createMany({
        data: [
          {
            offeringId: offAlpha.id,
            academicSessionId: sessionPrimary.id,
            examinationId: examMain.id,
            quotaId: quota.id,
            reservationCategoryId: resCat.id,
            cutoffType: 'ALL_INDIA_RANK',
            openingRank: 200,
            closingRank: 1250,
          },
          {
            offeringId: offAlpha.id,
            academicSessionId: sessionPrimary.id,
            examinationId: examMain.id,
            quotaId: quota.id,
            reservationCategoryId: resCat.id,
            cutoffType: 'ALL_INDIA_RANK',
            openingRank: 300,
            closingRank: 1350,
          },
        ],
      });
    }

    const cutoffCountBeta = await prisma.historicalCutoff.count({
      where: { offeringId: offBeta.id },
    });
    if (cutoffCountBeta === 0) {
      await prisma.historicalCutoff.create({
        data: {
          offeringId: offBeta.id,
          academicSessionId: sessionPrimary.id,
          examinationId: examMain.id,
          quotaId: quota.id,
          reservationCategoryId: resCat.id,
          cutoffType: 'ALL_INDIA_RANK',
          openingRank: 800,
          closingRank: 2400,
        },
      });
    }

    const cutoffCountGamma = await prisma.historicalCutoff.count({
      where: { offeringId: offGamma.id },
    });
    if (cutoffCountGamma === 0) {
      await prisma.historicalCutoff.create({
        data: {
          offeringId: offGamma.id,
          academicSessionId: sessionPrimary.id,
          examinationId: examAlt.id,
          quotaId: quota.id,
          reservationCategoryId: resCat.id,
          cutoffType: 'PERCENTILE',
          openingScore: 95.5,
          closingScore: 92.25,
        },
      });
    }

    // Placements: Alpha institution-wide vs Beta programme-specific (scope comparability check)
    const placementAlpha = await prisma.placementStatistics.findFirst({
      where: {
        institutionId: insts['qa-p6-inst-alpha'].id,
        offeringId: null,
        academicSessionId: sessionPrimary.id,
      },
    });
    if (!placementAlpha) {
      await prisma.placementStatistics.create({
        data: {
          institutionId: insts['qa-p6-inst-alpha'].id,
          offeringId: null,
          academicSessionId: sessionPrimary.id,
          eligibleStudents: 200,
          placedStudents: 189,
          medianCtc: 1450000,
          highestCtc: 4200000,
          averageCtc: 1580000,
        },
      });
    }
    const placementBeta = await prisma.placementStatistics.findFirst({
      where: {
        institutionId: insts['qa-p6-inst-beta'].id,
        offeringId: offBeta.id,
        academicSessionId: sessionPrimary.id,
      },
    });
    if (!placementBeta) {
      await prisma.placementStatistics.create({
        data: {
          institutionId: insts['qa-p6-inst-beta'].id,
          offeringId: offBeta.id,
          academicSessionId: sessionPrimary.id,
          eligibleStudents: 100,
          placedStudents: 88,
          medianCtc: 1120000,
          highestCtc: 3100000,
          averageCtc: 1210000,
        },
      });
    }

    // QA Students A and B
    const ensureStudent = async (
      email: string,
      mobile: string,
      pass: string,
      name: string,
    ) => {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) return existing;
      const passwordHash = await argon2.hash(pass, {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4,
      });
      const now = new Date();
      const user = await prisma.user.create({
        data: {
          email,
          mobileNumber: mobile,
          passwordHash,
          roleId: studentRole.id,
          accountStatus: 'ACTIVE',
          emailVerifiedAt: now,
          mobileVerifiedAt: now,
          passwordChangedAt: now,
        },
      });
      await prisma.userProfile.create({
        data: { userId: user.id, fullName: name },
      });
      await prisma.studentProfile.create({ data: { userId: user.id } });
      await prisma.userPreference.create({
        data: { userId: user.id, marketingOptIn: false },
      });
      return user;
    };

    const ensureAdmin = async (
      email: string,
      pass: string,
      name: string,
    ) => {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) return existing;
      const adminRole = await prisma.role.findUniqueOrThrow({
        where: { code: 'ADMIN' },
      });
      const passwordHash = await argon2.hash(pass, {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4,
      });
      const now = new Date();
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          roleId: adminRole.id,
          accountStatus: 'ACTIVE',
          emailVerifiedAt: now,
          passwordChangedAt: now,
        },
      });
      await prisma.userProfile.create({
        data: { userId: user.id, fullName: name },
      });
      await prisma.adminProfile.create({
        data: {
          userId: user.id,
          displayName: name,
          designation: 'QA Verification Admin',
        },
      });
      await prisma.userPreference.create({
        data: { userId: user.id, marketingOptIn: false },
      });
      return user;
    };

    await ensureAdmin(
      'qa.admin.p6@educareus.in',
      'Admin@Phase6QA!',
      'QA Phase 6 Admin',
    );

    const userA = await ensureStudent(
      'qa.student.p6a@educareus.in',
      '+919988006601',
      'Student@Phase6A!',
      'QA Comparison Student A',
    );
    await ensureStudent(
      'qa.student.p6b@educareus.in',
      '+919988006602',
      'Student@Phase6B!',
      'QA Comparison Student B',
    );

    // Seed 2 Shortlist items for Student A so Shortlist -> Compare Selected works immediately
    const profileA = await prisma.studentProfile.findUniqueOrThrow({
      where: { userId: userA.id },
    });
    for (const instKey of ['qa-p6-inst-alpha', 'qa-p6-inst-beta']) {
      const instId = insts[instKey].id;
      const exists = await prisma.studentShortlistItem.findFirst({
        where: {
          studentProfileId: profileA.id,
          entityType: 'INSTITUTION',
          institutionId: instId,
        },
      });
      if (!exists) {
        await prisma.studentShortlistItem.create({
          data: {
            studentProfileId: profileA.id,
            entityType: 'INSTITUTION',
            institutionId: instId,
            priority: 'HIGH',
          },
        });
      }
    }

    console.log('Seeded Phase 6 QA dataset successfully:');
    console.log({
      universities: Object.values(unis).map((u) => u.id),
      institutions: Object.values(insts).map((i) => `${i.slug}:${i.id}`),
      programmes: Object.values(progs).map((p) => `${p.code}:${p.id}`),
      offerings: [offAlpha.id, offBeta.id, offGamma.id],
      students: ['qa.student.p6a@educareus.in', 'qa.student.p6b@educareus.in'],
      admin: 'qa.admin.p6@educareus.in',
    });
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
