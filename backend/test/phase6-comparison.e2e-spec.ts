import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import { config as loadDotenv } from 'dotenv';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import type { ApiSuccessResponse } from '../src/common';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import { PasswordService } from '../src/infrastructure/security/password.service';

describe('EducareUs Phase 6 Comparison Intelligence (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let redis: RedisService;
  let passwordService: PasswordService;

  const runSuffix = Date.now().toString().slice(-6);
  const studentAEmail = `p6.a.${runSuffix}@example.com`;
  const studentBEmail = `p6.b.${runSuffix}@example.com`;
  const studentPass = 'Student@Compare2026!';

  const createdUserIds: string[] = [];
  const createdInstIds: string[] = [];
  const createdUniIds: string[] = [];
  const createdProgIds: string[] = [];
  const createdOffIds: string[] = [];

  let studentAToken = '';
  let studentBToken = '';
  let inst1Id = '';
  let inst2Id = '';
  let draftInstId = '';
  let uni1Id = '';
  let uni2Id = '';
  let prog1Id = '';
  let prog2Id = '';
  let off1Id = '';
  let off2Id = '';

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
    const hash = await passwordService.hash(studentPass);
    const now = new Date();

    const makeStudent = async (email: string, mobile: string) => {
      const u = await prisma.user.create({
        data: {
          email,
          mobileNumber: mobile,
          passwordHash: hash,
          roleId: studentRole.id,
          accountStatus: 'ACTIVE',
          emailVerifiedAt: now,
          mobileVerifiedAt: now,
          passwordChangedAt: now,
        },
      });
      await prisma.userProfile.create({
        data: { userId: u.id, fullName: `Compare Student ${mobile}` },
      });
      await prisma.studentProfile.create({ data: { userId: u.id } });
      createdUserIds.push(u.id);
    };

    await makeStudent(studentAEmail, `+919801${runSuffix}`);
    await makeStudent(studentBEmail, `+919802${runSuffix}`);

    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/student/login')
      .send({ email: studentAEmail, password: studentPass })
      .expect(200);
    studentAToken = (loginA.body as ApiSuccessResponse<{ accessToken: string }>)
      .data.accessToken;

    const loginB = await request(app.getHttpServer())
      .post('/api/v1/auth/student/login')
      .send({ email: studentBEmail, password: studentPass })
      .expect(200);
    studentBToken = (loginB.body as ApiSuccessResponse<{ accessToken: string }>)
      .data.accessToken;

    const [
      country,
      instType,
      ownership,
      ug,
      stream,
      qual,
      studyMode,
      learningMode,
      session,
    ] = await Promise.all([
      prisma.country.findFirstOrThrow(),
      prisma.institutionType.findFirstOrThrow(),
      prisma.institutionOwnership.findFirstOrThrow(),
      prisma.educationLevel.findFirstOrThrow(),
      prisma.stream.findFirstOrThrow(),
      prisma.qualification.findFirstOrThrow(),
      prisma.studyMode.findFirstOrThrow(),
      prisma.learningMode.findFirstOrThrow(),
      prisma.academicSession.findFirstOrThrow(),
    ]);

    const u1 = await prisma.university.create({
      data: {
        name: `P6 Test University One ${runSuffix}`,
        slug: `p6-uni-1-${runSuffix}`,
        universityCategory: 'CENTRAL_UNIVERSITY',
        countryId: country.id,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    });
    const u2 = await prisma.university.create({
      data: {
        name: `P6 Test University Two ${runSuffix}`,
        slug: `p6-uni-2-${runSuffix}`,
        universityCategory: 'STATE_UNIVERSITY',
        countryId: country.id,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    });
    uni1Id = u1.id;
    uni2Id = u2.id;
    createdUniIds.push(uni1Id, uni2Id);

    const i1 = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `P6 College One ${runSuffix}`,
        slug: `p6-inst-1-${runSuffix}`,
        countryId: country.id,
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        parentUniversityId: uni1Id,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    });
    const i2 = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `P6 College Two ${runSuffix}`,
        slug: `p6-inst-2-${runSuffix}`,
        countryId: country.id,
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        parentUniversityId: uni2Id,
        publicationStatus: 'PUBLISHED',
        verificationStatus: 'VERIFIED',
        isActive: true,
      },
    });
    const iDraft = await prisma.educationalInstitution.create({
      data: {
        canonicalName: `P6 Draft College ${runSuffix}`,
        slug: `p6-inst-draft-${runSuffix}`,
        countryId: country.id,
        institutionTypeId: instType.id,
        ownershipId: ownership.id,
        publicationStatus: 'DRAFT',
        verificationStatus: 'UNVERIFIED',
        isActive: true,
      },
    });
    inst1Id = i1.id;
    inst2Id = i2.id;
    draftInstId = iDraft.id;
    createdInstIds.push(inst1Id, inst2Id, draftInstId);

    const c1 = await prisma.institutionCampus.create({
      data: {
        institutionId: inst1Id,
        countryId: country.id,
        campusName: 'Campus 1',
        isMainCampus: true,
      },
    });
    const c2 = await prisma.institutionCampus.create({
      data: {
        institutionId: inst2Id,
        countryId: country.id,
        campusName: 'Campus 2',
        isMainCampus: true,
      },
    });

    const p1 = await prisma.programme.create({
      data: {
        code: `P6-PROG-1-${runSuffix}`,
        slug: `p6-prog-1-${runSuffix}`,
        name: `P6 Engineering One ${runSuffix}`,
        educationLevelId: ug.id,
        streamId: stream.id,
        qualificationId: qual.id,
        isActive: true,
      },
    });
    const p2 = await prisma.programme.create({
      data: {
        code: `P6-PROG-2-${runSuffix}`,
        slug: `p6-prog-2-${runSuffix}`,
        name: `P6 Engineering Two ${runSuffix}`,
        educationLevelId: ug.id,
        streamId: stream.id,
        qualificationId: qual.id,
        isActive: true,
      },
    });
    prog1Id = p1.id;
    prog2Id = p2.id;
    createdProgIds.push(prog1Id, prog2Id);

    const o1 = await prisma.programmeOffering.create({
      data: {
        institutionId: inst1Id,
        campusId: c1.id,
        programmeId: prog1Id,
        academicSessionId: session.id,
        studyModeId: studyMode.id,
        learningModeId: learningMode.id,
        totalIntake: 90,
        isActive: true,
      },
    });
    const o2 = await prisma.programmeOffering.create({
      data: {
        institutionId: inst2Id,
        campusId: c2.id,
        programmeId: prog2Id,
        academicSessionId: session.id,
        studyModeId: studyMode.id,
        learningModeId: learningMode.id,
        totalIntake: 120,
        isActive: true,
      },
    });
    off1Id = o1.id;
    off2Id = o2.id;
    createdOffIds.push(off1Id, off2Id);

    await prisma.feeStructure.create({
      data: {
        offeringId: off1Id,
        academicSessionId: session.id,
        totalAnnualAmount: 140000,
        totalProgrammeAmount: 560000,
      },
    });
    await prisma.feeStructure.create({
      data: {
        offeringId: off2Id,
        academicSessionId: session.id,
        totalAnnualAmount: 210000,
        totalProgrammeAmount: 840000,
      },
    });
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
      if (createdOffIds.length > 0) {
        await prisma.feeStructure.deleteMany({
          where: { offeringId: { in: createdOffIds } },
        });
        await prisma.programmeOffering.deleteMany({
          where: { id: { in: createdOffIds } },
        });
      }
      if (createdInstIds.length > 0) {
        await prisma.institutionCampus.deleteMany({
          where: { institutionId: { in: createdInstIds } },
        });
        await prisma.educationalInstitution.deleteMany({
          where: { id: { in: createdInstIds } },
        });
      }
      if (createdProgIds.length > 0) {
        await prisma.programme.deleteMany({
          where: { id: { in: createdProgIds } },
        });
      }
      if (createdUniIds.length > 0) {
        await prisma.university.deleteMany({
          where: { id: { in: createdUniIds } },
        });
      }
    }
    if (app) {
      await app.close();
    }
  });

  it('compares all 4 modes publicly with comparable fee highlighting and blocks drafts & duplicates', async () => {
    // Reject duplicates, <2, and draft institutions
    await request(app.getHttpServer())
      .post('/api/v1/public/compare')
      .send({ mode: 'INSTITUTION', entityIds: [inst1Id, inst1Id] })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/public/compare')
      .send({ mode: 'INSTITUTION', entityIds: [inst1Id, draftInstId] })
      .expect(404);

    // Institution comparison with lower fee highlight
    const instRes = await request(app.getHttpServer())
      .post('/api/v1/public/compare')
      .send({ mode: 'INSTITUTION', entityIds: [inst1Id, inst2Id] })
      .expect(200);
    const instData = (
      instRes.body as ApiSuccessResponse<{
        entities: Array<{ title: string }>;
        sections: Array<{
          id: string;
          rows: Array<{
            key: string;
            cells: Array<{ highlight?: string }>;
          }>;
        }>;
      }>
    ).data;
    expect(instData.entities).toHaveLength(2);
    const feeRow = instData.sections
      .find((s) => s.id === 'fees')
      ?.rows.find((r) => r.key === 'annual_fee');
    expect(feeRow?.cells[0].highlight).toBe('LOWER_FEE');
    expect(feeRow?.cells[1].highlight).toBeUndefined();

    // University, Programme, and Offering modes all return 200
    await request(app.getHttpServer())
      .post('/api/v1/public/compare')
      .send({ mode: 'UNIVERSITY', entityIds: [uni1Id, uni2Id] })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/public/compare')
      .send({ mode: 'PROGRAMME', entityIds: [prog1Id, prog2Id] })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/public/compare')
      .send({ mode: 'PROGRAMME_OFFERING', entityIds: [off1Id, off2Id] })
      .expect(200);
  });

  it('persists saved comparisons, enforces student ownership, and masks unpublished entities', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/students/me/comparisons')
      .send({
        name: 'Guest Unauth',
        mode: 'INSTITUTION',
        entityIds: [inst1Id, inst2Id],
      })
      .expect(401);

    const saveRes = await request(app.getHttpServer())
      .post('/api/v1/students/me/comparisons')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({
        name: `Top Colleges ${runSuffix}`,
        mode: 'INSTITUTION',
        entityIds: [inst1Id, inst2Id],
      })
      .expect(201);
    const setId = (saveRes.body as ApiSuccessResponse<{ id: string }>).data.id;

    // Duplicate name rejected with 409
    await request(app.getHttpServer())
      .post('/api/v1/students/me/comparisons')
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({
        name: `Top Colleges ${runSuffix}`,
        mode: 'INSTITUTION',
        entityIds: [inst1Id, inst2Id],
      })
      .expect(409);

    // Cross-student isolation
    await request(app.getHttpServer())
      .get(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentBToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentBToken}`)
      .send({ name: 'Hijacked' })
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentBToken}`)
      .expect(404);

    // Unpublish inst2 -> saved comparison hides unpublished data safely
    await prisma.educationalInstitution.update({
      where: { id: inst2Id },
      data: {
        canonicalName: `SECRET UPDATED DRAFT ${runSuffix}`,
        publicationStatus: 'DRAFT',
      },
    });
    const unavailRes = await request(app.getHttpServer())
      .get(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    const bodyText = JSON.stringify(unavailRes.body);
    expect(bodyText).toContain('Unavailable Institution');
    expect(bodyText).not.toContain('SECRET UPDATED DRAFT');

    // Republish -> restores live data
    await prisma.educationalInstitution.update({
      where: { id: inst2Id },
      data: {
        canonicalName: `P6 College Two Updated ${runSuffix}`,
        publicationStatus: 'PUBLISHED',
      },
    });
    const restoredRes = await request(app.getHttpServer())
      .get(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    expect(JSON.stringify(restoredRes.body)).toContain(
      `P6 College Two Updated ${runSuffix}`,
    );

    // Rename & delete cleanly
    await request(app.getHttpServer())
      .patch(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({ name: `Renamed Compare ${runSuffix}` })
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/api/v1/students/me/comparisons/${setId}`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
  });
});
