import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

const QA_SLUGS = ['qa-medical-college-chennai', 'qa-draft-college'];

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
      await prisma.educationalInstitution.deleteMany({
        where: { slug: { in: QA_SLUGS } },
      });
      await prisma.programme.deleteMany({
        where: { code: 'QA-UI-PROG' },
      });
      console.log('Cleaned up Phase 1.2 QA institutions and leftover QA-UI-PROG.');
      return;
    }

    const india = await prisma.country.findFirst();
    const tn = await prisma.stateUnionTerritory.findFirst({
      where: { name: { equals: 'Tamil Nadu', mode: 'insensitive' } },
    });
    const chennai = tn
      ? await prisma.district.findFirst({
          where: { stateId: tn.id, name: { equals: 'Chennai', mode: 'insensitive' } },
        })
      : null;
    const medType = await prisma.institutionType.findFirst({
      where: { name: { contains: 'Medical', mode: 'insensitive' } },
    });
    const privOwn = await prisma.institutionOwnership.findFirst({
      where: { name: { contains: 'Private', mode: 'insensitive' } },
    });
    const vtu = await prisma.university.findFirst({
      where: { name: { contains: 'Visvesvaraya', mode: 'insensitive' } },
    });

    if (!india || !tn || !medType || !privOwn) {
      throw new Error('Required master data not found.');
    }

    await prisma.educationalInstitution.upsert({
      where: { slug: 'qa-medical-college-chennai' },
      update: {
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
      },
      create: {
        canonicalName: 'QA Medical College Chennai',
        shortName: 'QAMC',
        slug: 'qa-medical-college-chennai',
        establishedYear: 2010,
        isActive: true,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        country: { connect: { id: india.id } },
        state: { connect: { id: tn.id } },
        ...(chennai ? { district: { connect: { id: chennai.id } } } : {}),
        institutionType: { connect: { id: medType.id } },
        ownership: { connect: { id: privOwn.id } },
        ...(vtu ? { parentUniversity: { connect: { id: vtu.id } } } : {}),
      },
    });

    await prisma.educationalInstitution.upsert({
      where: { slug: 'qa-draft-college' },
      update: {
        isActive: true,
        publicationStatus: 'DRAFT',
        verificationStatus: 'VERIFIED',
      },
      create: {
        canonicalName: 'QA Draft College',
        shortName: 'QADC',
        slug: 'qa-draft-college',
        establishedYear: 2020,
        isActive: true,
        publicationStatus: 'DRAFT',
        verificationStatus: 'VERIFIED',
        country: { connect: { id: india.id } },
        state: { connect: { id: tn.id } },
        institutionType: { connect: { id: medType.id } },
        ownership: { connect: { id: privOwn.id } },
      },
    });

    console.log('Seeded QA Medical College Chennai (PUBLISHED) and QA Draft College (DRAFT).');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
