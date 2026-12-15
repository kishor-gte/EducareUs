import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

const QA_EXAM_CODES = [
  'QA-JEE-MAIN',
  'QA-KCET-ENG',
  'QA-DRAFT-EXAM',
  'QA-UI-EXAM',
];

async function main() {
  const cleanup = process.argv.includes('--cleanup');
  const dbUrl = process.env.DATABASE_URL ?? '';
  if (!dbUrl || (!dbUrl.includes('educareus_dev') && !dbUrl.includes('educareus_test'))) {
    throw new Error('Refusing to run against non-dev/non-test database.');
  }

  const pool = new Pool({ connectionString: dbUrl });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    if (cleanup) {
      const exams = await prisma.examination.findMany({
        where: { code: { in: QA_EXAM_CODES } },
        select: { id: true },
      });
      const ids = exams.map((e) => e.id);
      if (ids.length > 0) {
        const sessions = await prisma.examinationSession.findMany({
          where: { examinationId: { in: ids } },
          select: { id: true },
        });
        const sessionIds = sessions.map((s) => s.id);
        if (sessionIds.length > 0) {
          await prisma.examinationSchedule.deleteMany({
            where: { examSessionId: { in: sessionIds } },
          });
          await prisma.examinationFee.deleteMany({
            where: { examSessionId: { in: sessionIds } },
          });
          await prisma.examinationSession.deleteMany({
            where: { id: { in: sessionIds } },
          });
        }
        await prisma.examinationEligibility.deleteMany({
          where: { examinationId: { in: ids } },
        });
        await prisma.examinationPattern.deleteMany({
          where: { examinationId: { in: ids } },
        });
        await prisma.examination.deleteMany({
          where: { id: { in: ids } },
        });
      }
      await prisma.examinationAuthority.deleteMany({
        where: { code: 'QA-NTA' },
      });
      await prisma.examinationCategory.deleteMany({
        where: { code: 'QA-ENG-CAT' },
      });
      console.log(`Cleaned up ${ids.length} QA examinations and related sessions/schedules.`);
      return;
    }

    const india = await prisma.country.findFirst();
    const karnataka = await prisma.stateUnionTerritory.findFirst({
      where: { name: { equals: 'Karnataka', mode: 'insensitive' } },
    });
    const engCat =
      (await prisma.examinationCategory.findFirst({
        where: { name: { contains: 'Engineering', mode: 'insensitive' } },
      })) ??
      (await prisma.examinationCategory.findFirst()) ??
      (await prisma.examinationCategory.create({
        data: { code: 'QA-ENG-CAT', name: 'Engineering Entrance', isActive: true },
      }));
    const auth =
      (await prisma.examinationAuthority.findFirst({
        where: { isActive: true },
      })) ??
      (await prisma.examinationAuthority.create({
        data: {
          code: 'QA-NTA',
          name: 'QA National Testing Agency',
          shortName: 'QA-NTA',
          scope: 'NATIONAL',
          countryId: india!.id,
          isActive: true,
        },
      }));
    const session = await prisma.academicSession.findFirst({
      where: { isActive: true },
    });

    if (!india || !engCat || !auth || !session) {
      throw new Error('Required examination master data not found.');
    }

    const jee = await prisma.examination.upsert({
      where: { code: 'QA-JEE-MAIN' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QA-JEE-MAIN',
        slug: 'qa-jee-main',
        name: 'QA Joint Entrance Examination Main',
        shortName: 'QA JEE Main',
        examPurpose: 'ADMISSION_ENTRANCE',
        scopeLevel: 'NATIONAL',
        description:
          'Controlled QA national engineering entrance examination for Phase 3 verification.',
        officialUrl: 'https://jeemain.nta.nic.in/',
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        country: { connect: { id: india.id } },
        category: { connect: { id: engCat.id } },
        authority: { connect: { id: auth.id } },
      },
    });

    await prisma.examination.upsert({
      where: { code: 'QA-KCET-ENG' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QA-KCET-ENG',
        slug: 'qa-kcet-eng',
        name: 'QA Karnataka Common Entrance Test',
        shortName: 'QA KCET',
        examPurpose: 'ADMISSION_ENTRANCE',
        scopeLevel: 'STATE',
        description:
          'Controlled QA state-level entrance examination in Karnataka.',
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        country: { connect: { id: india.id } },
        ...(karnataka ? { state: { connect: { id: karnataka.id } } } : {}),
        category: { connect: { id: engCat.id } },
        authority: { connect: { id: auth.id } },
      },
    });

    await prisma.examination.upsert({
      where: { code: 'QA-DRAFT-EXAM' },
      update: {
        isActive: true,
        publicationStatus: 'DRAFT',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QA-DRAFT-EXAM',
        slug: 'qa-draft-exam',
        name: 'QA Draft Entrance Exam',
        shortName: 'QA Draft Exam',
        examPurpose: 'ADMISSION_ENTRANCE',
        scopeLevel: 'NATIONAL',
        isActive: true,
        publicationStatus: 'DRAFT',
        verificationStatus: 'VERIFIED',
        country: { connect: { id: india.id } },
        category: { connect: { id: engCat.id } },
        authority: { connect: { id: auth.id } },
      },
    });

    // Session + Schedules + Eligibility + Fee + Pattern for QA JEE Main
    const examSession = await prisma.examinationSession.upsert({
      where: {
        examinationId_academicSessionId_sessionCode: {
          examinationId: jee.id,
          academicSessionId: session.id,
          sessionCode: 'QA-S1-2026',
        },
      },
      update: { isActive: true },
      create: {
        examination: { connect: { id: jee.id } },
        academicSession: { connect: { id: session.id } },
        sessionCode: 'QA-S1-2026',
        sessionLabel: 'Session 1 (2026)',
        attemptNumber: 1,
        isActive: true,
      },
    });

    const existingSched = await prisma.examinationSchedule.findFirst({
      where: { examSessionId: examSession.id },
    });
    if (!existingSched) {
      await prisma.examinationSchedule.createMany({
        data: [
          {
            examSessionId: examSession.id,
            eventType: 'REGISTRATION',
            eventName: 'Online Registration Window',
            startDate: new Date('2026-12-10T00:00:00.000Z'),
            endDate: new Date('2026-12-25T23:59:59.000Z'),
            isTentative: false,
          },
          {
            examSessionId: examSession.id,
            eventType: 'EXAMINATION',
            eventName: 'Computer Based Exam Date',
            startDate: new Date('2026-12-28T09:00:00.000Z'),
            isTentative: true,
          },
          {
            examSessionId: examSession.id,
            eventType: 'RESULT',
            eventName: 'Result Declaration',
            startDate: null,
            isTentative: true,
          },
        ],
      });
    }

    const existingFee = await prisma.examinationFee.findFirst({
      where: { examSessionId: examSession.id },
    });
    if (!existingFee) {
      await prisma.examinationFee.create({
        data: {
          examSession: { connect: { id: examSession.id } },
          applicantCategoryLabel: 'General (Male)',
          amount: 1000,
          currencyCode: 'INR',
        },
      });
    }

    const existingElig = await prisma.examinationEligibility.findFirst({
      where: { examinationId: jee.id },
    });
    if (!existingElig) {
      await prisma.examinationEligibility.create({
        data: {
          examination: { connect: { id: jee.id } },
          minPercentage: 75,
          eligibilitySummary:
            'Passed Class 12 / equivalent with Physics, Chemistry, and Mathematics.',
        },
      });
    }

    const existingPattern = await prisma.examinationPattern.findFirst({
      where: { examinationId: jee.id },
    });
    if (!existingPattern) {
      await prisma.examinationPattern.create({
        data: {
          examination: { connect: { id: jee.id } },
          paperName: 'Paper 1 (B.E./B.Tech)',
          modeOfExam: 'CBT',
          durationMinutes: 180,
          totalQuestions: 90,
          totalMarks: 300,
          markingScheme: '+4 for correct, -1 for incorrect',
        },
      });
    }

    console.log('Seeded 3 QA examinations (2 published, 1 draft) + session schedules/fees/eligibility/pattern.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
