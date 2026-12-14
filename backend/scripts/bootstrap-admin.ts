import { config as loadDotenv } from 'dotenv';
import { PrismaPg } from '@prisma/adapter-pg';
import * as argon2 from 'argon2';
import { Pool } from 'pg';
import {
  AccountStatus,
  AuditOutcome,
  PrismaClient,
  SecurityEventSeverity,
} from '../src/generated/prisma/client';
import { seedRbacAndConsents } from '../prisma/seeds/rbac-seed';

function validateAdminPasswordStrength(password: string): void {
  if (password.length < 12 || password.length > 128) {
    throw new Error(
      'ADMIN_PASSWORD must be between 12 and 128 characters long.',
    );
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!hasUpper || !hasLower || !hasDigit || !hasSpecial) {
    throw new Error(
      'ADMIN_PASSWORD must contain uppercase, lowercase, numeric, and special characters.',
    );
  }
}

export interface BootstrapAdminInput {
  email: string;
  password: string;
  name: string;
}

export async function bootstrapAdmin(
  prisma: PrismaClient,
  input: BootstrapAdminInput,
): Promise<{ status: 'created' | 'already_exists'; userId: string }> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.name.trim();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }
  if (!displayName || displayName.length < 2) {
    throw new Error('ADMIN_NAME must be at least 2 characters.');
  }
  validateAdminPasswordStrength(input.password);

  await seedRbacAndConsents(prisma);

  const adminRole = await prisma.role.findUnique({
    where: { code: 'ADMIN' },
  });
  if (!adminRole) {
    throw new Error('ADMIN role is missing. Run seed first.');
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

  if (existing) {
    if (existing.role.code !== 'ADMIN') {
      throw new Error(
        `Refusing to elevate existing non-ADMIN account (${existing.role.code}) to ADMIN.`,
      );
    }
    return { status: 'already_exists', userId: existing.id };
  }

  const passwordHash = await argon2.hash(input.password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        roleId: adminRole.id,
        accountStatus: AccountStatus.ACTIVE,
        emailVerifiedAt: now,
        passwordChangedAt: now,
      },
    });

    await tx.userProfile.create({
      data: {
        userId: user.id,
        fullName: displayName,
      },
    });

    await tx.adminProfile.create({
      data: {
        userId: user.id,
        displayName,
        designation: 'System Administrator',
      },
    });

    await tx.userPreference.create({
      data: {
        userId: user.id,
        marketingOptIn: false,
      },
    });

    await tx.userSecurityEvent.create({
      data: {
        userId: user.id,
        eventType: 'ADMIN_BOOTSTRAPPED',
        severity: SecurityEventSeverity.INFO,
        description:
          'Administrator account provisioned via secure bootstrap CLI; TOTP MFA enrolment required.',
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: 'ADMIN',
        action: 'ADMIN_BOOTSTRAPPED',
        targetEntity: 'User',
        targetRecordId: user.id,
        outcome: AuditOutcome.SUCCESS,
        statusAfter: AccountStatus.ACTIVE,
        metadata: { mfaEnrolled: false },
      },
    });

    return user;
  });

  return { status: 'created', userId: created.id };
}

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  const email = process.env.ADMIN_EMAIL ?? '';
  const password = process.env.ADMIN_PASSWORD ?? '';
  const name = process.env.ADMIN_NAME ?? '';

  if (!databaseUrl) {
    throw new Error('DATABASE_URL must be set.');
  }
  if (!email || !password || !name) {
    throw new Error(
      'ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME environment variables are required.',
    );
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    const result = await bootstrapAdmin(prisma, { email, password, name });
    console.log(
      `Admin bootstrap completed: status=${result.status}, userId=${result.userId}. MFA enrolment is required on login before privileged production access.`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

const isDirectExecution =
  typeof require !== 'undefined' && require.main === module;

if (isDirectExecution) {
  loadDotenv({ quiet: true });
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Admin bootstrap failed: ${message}`);
    process.exit(1);
  });
}
