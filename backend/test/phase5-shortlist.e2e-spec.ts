import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import { config as loadDotenv } from 'dotenv';
import request from 'supertest';
import { bootstrapAdmin } from '../scripts/bootstrap-admin';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import type { ApiSuccessResponse } from '../src/common';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import { PasswordService } from '../src/infrastructure/security/password.service';
import { TotpService } from '../src/infrastructure/security/totp.service';

describe('EducareUs Phase 5 Student Shortlist & Bookmarks (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let redis: RedisService;
  let passwordService: PasswordService;
  let totpService: TotpService;

  const runSuffix = Date.now().toString().slice(-6);
  const studentAEmail = `p5.a.${runSuffix}@example.com`;
  const studentBEmail = `p5.b.${runSuffix}@example.com`;
  const studentPass = 'Student@Shortlist2026!';
  const adminEmail = `p5.admin.${runSuffix}@educareus.in`;
  const adminPass = 'Admin@Shortlist2026!';

  const createdUserIds: string[] = [];
  const createdInstIds: string[] = [];

  let studentAToken = '';
  let studentBToken = '';
  let adminToken = '';
  let pubInstId = '';
  let draftInstId = '';
  let savedItemId = '';
  let collectionId = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    loadDotenv({ path: resolve(process.cwd(), '.env.test'), override: true });
    const dbUrl = process.env.DATABASE_URL ?? '';
    if (!dbUrl.includes('educareus_test')) {
      throw new Error(
        `E2E safety guard triggered: expected educareus_test, got "${dbUrl}"`,
      );
    }

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app, { enableLogger: false, exportOpenApiSpec: false });
    await app.init();

    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    passwordService = app.get(PasswordService);
    totpService = app.get(TotpService);

    const client = redis.getClient();
    const authKeys = await client.keys('*auth:*');
    if (authKeys.length > 0) {
      const prefix = client.options.keyPrefix ?? '';
      const stripped = prefix
        ? authKeys.map((k) =>
            k.startsWith(prefix) ? k.slice(prefix.length) : k,
          )
        : authKeys;
      await client.del(...stripped);
    }

    const studentRole = await prisma.role.findFirstOrThrow({
      where: { code: 'STUDENT' },
    });
    const passwordHash = await passwordService.hash(studentPass);
    const now = new Date();

    const createVerifiedStudent = async (email: string, mobile: string) => {
      const u = await prisma.user.create({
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
        data: { userId: u.id, fullName: `Shortlist Student ${mobile}` },
      });
      await prisma.studentProfile.create({
        data: { userId: u.id },
      });
      createdUserIds.push(u.id);
      return u;
    };

    await createVerifiedStudent(studentAEmail, `+919901${runSuffix}`);
    await createVerifiedStudent(studentBEmail, `+919902${runSuffix}`);

    const loginResA = await request(app.getHttpServer())
      .post('/api/v1/auth/student/login')
      .send({ email: studentAEmail, password: studentPass })
      .expect(200);
    studentAToken = (
      loginResA.body as ApiSuccessResponse<{ accessToken: string }>
    ).data.accessToken;

    const loginResB = await request(app.getHttpServer())
      .post('/api/v1/auth/student/login')
      .send({ email: studentBEmail, password: studentPass })
      .expect(200);
    studentBToken = (
      loginResB.body as ApiSuccessResponse<{ accessToken: string }>
    ).data.accessToken;

    const boot = await bootstrapAdmin(prisma, {
      email: adminEmail,
      password: adminPass,
      name: 'Phase 5 Test Admin',
    });
    createdUserIds.push(boot.userId);

    const adminLoginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/admin/login')
      .send({ email: adminEmail, password: adminPass })
      .expect(200);
    const adminLoginData = (
      adminLoginRes.body as ApiSuccessResponse<{
        mfaRequired?: boolean;
        mfaSetupRequired?: boolean;
        challengeToken?: string;
        accessToken?: string;
      }>
    ).data;

    if (adminLoginData.accessToken) {
      adminToken = adminLoginData.accessToken;
    } else if (adminLoginData.challengeToken) {
      const setupRes = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/setup')
        .send({ challengeToken: adminLoginData.challengeToken })
        .expect(200);
      const secret = (setupRes.body as ApiSuccessResponse<{ secret: string }>)
        .data.secret;
      const totpCode = totpService.generateTokenAtCounter(
        secret,
        Math.floor(Date.now() / 30000),
      );
      const verifyRes = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/enrol/verify')
        .send({
          challengeToken: adminLoginData.challengeToken,
          code: totpCode,
        })
        .expect(200);
      adminToken = (
        verifyRes.body as ApiSuccessResponse<{ accessToken: string }>
      ).data.accessToken;
    }

    const [country, instType, ownership] = await Promise.all([
      prisma.country.findFirstOrThrow(),
      prisma.institutionType.findFirstOrThrow(),
      prisma.institutionOwnership.findFirstOrThrow(),
    ]);

    const pubInst = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `QA Phase 5 Published College ${runSuffix}`,
        shortName: `QAP5PUB-${runSuffix}`,
        slug: `qa-p5-pub-${runSuffix}`,
        countryId: country.id,
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    });
    pubInstId = pubInst.id;
    createdInstIds.push(pubInstId);

    const draftInst = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `QA Phase 5 Secret Draft ${runSuffix}`,
        shortName: `QAP5DFT-${runSuffix}`,
        slug: `qa-p5-draft-${runSuffix}`,
        countryId: country.id,
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        publicationStatus: 'DRAFT',
        verificationStatus: 'UNVERIFIED',
        isActive: true,
      },
    });
    draftInstId = draftInst.id;
    createdInstIds.push(draftInstId);
  });

  afterAll(async () => {
    if (prisma) {
      if (createdUserIds.length > 0) {
        await prisma.auditLog.deleteMany({
          where: { actorId: { in: createdUserIds } },
        });
        await prisma.user.deleteMany({
          where: { id: { in: createdUserIds } },
        });
      }
      if (createdInstIds.length > 0) {
        await prisma.educationalInstitution.deleteMany({
          where: { id: { in: createdInstIds } },
        });
      }
    }
    if (app) {
      await app.close();
    }
  });

  it('rejects unauthenticated and admin calls to student shortlist endpoints', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/students/me/shortlist/summary')
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist')
      .send({ entityType: 'INSTITUTION', entityId: pubInstId })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ entityType: 'INSTITUTION', entityId: pubInstId })
      .expect(403);
  });

  it('rejects saving draft, nonexistent, or invalid entities', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({ entityType: 'INSTITUTION', entityId: draftInstId })
      .expect(404);

    await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({
        entityType: 'INSTITUTION',
        entityId: 'not-a-valid-uuid',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({
        entityType: 'INSTITUTION',
        entityId: '11111111-1111-4111-8111-111111111111',
      })
      .expect(404);

    await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({ entityType: 'UNKNOWN_TYPE', entityId: pubInstId })
      .expect(400);
  });

  it('saves, prevents concurrent duplicates, manages collections/priority/notes with XSS strip, and enforces cross-student isolation', async () => {
    const [r1, r2] = await Promise.all([
      request(app.getHttpServer())
        .post('/api/v1/students/me/shortlist')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ entityType: 'INSTITUTION', entityId: pubInstId }),
      request(app.getHttpServer())
        .post('/api/v1/students/me/shortlist')
        .set('Authorization', `Bearer ${studentAToken}`)
        .send({ entityType: 'INSTITUTION', entityId: pubInstId }),
    ]);

    expect([200, 201]).toContain(r1.status);
    expect([200, 201]).toContain(r2.status);

    const listResA = await request(app.getHttpServer())
      .get('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    const itemsA = (listResA.body as ApiSuccessResponse<Array<{ id: string }>>)
      .data;
    expect(itemsA).toHaveLength(1);
    savedItemId = itemsA[0].id;

    // Create collection
    const colRes = await request(app.getHttpServer())
      .post('/api/v1/students/me/shortlist/collections')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({ name: `Target Colleges ${runSuffix}` })
      .expect(201);
    collectionId = (colRes.body as ApiSuccessResponse<{ id: string }>).data.id;

    // Update priority, sanitized notes, and collection
    const patchRes = await request(app.getHttpServer())
      .patch(`/api/v1/students/me/shortlist/${savedItemId}`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({
        priority: 'HIGH',
        notes: '  Check <script>alert(1)</script> hostel  ',
        collectionId,
      })
      .expect(200);
    const patched = (
      patchRes.body as ApiSuccessResponse<{
        priority: string;
        notes: string;
        collectionId: string;
      }>
    ).data;
    expect(patched.priority).toBe('HIGH');
    expect(patched.notes).toBe('Check scriptalert(1)/script hostel');
    expect(patched.collectionId).toBe(collectionId);

    // Cross-student isolation: Student B cannot read, update, or delete Student A's item/collection
    const listResB = await request(app.getHttpServer())
      .get('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentBToken}`)
      .expect(200);
    expect((listResB.body as ApiSuccessResponse<unknown[]>).data).toHaveLength(
      0,
    );

    await request(app.getHttpServer())
      .patch(`/api/v1/students/me/shortlist/${savedItemId}`)
      .set('Authorization', `Bearer ${studentBToken}`)
      .send({ notes: 'IDOR attempt' })
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/shortlist/${savedItemId}`)
      .set('Authorization', `Bearer ${studentBToken}`)
      .expect(404);

    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/shortlist/collections/${collectionId}`)
      .set('Authorization', `Bearer ${studentBToken}`)
      .expect(404);

    // Deleting collection as Student A preserves saved item
    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/shortlist/collections/${collectionId}`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);

    const afterColDel = await request(app.getHttpServer())
      .get('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    const preserved = (
      afterColDel.body as ApiSuccessResponse<
        Array<{ id: string; collectionId: string | null }>
      >
    ).data;
    expect(preserved).toHaveLength(1);
    expect(preserved[0].collectionId).toBeNull();
  });

  it('masks unavailable saved items when unpublished by admin, exposes aggregate admin stats without private notes, and handles idempotent removal', async () => {
    // Unpublish institution in DB
    await prisma.educationalInstitution.update({
      where: { id: pubInstId },
      data: {
        canonicalName: `HIDDEN DRAFT NAME ${runSuffix}`,
        publicationStatus: 'DRAFT',
      },
    });

    const unavailRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    const unavailItem = (
      unavailRes.body as ApiSuccessResponse<
        Array<{ availability: string; title: string; detailUrl: string | null }>
      >
    ).data[0];
    expect(unavailItem.availability).toBe('UNAVAILABLE');
    expect(unavailItem.title).toBe('Unavailable Institution');
    expect(unavailItem.detailUrl).toBeNull();

    // Republish restores availability & live name
    await prisma.educationalInstitution.update({
      where: { id: pubInstId },
      data: {
        canonicalName: `QA Phase 5 Updated College ${runSuffix}`,
        publicationStatus: 'PUBLISHED',
      },
    });

    const restoredRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/shortlist')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    const restoredItem = (
      restoredRes.body as ApiSuccessResponse<
        Array<{ availability: string; title: string; detailUrl: string | null }>
      >
    ).data[0];
    expect(restoredItem.availability).toBe('AVAILABLE');
    expect(restoredItem.title).toBe(`QA Phase 5 Updated College ${runSuffix}`);
    expect(restoredItem.detailUrl).toBe(`/colleges/qa-p5-pub-${runSuffix}`);

    // Admin analytics aggregates without private student notes
    const adminStatsRes = await request(app.getHttpServer())
      .get('/api/v1/admin/dashboard/statistics')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const adminStatsText = JSON.stringify(adminStatsRes.body);
    expect(adminStatsText).toContain('shortlistAnalytics');
    expect(adminStatsText).not.toContain('scriptalert(1)');

    // Remove by entity twice cleanly (second is idempotent without 500)
    await request(app.getHttpServer())
      .delete(
        `/api/v1/students/me/shortlist/by-entity/INSTITUTION/${pubInstId}`,
      )
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);

    const secondRemove = await request(app.getHttpServer())
      .delete(
        `/api/v1/students/me/shortlist/by-entity/INSTITUTION/${pubInstId}`,
      )
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    expect(
      (secondRemove.body as ApiSuccessResponse<{ removed: boolean }>).data
        .removed,
    ).toBe(false);
  });
});
