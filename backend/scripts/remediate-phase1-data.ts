import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

const TN_DISTRICTS = [
  'Ariyalur',
  'Chengalpattu',
  'Chennai',
  'Coimbatore',
  'Cuddalore',
  'Dharmapuri',
  'Dindigul',
  'Erode',
  'Kallakurichi',
  'Kanchipuram',
  'Kanyakumari',
  'Karur',
  'Krishnagiri',
  'Madurai',
  'Mayiladuthurai',
  'Nagapattinam',
  'Namakkal',
  'Nilgiris',
  'Perambalur',
  'Pudukkottai',
  'Ramanathapuram',
  'Ranipet',
  'Salem',
  'Sivaganga',
  'Tenkasi',
  'Thanjavur',
  'Theni',
  'Thoothukudi',
  'Tiruchirappalli',
  'Tirunelveli',
  'Tirupathur',
  'Tiruppur',
  'Tiruvallur',
  'Tiruvannamalai',
  'Tiruvarur',
  'Vellore',
  'Viluppuram',
  'Virudhunagar',
];

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const dbUrl = process.env.DATABASE_URL ?? '';
  if (!dbUrl || (!dbUrl.includes('educareus_dev') && !dbUrl.includes('educareus_test'))) {
    throw new Error('Refusing to run against non-dev/non-test database.');
  }

  const pool = new Pool({ connectionString: dbUrl });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log(`Running Phase 1.1 data remediation (dryRun=${dryRun})...`);

    // 1. IIT Madras classification
    const iit = await prisma.educationalInstitution.findFirst({
      where: { slug: { contains: 'indian-institute-of-technology-madras' } },
      include: { institutionType: true, ownership: true },
    });
    const engType = await prisma.institutionType.findFirst({
      where: {
        OR: [
          { code: 'ENGINEERING' },
          { name: { contains: 'Engineering', mode: 'insensitive' } },
        ],
      },
    });
    const centralOwn = await prisma.institutionOwnership.findFirst({
      where: {
        OR: [
          { code: 'CENTRAL_GOVT' },
          { name: { contains: 'Central Government', mode: 'insensitive' } },
        ],
      },
    });

    if (iit && (engType || centralOwn)) {
      console.log(
        `IIT Madras before: type=${iit.institutionType?.name}, ownership=${iit.ownership?.name}`,
      );
      if (!dryRun) {
        await prisma.educationalInstitution.update({
          where: { id: iit.id },
          data: {
            ...(engType ? { institutionTypeId: engType.id } : {}),
            ...(centralOwn ? { ownershipId: centralOwn.id } : {}),
          },
        });
      }
      console.log(
        `IIT Madras after: type=${engType?.name}, ownership=${centralOwn?.name}`,
      );
    }

    // 2. VTU state relationship
    const vtu = await prisma.university.findFirst({
      where: { name: { contains: 'Visvesvaraya', mode: 'insensitive' } },
      include: { state: true },
    });
    const karnataka = await prisma.stateUnionTerritory.findFirst({
      where: { name: { equals: 'Karnataka', mode: 'insensitive' } },
    });
    if (vtu && karnataka) {
      console.log(`VTU state before: ${vtu.state?.name ?? 'None'}`);
      if (!dryRun && vtu.stateId !== karnataka.id) {
        await prisma.university.update({
          where: { id: vtu.id },
          data: { stateId: karnataka.id },
        });
      }
      console.log(`VTU state after: ${karnataka.name}`);
    }

    // 3. Tamil Nadu 38 districts
    const tn = await prisma.stateUnionTerritory.findFirst({
      where: { name: { equals: 'Tamil Nadu', mode: 'insensitive' } },
    });
    if (tn) {
      let added = 0;
      for (const name of TN_DISTRICTS) {
        const exists = await prisma.district.findFirst({
          where: { stateId: tn.id, name: { equals: name, mode: 'insensitive' } },
        });
        if (!exists) {
          if (!dryRun) {
            await prisma.district.create({
              data: { stateId: tn.id, name, isActive: true },
            });
          }
          added++;
        }
      }
      const totalTn = await prisma.district.count({ where: { stateId: tn.id } });
      console.log(`Tamil Nadu districts added: ${added}, total: ${totalTn}`);
    }
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
