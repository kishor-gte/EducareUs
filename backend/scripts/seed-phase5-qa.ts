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
    'qa.student.p5a@educareus.in',
    'qa.student.p5b@educareus.in',
  ];
  const qaInstSlugs = ['qa-p5-college-alpha', 'qa-p5-college-beta'];
  const qaUniSlugs = ['qa-p5-university-main'];
  const qaProgCodes = ['QAP5-BTECH', 'QAP5-MBBS'];
  const qaExamCodes = ['QAP5-EXAM-MAIN', 'QAP5-EXAM-ALT'];

  try {
    if (cleanup) {
      const users = await prisma.user.findMany({
        where: { email: { in: qaEmails } },
        select: { id: true },
      });
      const userIds = users.map((u) => u.id);
      if (userIds.length > 0) {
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
        await prisma.historicalCutoff.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.seatMatrix.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.feeStructure.deleteMany({
          where: { offeringId: { in: offIds } },
        });
        await prisma.programmeOffering.deleteMany({
          where: { id: { in: offIds } },
        });
      }
      if (instIds.length > 0) {
        await prisma.institutionCampus.deleteMany({
          where: { institutionId: { in: instIds } },
        });
        await prisma.educationalInstitution.deleteMany({
          where: { id: { in: instIds } },
        });
      }
      if (progIds.length > 0) {
        await prisma.programme.deleteMany({ where: { id: { in: progIds } } });
      }
      await prisma.university.deleteMany({
        where: { slug: { in: qaUniSlugs } },
      });

      const exams = await prisma.examination.findMany({
        where: { code: { in: qaExamCodes } },
        select: { id: true },
      });
      const examIds = exams.map((e) => e.id);
      if (examIds.length > 0) {
        const examSessions = await prisma.examinationSession.findMany({
          where: { examinationId: { in: examIds } },
          select: { id: true },
        });
        const esIds = examSessions.map((es) => es.id);
        if (esIds.length > 0) {
          await prisma.examinationSchedule.deleteMany({
            where: { examSessionId: { in: esIds } },
          });
          await prisma.examinationSession.deleteMany({
            where: { id: { in: esIds } },
          });
        }
        await prisma.examination.deleteMany({ where: { id: { in: examIds } } });
      }
      await prisma.examinationAuthority.deleteMany({
        where: { code: 'QAP5-EXAUTH' },
      });
      await prisma.examinationCategory.deleteMany({
        where: { code: 'QAP5-EXCAT' },
      });

      await prisma.admissionCycle.deleteMany({
        where: { cycleCode: 'QAP5-CYCLE-2026' },
      });
      await prisma.admissionAuthority.deleteMany({
        where: { code: 'QAP5-ADMAUTH' },
      });
      console.log(
        'Cleaned up Phase 5 QA entities, students, and shortlist records.',
      );
      return;
    }

    const [
      india,
      tn,
      instType,
      ownership,
      ug,
      engStream,
      qual,
      studyMode,
      learningMode,
      session,
      quota,
      resCat,
      studentRole,
    ] = await Promise.all([
      prisma.country.findFirstOrThrow(),
      prisma.stateUnionTerritory.findFirst({
        where: { name: { contains: 'Tamil Nadu', mode: 'insensitive' } },
      }),
      prisma.institutionType.findFirstOrThrow({ where: { isActive: true } }),
      prisma.institutionOwnership.findFirstOrThrow({
        where: { isActive: true },
      }),
      prisma.educationLevel.findFirstOrThrow({
        where: { name: { contains: 'Undergraduate', mode: 'insensitive' } },
      }),
      prisma.stream.findFirstOrThrow({ where: { isActive: true } }),
      prisma.qualification.findFirstOrThrow({ where: { isActive: true } }),
      prisma.studyMode.findFirstOrThrow({ where: { isActive: true } }),
      prisma.learningMode.findFirstOrThrow({ where: { isActive: true } }),
      prisma.academicSession.findFirstOrThrow({ where: { isActive: true } }),
      prisma.admissionQuota.findFirstOrThrow({ where: { isActive: true } }),
      prisma.reservationCategory.findFirstOrThrow({
        where: { isActive: true },
      }),
      prisma.role.findFirstOrThrow({ where: { code: 'STUDENT' } }),
    ]);

    const uni = await prisma.university.upsert({
      where: { slug: 'qa-p5-university-main' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        name: 'QA Phase 5 Technical University',
        shortName: 'QAP5U',
        slug: 'qa-p5-university-main',
        universityCategory: 'STATE_UNIVERSITY',
        countryId: india.id,
        stateId: tn?.id ?? null,
        establishedYear: 1998,
        websiteUrl: 'https://qap5-university.example.in',
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
    });

    const instAlpha = await prisma.educationalInstitution.upsert({
      where: { slug: 'qa-p5-college-alpha' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        canonicalName: 'QA Phase 5 Alpha Engineering College',
      },
      create: {
        canonicalName: 'QA Phase 5 Alpha Engineering College',
        shortName: 'QAP5 Alpha',
        slug: 'qa-p5-college-alpha',
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        parentUniversityId: uni.id,
        countryId: india.id,
        stateId: tn?.id ?? null,
        establishedYear: 2005,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
    });

    const instBeta = await prisma.educationalInstitution.upsert({
      where: { slug: 'qa-p5-college-beta' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        canonicalName: 'QA Phase 5 Beta Medical & Science Institute',
        shortName: 'QAP5 Beta',
        slug: 'qa-p5-college-beta',
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        countryId: india.id,
        stateId: tn?.id ?? null,
        establishedYear: 2010,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
    });

    const ensureCampus = async (instId: string) => {
      const existing = await prisma.institutionCampus.findFirst({
        where: { institutionId: instId },
      });
      if (existing) return existing;
      return prisma.institutionCampus.create({
        data: {
          institutionId: instId,
          countryId: india.id,
          stateId: tn?.id ?? null,
          campusName: 'Main Campus',
          isMainCampus: true,
        },
      });
    };
    const campusAlpha = await ensureCampus(instAlpha.id);
    const campusBeta = await ensureCampus(instBeta.id);

    const progBtech = await prisma.programme.upsert({
      where: { code: 'QAP5-BTECH' },
      update: { isActive: true },
      create: {
        code: 'QAP5-BTECH',
        slug: 'qap5-btech',
        name: 'QA Phase 5 B.Tech Robotics & AI',
        shortName: 'QAP5 B.Tech AI',
        isActive: true,
        educationLevelId: ug.id,
        streamId: engStream.id,
        qualificationId: qual.id,
      },
    });

    const progMbbs = await prisma.programme.upsert({
      where: { code: 'QAP5-MBBS' },
      update: { isActive: true },
      create: {
        code: 'QAP5-MBBS',
        slug: 'qap5-mbbs',
        name: 'QA Phase 5 Integrated Sciences',
        shortName: 'QAP5 Sciences',
        isActive: true,
        educationLevelId: ug.id,
        streamId: engStream.id,
        qualificationId: qual.id,
      },
    });

    const ensureOffering = async (
      instId: string,
      campusId: string,
      programmeId: string,
    ) => {
      const existing = await prisma.programmeOffering.findFirst({
        where: { institutionId: instId, programmeId },
      });
      if (existing) return existing;
      return prisma.programmeOffering.create({
        data: {
          institutionId: instId,
          campusId,
          programmeId,
          academicSessionId: session.id,
          studyModeId: studyMode.id,
          learningModeId: learningMode.id,
          totalIntake: 120,
          isActive: true,
        },
      });
    };

    const offAlpha = await ensureOffering(
      instAlpha.id,
      campusAlpha.id,
      progBtech.id,
    );
    await ensureOffering(instBeta.id, campusBeta.id, progMbbs.id);

    const exCat = await prisma.examinationCategory.upsert({
      where: { code: 'QAP5-EXCAT' },
      update: { isActive: true },
      create: {
        code: 'QAP5-EXCAT',
        name: 'QA Phase 5 Entrance',
        isActive: true,
      },
    });
    const exAuth = await prisma.examinationAuthority.upsert({
      where: { code: 'QAP5-EXAUTH' },
      update: { isActive: true },
      create: {
        code: 'QAP5-EXAUTH',
        name: 'QA Phase 5 Exam Board',
        shortName: 'QAP5-EB',
        scope: 'NATIONAL',
        countryId: india.id,
        isActive: true,
      },
    });

    const examMain = await prisma.examination.upsert({
      where: { code: 'QAP5-EXAM-MAIN' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QAP5-EXAM-MAIN',
        slug: 'qap5-exam-main',
        name: 'QA Phase 5 National Entrance Test',
        shortName: 'QAP5-NET',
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

    await prisma.examination.upsert({
      where: { code: 'QAP5-EXAM-ALT' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QAP5-EXAM-ALT',
        slug: 'qap5-exam-alt',
        name: 'QA Phase 5 State Aptitude Test',
        shortName: 'QAP5-SAT',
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

    let exSession = await prisma.examinationSession.findFirst({
      where: { examinationId: examMain.id, academicSessionId: session.id },
    });
    if (!exSession) {
      exSession = await prisma.examinationSession.create({
        data: {
          examinationId: examMain.id,
          academicSessionId: session.id,
          sessionCode: 'QAP5-2026-S1',
          sessionLabel: '2026 Session 1',
          isActive: true,
        },
      });
    }
    const existingSched = await prisma.examinationSchedule.findFirst({
      where: { examSessionId: exSession.id },
    });
    if (!existingSched) {
      const today = new Date();
      await prisma.examinationSchedule.create({
        data: {
          examSessionId: exSession.id,
          eventType: 'EXAMINATION',
          eventName: 'QAP5-NET Computer Based Exam',
          startDate: new Date(
            Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 18, 9, 0, 0),
          ),
          endDate: new Date(
            Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 18, 12, 0, 0),
          ),
        },
      });
    }

    const admAuth = await prisma.admissionAuthority.upsert({
      where: { code: 'QAP5-ADMAUTH' },
      update: { isActive: true },
      create: {
        code: 'QAP5-ADMAUTH',
        name: 'QA Phase 5 Admissions Council',
        shortName: 'QAP5-AC',
        authorityScope: 'CENTRAL',
        countryId: india.id,
        isActive: true,
      },
    });

    await prisma.admissionCycle.upsert({
      where: {
        academicSessionId_authorityId_cycleCode: {
          academicSessionId: session.id,
          authorityId: admAuth.id,
          cycleCode: 'QAP5-CYCLE-2026',
        },
      },
      update: { isActive: true },
      create: {
        cycleCode: 'QAP5-CYCLE-2026',
        cycleName: 'QA Phase 5 Central Admissions 2026',
        academicSessionId: session.id,
        authorityId: admAuth.id,
        stateId: tn?.id ?? null,
        isActive: true,
      },
    });

    const existingCutoff = await prisma.historicalCutoff.findFirst({
      where: { offeringId: offAlpha.id, academicSessionId: session.id },
    });
    if (!existingCutoff) {
      await prisma.historicalCutoff.create({
        data: {
          offeringId: offAlpha.id,
          academicSessionId: session.id,
          examinationId: examMain.id,
          quotaId: quota.id,
          reservationCategoryId: resCat.id,
          cutoffType: 'ALL_INDIA_RANK',
          openingRank: 250,
          closingRank: 1150,
        },
      });
    }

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

    await ensureStudent(
      'qa.student.p5a@educareus.in',
      '+919988005501',
      'Student@Phase5A!',
      'QA Shortlist Student A',
    );
    await ensureStudent(
      'qa.student.p5b@educareus.in',
      '+919988005502',
      'Student@Phase5B!',
      'QA Shortlist Student B',
    );

    console.log('Seeded Phase 5 QA entities & students A/B.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
