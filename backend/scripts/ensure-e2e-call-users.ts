import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import argon2 from 'argon2';
import { Pool } from 'pg';
import { PrismaClient } from '../src/generated/prisma/client';

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }
  const pool = new Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const passwordHash = await argon2.hash('TestPass@1234', {
    type: argon2.argon2id,
  });

  const [studentRole, counselorRole] = await Promise.all([
    prisma.role.findUnique({ where: { code: 'STUDENT' } }),
    prisma.role.findUnique({ where: { code: 'COUNSELOR' } }),
  ]);

  if (!studentRole || !counselorRole) {
    throw new Error('STUDENT or COUNSELOR role missing in DB');
  }

  const studentEmail = 'e2e.call.student@educareus.local';
  const counselorEmail = 'e2e.call.counselor@educareus.local';

  const counselor = await prisma.user.upsert({
    where: { email: counselorEmail },
    update: {
      passwordHash,
      accountStatus: 'ACTIVE',
      deletedAt: null,
      emailVerifiedAt: new Date(),
      mobileVerifiedAt: new Date(),
    },
    create: {
      email: counselorEmail,
      mobileNumber: '9900011221',
      passwordHash,
      roleId: counselorRole.id,
      accountStatus: 'ACTIVE',
      emailVerifiedAt: new Date(),
      mobileVerifiedAt: new Date(),
      userProfile: {
        create: { fullName: 'E2E Counselor' },
      },
    },
  });

  const student = await prisma.user.upsert({
    where: { email: studentEmail },
    update: {
      passwordHash,
      accountStatus: 'ACTIVE',
      deletedAt: null,
      emailVerifiedAt: new Date(),
      mobileVerifiedAt: new Date(),
    },
    create: {
      email: studentEmail,
      mobileNumber: '9900011222',
      passwordHash,
      roleId: studentRole.id,
      accountStatus: 'ACTIVE',
      emailVerifiedAt: new Date(),
      mobileVerifiedAt: new Date(),
      userProfile: {
        create: { fullName: 'E2E Student' },
      },
      studentProfile: {
        create: {
          completionStatus: 'BASIC',
          completionPercentage: 30,
        },
      },
    },
  });

  await prisma.counselorAssignment.upsert({
    where: { studentUserId: student.id },
    update: { counselorUserId: counselor.id },
    create: {
      studentUserId: student.id,
      counselorUserId: counselor.id,
    },
  });

  console.log(
    JSON.stringify({
      studentId: student.id,
      studentEmail,
      counselorId: counselor.id,
      counselorEmail,
    }),
  );

  await prisma.$disconnect();
  await pool.end();
}

void main();
