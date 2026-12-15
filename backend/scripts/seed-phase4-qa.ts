import 'dotenv/config';
import * as argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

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
      const qaProg = await prisma.programme.findFirst({
        where: { code: 'QA-P4-BTECH' },
      });
      if (qaProg) {
        const offerings = await prisma.programmeOffering.findMany({
          where: { programmeId: qaProg.id },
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
          await prisma.eligibilityRule.deleteMany({
            where: { offeringId: { in: offIds } },
          });
          await prisma.programmeOffering.deleteMany({
            where: { id: { in: offIds } },
          });
        }
        await prisma.programme.delete({ where: { id: qaProg.id } });
      }
      const qaCycle = await prisma.admissionCycle.findFirst({
        where: { cycleCode: 'QA-JOSAA-2026' },
      });
      if (qaCycle) {
        const schemes = await prisma.counsellingScheme.findMany({
          where: { admissionCycleId: qaCycle.id },
          select: { id: true },
        });
        const schemeIds = schemes.map((s) => s.id);
        if (schemeIds.length > 0) {
          await prisma.counsellingRound.deleteMany({
            where: { counsellingSchemeId: { in: schemeIds } },
          });
          await prisma.counsellingScheme.deleteMany({
            where: { id: { in: schemeIds } },
          });
        }
        await prisma.admissionCycle.delete({ where: { id: qaCycle.id } });
      }
      await prisma.admissionAuthority.deleteMany({
        where: { code: 'QA-JOSAA' },
      });
      await prisma.examination.deleteMany({
        where: { code: 'QA-P4-JEE' },
      });
      await prisma.examinationAuthority.deleteMany({
        where: { code: 'QA-P4-NTA' },
      });
      await prisma.examinationCategory.deleteMany({
        where: { code: 'QA-P4-CAT' },
      });
      await prisma.admissionQuota.deleteMany({ where: { code: 'QA-AIQ' } });
      await prisma.reservationCategory.deleteMany({
        where: { code: 'QA-GEN' },
      });
      await prisma.user.deleteMany({
        where: { email: 'qa.student.p4@educareus.in' },
      });
      console.log('Cleaned up Phase 4 QA admissions, fees, seats, and cutoffs.');
      return;
    }

    const india = await prisma.country.findFirst();
    const tn = await prisma.stateUnionTerritory.findFirst({
      where: { name: { equals: 'Tamil Nadu', mode: 'insensitive' } },
    });
    const session = await prisma.academicSession.findFirst({
      where: { isActive: true },
    });
    const ug = await prisma.educationLevel.findFirst({
      where: { name: { contains: 'Undergraduate', mode: 'insensitive' } },
    });
    const engStream = await prisma.stream.findFirst({
      where: { name: { contains: 'Engineering', mode: 'insensitive' } },
    });
    const qual = await prisma.qualification.findFirst({
      where: { isActive: true },
    });
    const studyMode = await prisma.studyMode.findFirst({
      where: { isActive: true },
    });
    const learningMode = await prisma.learningMode.findFirst({
      where: { isActive: true },
    });
    const iit = await prisma.educationalInstitution.findFirst({
      where: { slug: { contains: 'indian-institute-of-technology-madras' } },
    });

    if (
      !india ||
      !session ||
      !ug ||
      !engStream ||
      !qual ||
      !studyMode ||
      !learningMode ||
      !iit
    ) {
      throw new Error('Required master data not found.');
    }

    let campus = await prisma.institutionCampus.findFirst({
      where: { institutionId: iit.id },
    });
    if (!campus) {
      campus = await prisma.institutionCampus.create({
        data: {
          institution: { connect: { id: iit.id } },
          country: { connect: { id: india.id } },
          campusName: 'Main Campus',
          isMainCampus: true,
        },
      });
    }

    const prog = await prisma.programme.upsert({
      where: { code: 'QA-P4-BTECH' },
      update: { isActive: true },
      create: {
        code: 'QA-P4-BTECH',
        slug: 'qa-p4-btech',
        name: 'QA B.Tech Computer Science (Phase 4)',
        shortName: 'QA CSE',
        isActive: true,
        educationLevel: { connect: { id: ug.id } },
        stream: { connect: { id: engStream.id } },
        qualification: { connect: { id: qual.id } },
      },
    });

    let offering = await prisma.programmeOffering.findFirst({
      where: { institutionId: iit.id, programmeId: prog.id },
    });
    if (!offering) {
      offering = await prisma.programmeOffering.create({
        data: {
          institution: { connect: { id: iit.id } },
          campus: { connect: { id: campus.id } },
          programme: { connect: { id: prog.id } },
          studyMode: { connect: { id: studyMode.id } },
          learningMode: { connect: { id: learningMode.id } },
          academicSession: { connect: { id: session.id } },
          isActive: true,
        },
      });
    }

    const auth = await prisma.admissionAuthority.upsert({
      where: { code: 'QA-JOSAA' },
      update: { isActive: true },
      create: {
        code: 'QA-JOSAA',
        name: 'QA Joint Seat Allocation Authority',
        shortName: 'QA-JoSAA',
        authorityScope: 'CENTRAL',
        websiteUrl: 'https://josaa.nic.in/',
        country: { connect: { id: india.id } },
        ...(tn ? { state: { connect: { id: tn.id } } } : {}),
        isActive: true,
      },
    });

    const cycle = await prisma.admissionCycle.upsert({
      where: {
        academicSessionId_authorityId_cycleCode: {
          academicSessionId: session.id,
          authorityId: auth.id,
          cycleCode: 'QA-JOSAA-2026',
        },
      },
      update: { isActive: true },
      create: {
        cycleCode: 'QA-JOSAA-2026',
        cycleName: 'QA JoSAA Counselling 2026',
        academicSession: { connect: { id: session.id } },
        authority: { connect: { id: auth.id } },
        ...(tn ? { state: { connect: { id: tn.id } } } : {}),
        isActive: true,
      },
    });

    const scheme = await prisma.counsellingScheme.upsert({
      where: {
        admissionCycleId_schemeCode: {
          admissionCycleId: cycle.id,
          schemeCode: 'QA-JOSAA-MAIN',
        },
      },
      update: {},
      create: {
        admissionCycle: { connect: { id: cycle.id } },
        schemeCode: 'QA-JOSAA-MAIN',
        schemeName: 'QA Central Seat Allocation',
      },
    });

    const round = await prisma.counsellingRound.upsert({
      where: {
        counsellingSchemeId_roundNumber: {
          counsellingSchemeId: scheme.id,
          roundNumber: 1,
        },
      },
      update: {},
      create: {
        counsellingScheme: { connect: { id: scheme.id } },
        roundNumber: 1,
        roundName: 'Round 1',
        roundType: 'MAIN',
      },
    });

    const quota =
      (await prisma.admissionQuota.findFirst({ where: { isActive: true } })) ??
      (await prisma.admissionQuota.create({
        data: {
          code: 'QA-AIQ',
          name: 'All India Quota',
          scope: 'ALL_INDIA',
          isActive: true,
        },
      }));

    const resCat =
      (await prisma.reservationCategory.findFirst({
        where: { isActive: true },
      })) ??
      (await prisma.reservationCategory.create({
        data: {
          code: 'QA-GEN',
          name: 'General',
          isCentralCategory: true,
          isActive: true,
        },
      }));

    const examCat =
      (await prisma.examinationCategory.findFirst({
        where: { isActive: true },
      })) ??
      (await prisma.examinationCategory.create({
        data: { code: 'QA-P4-CAT', name: 'Engineering', isActive: true },
      }));

    const examAuth =
      (await prisma.examinationAuthority.findFirst({
        where: { isActive: true },
      })) ??
      (await prisma.examinationAuthority.create({
        data: {
          code: 'QA-P4-NTA',
          name: 'QA NTA',
          shortName: 'QA-NTA',
          scope: 'NATIONAL',
          countryId: india.id,
          isActive: true,
        },
      }));

    const exam = await prisma.examination.upsert({
      where: { code: 'QA-P4-JEE' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        code: 'QA-P4-JEE',
        slug: 'qa-p4-jee',
        name: 'QA JEE Advanced',
        shortName: 'QA JEE Adv',
        examPurpose: 'ADMISSION_ENTRANCE',
        scopeLevel: 'NATIONAL',
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        country: { connect: { id: india.id } },
        category: { connect: { id: examCat.id } },
        authority: { connect: { id: examAuth.id } },
      },
    });

    const existingFee = await prisma.feeStructure.findFirst({
      where: { offeringId: offering.id, academicSessionId: session.id },
    });
    if (!existingFee) {
      await prisma.feeStructure.create({
        data: {
          offering: { connect: { id: offering.id } },
          academicSession: { connect: { id: session.id } },
          quota: { connect: { id: quota.id } },
          reservationCategory: { connect: { id: resCat.id } },
          totalAnnualAmount: 200000,
          totalProgrammeAmount: 800000,
          currencyCode: 'INR',
        },
      });
    }

    const existingSeat = await prisma.seatMatrix.findFirst({
      where: {
        admissionCycleId: cycle.id,
        offeringId: offering.id,
        academicSessionId: session.id,
      },
    });
    if (!existingSeat) {
      await prisma.seatMatrix.create({
        data: {
          admissionCycle: { connect: { id: cycle.id } },
          offering: { connect: { id: offering.id } },
          academicSession: { connect: { id: session.id } },
          totalApprovedSeats: 120,
        },
      });
    }

    const existingCutoff = await prisma.historicalCutoff.findFirst({
      where: { offeringId: offering.id, academicSessionId: session.id },
    });
    if (!existingCutoff) {
      await prisma.historicalCutoff.create({
        data: {
          offering: { connect: { id: offering.id } },
          academicSession: { connect: { id: session.id } },
          examination: { connect: { id: exam.id } },
          counsellingRound: { connect: { id: round.id } },
          quota: { connect: { id: quota.id } },
          reservationCategory: { connect: { id: resCat.id } },
          cutoffType: 'ALL_INDIA_RANK',
          openingRank: 100,
          closingRank: 450,
        },
      });
    }

    const existingElig = await prisma.eligibilityRule.findFirst({
      where: { offeringId: offering.id },
    });
    if (!existingElig) {
      await prisma.eligibilityRule.create({
        data: {
          admissionCycle: { connect: { id: cycle.id } },
          offering: { connect: { id: offering.id } },
          programme: { connect: { id: prog.id } },
          minPercentage: 75,
          ruleDescription: 'Minimum 75% aggregate in Class 12 with PCM.',
        },
      });
    }

    const studentRole = await prisma.role.findFirst({
      where: { code: 'STUDENT' },
    });
    if (studentRole) {
      const existingStudent = await prisma.user.findUnique({
        where: { email: 'qa.student.p4@educareus.in' },
      });
      if (!existingStudent) {
        const passwordHash = await argon2.hash('Student@Phase4QA!', {
          type: argon2.argon2id,
          memoryCost: 65536,
          timeCost: 3,
          parallelism: 4,
        });
        const now = new Date();
        const studentUser = await prisma.user.create({
          data: {
            email: 'qa.student.p4@educareus.in',
            mobileNumber: '+919999004400',
            passwordHash,
            roleId: studentRole.id,
            accountStatus: 'ACTIVE',
            emailVerifiedAt: now,
            mobileVerifiedAt: now,
            passwordChangedAt: now,
          },
        });
        await prisma.userProfile.create({
          data: {
            userId: studentUser.id,
            fullName: 'QA Phase 4 Student',
          },
        });
        await prisma.studentProfile.create({
          data: {
            userId: studentUser.id,
            completionStatus: 'INCOMPLETE',
            completionPercentage: 20,
            pendingSections: [
              'basic_info',
              'location',
              'current_education',
              'academic_history',
              'education_preferences',
            ],
          },
        });
        await prisma.userPreference.create({
          data: {
            userId: studentUser.id,
            marketingOptIn: false,
          },
        });
      }
    }

    console.log(
      'Seeded Phase 4 QA cycle, fee (₹2,00,000/yr), seat matrix (120), cutoff (100-450), and eligibility.',
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
