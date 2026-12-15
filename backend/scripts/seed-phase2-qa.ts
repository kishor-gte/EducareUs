import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

const QA_CODES = ['QA-BTECH-CSE', 'QA-MSC-DS', 'QA-DRAFT-PROG'];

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
      const qaProgs = await prisma.programme.findMany({
        where: { code: { in: QA_CODES } },
        select: { id: true },
      });
      const ids = qaProgs.map((p) => p.id);
      if (ids.length > 0) {
        await prisma.programmeOffering.deleteMany({
          where: { programmeId: { in: ids } },
        });
        await prisma.programme.deleteMany({
          where: { id: { in: ids } },
        });
      }
      await prisma.discipline.deleteMany({
        where: { code: 'QA-CS' },
      });
      console.log(`Cleaned up ${ids.length} QA programmes and their offerings.`);
      return;
    }

    const ug = await prisma.educationLevel.findFirst({
      where: { name: { contains: 'Undergraduate', mode: 'insensitive' } },
    });
    const pg = await prisma.educationLevel.findFirst({
      where: { name: { contains: 'Postgraduate', mode: 'insensitive' } },
    });
    const engStream = await prisma.stream.findFirst({
      where: { name: { contains: 'Engineering', mode: 'insensitive' } },
    });
    const sciStream = await prisma.stream.findFirst({
      where: { name: { contains: 'Science', mode: 'insensitive' } },
    });
    const qual = await prisma.qualification.findFirst({
      where: { isActive: true },
    });
    const qaDisc = engStream
      ? await prisma.discipline.upsert({
          where: { code: 'QA-CS' },
          update: { isActive: true },
          create: {
            code: 'QA-CS',
            slug: 'qa-computer-science',
            name: 'QA Computer Science',
            isActive: true,
          },
        })
      : null;
    const studyMode = await prisma.studyMode.findFirst({
      where: { isActive: true },
    });
    const iit = await prisma.educationalInstitution.findFirst({
      where: { slug: { contains: 'indian-institute-of-technology-madras' } },
    });

    const btech = await prisma.programme.upsert({
      where: { code: 'QA-BTECH-CSE' },
      update: { isActive: true },
      create: {
        code: 'QA-BTECH-CSE',
        slug: 'qa-btech-cse',
        name: 'QA B.Tech Computer Science',
        shortName: 'QA B.Tech CSE',
        description: 'Controlled QA Engineering programme for Phase 2 verification.',
        isActive: true,
        educationLevel: ug ? { connect: { id: ug.id } } : undefined,
        stream: engStream ? { connect: { id: engStream.id } } : undefined,
        discipline: qaDisc ? { connect: { id: qaDisc.id } } : undefined,
        qualification: qual ? { connect: { id: qual.id } } : undefined,
      },
    });

    await prisma.programme.upsert({
      where: { code: 'QA-MSC-DS' },
      update: { isActive: true },
      create: {
        code: 'QA-MSC-DS',
        slug: 'qa-msc-ds',
        name: 'QA M.Sc Data Science',
        shortName: 'QA M.Sc DS',
        description: 'Controlled QA Postgraduate Science programme.',
        isActive: true,
        educationLevel: pg ? { connect: { id: pg.id } } : undefined,
        stream: sciStream ? { connect: { id: sciStream.id } } : undefined,
        qualification: qual ? { connect: { id: qual.id } } : undefined,
      },
    });

    await prisma.programme.upsert({
      where: { code: 'QA-DRAFT-PROG' },
      update: { isActive: false },
      create: {
        code: 'QA-DRAFT-PROG',
        slug: 'qa-draft-prog',
        name: 'QA Draft Programme',
        shortName: 'QA Draft',
        isActive: false,
        educationLevel: ug ? { connect: { id: ug.id } } : undefined,
        stream: engStream ? { connect: { id: engStream.id } } : undefined,
        discipline: qaDisc ? { connect: { id: qaDisc.id } } : undefined,
        qualification: qual ? { connect: { id: qual.id } } : undefined,
      },
    });

    if (iit && studyMode) {
      let campus = await prisma.institutionCampus.findFirst({
        where: { institutionId: iit.id },
      });
      if (!campus) {
        campus = await prisma.institutionCampus.create({
          data: {
            institution: { connect: { id: iit.id } },
            country: { connect: { id: iit.countryId } },
            campusName: 'Main Campus',
            isMainCampus: true,
          },
        });
      }
      const session = await prisma.academicSession.findFirst({
        where: { isActive: true },
      });
      const learningMode = await prisma.learningMode.findFirst({
        where: { isActive: true },
      });
      const existingOffering = await prisma.programmeOffering.findFirst({
        where: { institutionId: iit.id, programmeId: btech.id },
      });
      if (!existingOffering && session && learningMode) {
        await prisma.programmeOffering.create({
          data: {
            institution: { connect: { id: iit.id } },
            campus: { connect: { id: campus.id } },
            programme: { connect: { id: btech.id } },
            studyMode: { connect: { id: studyMode.id } },
            learningMode: { connect: { id: learningMode.id } },
            academicSession: { connect: { id: session.id } },
            isActive: true,
          },
        });
      }
    }

    console.log('Seeded 3 QA programmes (2 active, 1 inactive/draft) + 1 offering at IIT Madras.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
