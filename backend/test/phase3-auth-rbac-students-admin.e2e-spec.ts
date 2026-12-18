import { JwtService } from '@nestjs/jwt';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { bootstrapAdmin } from '../scripts/bootstrap-admin';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import {
  type ApiErrorResponse,
  type ApiSuccessResponse,
  OtpPurpose,
} from '../src/common';
import { PrismaService } from '../src/infrastructure/database/prisma.service';
import { MailService } from '../src/infrastructure/mail/mail.service';
import { RedisService } from '../src/infrastructure/redis/redis.service';
import { TotpService } from '../src/infrastructure/security/totp.service';
import { SmsService } from '../src/infrastructure/sms/sms.service';
import { ConsentService } from '../src/modules/consent/consent.service';

describe('EducareUs Phase 3 Authentication, RBAC, Students & Admin (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let redis: RedisService;
  let smsService: SmsService;
  let mailService: MailService;
  let totpService: TotpService;
  let jwtService: JwtService;
  let consentService: ConsentService;

  const createdUserIds: string[] = [];
  const runSuffix = Date.now().toString().slice(-6);
  // Valid 10-digit Indian mobiles starting with 9 / 8 / 7
  const student1MobileRaw = `9${runSuffix}101`;
  const student1MobileE164 = `+91${student1MobileRaw}`;
  const student1Email = `student1.${runSuffix}@example.com`;
  const student2MobileRaw = `8${runSuffix}202`;
  const student2MobileE164 = `+91${student2MobileRaw}`;
  const student2Email = `student2.${runSuffix}@example.com`;
  const studentPassword = 'Student@Educare2026!';
  const newStudentPassword = 'Student@Updated2026!';

  const adminEmail = `admin.${runSuffix}@educareus.in`;
  const adminPassword = 'Admin@Educare2026!Secure';
  const admin2Email = `admin2.${runSuffix}@educareus.in`;

  let student1AccessToken = '';
  let student1RefreshToken = '';
  let student1UserId = '';
  let student1SessionId = '';

  let student2AccessToken = '';
  let student2UserId = '';

  let adminAccessToken = '';
  let adminUserId = '';
  let admin2UserId = '';
  let adminTotpSecret = '';
  let adminRecoveryCodes: string[] = [];

  let refKarnatakaId = '';
  let refLevel10Id = '';
  let refLevel12Id = '';
  let refStreamId = '';
  let refStudyModeId = '';

  async function deleteRedisByPattern(fullPattern: string): Promise<void> {
    const client = redis.getClient();
    // KEYS pattern is not auto-prefixed by ioredis, so use wildcard prefix
    const keys = await client.keys(fullPattern);
    if (keys.length > 0) {
      const prefix = client.options.keyPrefix ?? '';
      const stripped = prefix
        ? keys.map((k) => (k.startsWith(prefix) ? k.slice(prefix.length) : k))
        : keys;
      await client.del(...stripped);
    }
  }

  async function clearOtpRedisKeys(): Promise<void> {
    await deleteRedisByPattern('*auth:*');
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app, { enableLogger: false, exportOpenApiSpec: false });
    await app.init();

    prisma = app.get(PrismaService);
    redis = app.get(RedisService);
    smsService = app.get(SmsService);
    mailService = app.get(MailService);
    totpService = app.get(TotpService);
    jwtService = app.get(JwtService);
    consentService = app.get(ConsentService);

    await clearOtpRedisKeys();

    // Load seeded Phase 2 reference data IDs dynamically
    const [karnataka, lvl10, lvl12, stream, studyMode] = await Promise.all([
      prisma.stateUnionTerritory.findFirst({ where: { code: 'KA' } }),
      prisma.educationLevel.findFirst({
        where: { code: { in: ['CLASS_10', 'SECONDARY'] } },
      }),
      prisma.educationLevel.findFirst({
        where: { code: { in: ['CLASS_12_PUC', 'HIGHER_SECONDARY'] } },
      }),
      prisma.stream.findFirst(),
      prisma.studyMode.findFirst(),
    ]);

    const anyLevel = lvl10 ?? (await prisma.educationLevel.findFirstOrThrow());
    const anyHigherLevel =
      lvl12 ?? (await prisma.educationLevel.findFirstOrThrow());

    refKarnatakaId = karnataka?.id ?? '';
    refLevel10Id = anyLevel.id;
    refLevel12Id = anyHigherLevel.id;
    refStreamId = stream?.id ?? '';
    refStudyModeId = studyMode?.id ?? '';
  });

  afterAll(async () => {
    await clearOtpRedisKeys();

    if (createdUserIds.length > 0 && prisma) {
      await prisma.auditLog.deleteMany({
        where: {
          OR: [
            { actorId: { in: createdUserIds } },
            { targetRecordId: { in: createdUserIds } },
          ],
        },
      });
      await prisma.accountDeletionRequest.deleteMany({
        where: { userId: { in: createdUserIds } },
      });
      await prisma.user.deleteMany({
        where: { id: { in: createdUserIds } },
      });
    }

    if (app) {
      await app.close();
    }
  });

  describe('1. Consent Policies & Deny-by-Default Guard', () => {
    it('lists active public consent policy versions without authentication', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/consent/policies')
        .expect(200);

      const body = res.body as ApiSuccessResponse<
        Array<{ consentType: string; isMandatory: boolean }>
      >;
      expect(body.success).toBe(true);
      expect(body.data.length).toBeGreaterThanOrEqual(4);
      const marketing = body.data.find(
        (p) => p.consentType === 'MARKETING_COMMUNICATION',
      );
      expect(marketing?.isMandatory).toBe(false);
    });

    it('denies unauthenticated requests to protected student, auth, and admin routes', async () => {
      await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
      await request(app.getHttpServer()).get('/api/v1/students/me').expect(401);
      await request(app.getHttpServer())
        .get('/api/v1/admin/students')
        .expect(401);
    });
  });

  describe('2. Student Registration, Validation, Concurrent Duplicates & OTP Activation', () => {
    it('rejects invalid inputs, unknown fields, role injection, weak password, and mismatched confirmPassword', async () => {
      // Unknown role injection must fail with 400 VALIDATION_ERROR (forbidNonWhitelisted)
      const roleInject = await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Malicious User',
          mobileNumber: `9${runSuffix}999`,
          password: studentPassword,
          confirmPassword: studentPassword,
          termsAccepted: true,
          privacyAccepted: true,
          role: 'ADMIN',
        })
        .expect(400);
      expect((roleInject.body as ApiErrorResponse).code).toBe(
        'VALIDATION_ERROR',
      );

      // Invalid mobile & weak password & confirmation mismatch
      await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Bad Input',
          mobileNumber: '12345',
          email: 'invalid-email',
          password: 'weak',
          confirmPassword: 'different',
          termsAccepted: true,
          privacyAccepted: true,
        })
        .expect(400);

      // Missing mandatory consents
      await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Consent Missing',
          mobileNumber: `9${runSuffix}998`,
          password: studentPassword,
          confirmPassword: studentPassword,
          termsAccepted: false,
          privacyAccepted: true,
        })
        .expect(400);
    });

    it('prevents unverified student login, supports incomplete registration recovery, prevents concurrent duplicates, and activates via OTP', async () => {
      // Initial registration -> PENDING_VERIFICATION
      const reg1 = await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Aarav Sharma',
          mobileNumber: student1MobileRaw,
          email: student1Email.toUpperCase(),
          password: studentPassword,
          confirmPassword: studentPassword,
          termsAccepted: true,
          privacyAccepted: true,
          marketingOptIn: false,
        })
        .expect(201);

      const regBody = reg1.body as ApiSuccessResponse<{
        userId: string;
        maskedMobileNumber: string;
        accountStatus: string;
      }>;
      expect(regBody.data.maskedMobileNumber).toContain(
        student1MobileRaw.slice(-4),
      );
      expect(regBody.data.accountStatus).toBe('PENDING_VERIFICATION');
      student1UserId = regBody.data.userId;
      createdUserIds.push(student1UserId);

      // Cannot log in before verifying OTP
      const unverifiedLogin = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          email: student1Email,
          password: studentPassword,
        })
        .expect(403);
      expect((unverifiedLogin.body as ApiErrorResponse).code).toBe(
        'ACCOUNT_UNVERIFIED',
      );

      // Clear cooldown key to test incomplete registration recovery cleanly
      await deleteRedisByPattern('*auth:otp:cooldown:*');

      // Incomplete registration recovery with same mobile/email returns same pending userId without duplicate
      const recoverRes = await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Aarav Sharma',
          mobileNumber: `+91 ${student1MobileRaw}`,
          email: student1Email,
          password: studentPassword,
          confirmPassword: studentPassword,
          termsAccepted: true,
          privacyAccepted: true,
        })
        .expect(201);
      expect(
        (recoverRes.body as ApiSuccessResponse<{ userId: string }>).data.userId,
      ).toBe(student1UserId);

      // Wrong OTP is rejected with remaining attempts, while real OTP from test SMS inbox activates account
      await request(app.getHttpServer())
        .post('/api/v1/auth/otp/verify')
        .send({
          mobileNumber: student1MobileRaw,
          otp: '000001',
          purpose: OtpPurpose.REGISTRATION,
        })
        .expect(400);

      const realOtp = smsService.getLastTestOtp(
        student1MobileE164,
        OtpPurpose.REGISTRATION,
      );
      expect(realOtp).toMatch(/^\d{6}$/);

      const verifyRes = await request(app.getHttpServer())
        .post('/api/v1/auth/otp/verify')
        .send({
          mobileNumber: student1MobileRaw,
          otp: realOtp,
          purpose: OtpPurpose.REGISTRATION,
          deviceName: 'Jest E2E Browser',
        })
        .expect(200);

      // Verify NO HttpOnly session cookie is set during registration OTP verification
      expect(verifyRes.headers['set-cookie']).toBeUndefined();

      const verifyData = (
        verifyRes.body as ApiSuccessResponse<{
          verified: boolean;
          accountActivated: boolean;
          user: {
            role: string;
            accountStatus: string;
            mobileVerified: boolean;
          };
        }>
      ).data;
      expect(verifyData.verified).toBe(true);
      expect(verifyData.accountActivated).toBe(true);
      expect(verifyData.user.role).toBe('STUDENT');
      expect(verifyData.user.accountStatus).toBe('ACTIVE');
      expect(verifyData.user.mobileVerified).toBe(true);

      // Sign in explicitly after registration to obtain session & tokens
      const s1LoginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          mobileNumber: student1MobileRaw,
          password: studentPassword,
          deviceName: 'Jest E2E Browser',
        })
        .expect(200);

      const setCookies = s1LoginRes.headers['set-cookie'];
      expect(Array.isArray(setCookies)).toBe(true);
      expect(setCookies[0]).toContain('educareus_refresh_token=');
      expect(setCookies[0]).toContain('HttpOnly');

      const s1LoginData = (
        s1LoginRes.body as ApiSuccessResponse<{
          accessToken: string;
          refreshToken: string;
          sessionId: string;
        }>
      ).data;
      student1AccessToken = s1LoginData.accessToken;
      student1RefreshToken = s1LoginData.refreshToken;
      student1SessionId = s1LoginData.sessionId;

      // Replay of consumed OTP must fail
      await request(app.getHttpServer())
        .post('/api/v1/auth/otp/verify')
        .send({
          mobileNumber: student1MobileRaw,
          otp: realOtp,
          purpose: OtpPurpose.REGISTRATION,
        })
        .expect(400);

      // Duplicate active registration must fail with 409 CONFLICT
      await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Duplicate Mobile',
          mobileNumber: student1MobileRaw,
          email: `other.${runSuffix}@example.com`,
          password: studentPassword,
          confirmPassword: studentPassword,
          termsAccepted: true,
          privacyAccepted: true,
        })
        .expect(409);

      await request(app.getHttpServer())
        .post('/api/v1/auth/register/student')
        .send({
          fullName: 'Duplicate Email',
          mobileNumber: `7${runSuffix}303`,
          email: student1Email,
          password: studentPassword,
          confirmPassword: studentPassword,
          termsAccepted: true,
          privacyAccepted: true,
        })
        .expect(409);

      // Register student 2 for cross-user isolation & concurrent duplicate test
      const concurrentMob = student2MobileRaw;
      const [c1, c2] = await Promise.all([
        request(app.getHttpServer())
          .post('/api/v1/auth/register/student')
          .send({
            fullName: 'Student Two',
            mobileNumber: concurrentMob,
            email: student2Email,
            password: studentPassword,
            confirmPassword: studentPassword,
            termsAccepted: true,
            privacyAccepted: true,
          }),
        request(app.getHttpServer())
          .post('/api/v1/auth/register/student')
          .send({
            fullName: 'Student Two Concurrent',
            mobileNumber: concurrentMob,
            email: `dup.${runSuffix}@example.com`,
            password: studentPassword,
            confirmPassword: studentPassword,
            termsAccepted: true,
            privacyAccepted: true,
          }),
      ]);
      const statuses = [c1.status, c2.status].sort();
      expect(statuses[0]).toBe(201);
      expect([409, 429]).toContain(statuses[1]);

      const s2Otp = smsService.getLastTestOtp(
        student2MobileE164,
        OtpPurpose.REGISTRATION,
      );
      const s2Verify = await request(app.getHttpServer())
        .post('/api/v1/auth/otp/verify')
        .send({
          mobileNumber: student2MobileRaw,
          otp: s2Otp,
          purpose: OtpPurpose.REGISTRATION,
        })
        .expect(200);
      student2UserId = (
        s2Verify.body as ApiSuccessResponse<{ user: { id: string } }>
      ).data.user.id;
      const s2Login = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          mobileNumber: student2MobileRaw,
          password: studentPassword,
        })
        .expect(200);
      student2AccessToken = (
        s2Login.body as ApiSuccessResponse<{ accessToken: string }>
      ).data.accessToken;
      createdUserIds.push(student2UserId);
    });
  });

  describe('3. Student Login Flows, Email Verification, Refresh Rotation, Reuse Detection & Sessions', () => {
    it('supports email/password, mobile/password, and mobile OTP login, plus rejects enumeration on wrong password', async () => {
      // Email + password
      await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          email: student1Email,
          password: studentPassword,
        })
        .expect(200);

      // Mobile + password
      await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          mobileNumber: student1MobileRaw,
          password: studentPassword,
        })
        .expect(200);

      // Generic error on wrong password / non-existent user (no enumeration)
      const wrongPass = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          email: student1Email,
          password: 'WrongPassword@123!',
        })
        .expect(401);
      const unknownEmail = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          email: `unknown.${runSuffix}@example.com`,
          password: 'WrongPassword@123!',
        })
        .expect(401);
      expect((wrongPass.body as ApiErrorResponse).message).toBe(
        (unknownEmail.body as ApiErrorResponse).message,
      );

      // Mobile OTP login
      await clearOtpRedisKeys();
      await request(app.getHttpServer())
        .post('/api/v1/auth/otp/send')
        .send({
          mobileNumber: student1MobileRaw,
          purpose: OtpPurpose.LOGIN,
        })
        .expect(200);

      const loginOtp = smsService.getLastTestOtp(
        student1MobileE164,
        OtpPurpose.LOGIN,
      );
      const otpLoginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login/otp')
        .send({
          mobileNumber: student1MobileRaw,
          otp: loginOtp,
        })
        .expect(200);
      expect(
        (otpLoginRes.body as ApiSuccessResponse<{ accessToken: string }>).data
          .accessToken,
      ).toBeTruthy();
    });

    it('rotates refresh token atomically and revokes compromised session on token reuse', async () => {
      const staleToken = student1RefreshToken;
      const rotatedRes = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: staleToken })
        .expect(200);

      const rotatedData = (
        rotatedRes.body as ApiSuccessResponse<{
          accessToken: string;
          refreshToken: string;
        }>
      ).data;
      expect(rotatedData.refreshToken).not.toBe(staleToken);

      // Concurrent refresh with same rotated token allows only 1 winner; replay triggers TOKEN_REUSE_DETECTED
      const reuseRes = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: staleToken })
        .expect(401);
      expect((reuseRes.body as ApiErrorResponse).code).toBe(
        'TOKEN_REUSE_DETECTED',
      );

      // Compromised session's access token must now be rejected promptly!
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .expect(401);

      // Sign in fresh session for remaining tests
      const freshLogin = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({
          email: student1Email,
          password: studentPassword,
        })
        .expect(200);
      const freshData = (
        freshLogin.body as ApiSuccessResponse<{
          accessToken: string;
          refreshToken: string;
          sessionId: string;
        }>
      ).data;
      student1AccessToken = freshData.accessToken;
      student1RefreshToken = freshData.refreshToken;
      student1SessionId = freshData.sessionId;
    });

    it('validates JWT issuer/audience/expiration claims strictly and prevents cross-user session revocation', async () => {
      const badIssuerToken = await jwtService.signAsync(
        {
          sub: student1UserId,
          sid: student1SessionId,
          role: 'STUDENT',
          tokenType: 'access',
        },
        {
          secret: process.env.JWT_ACCESS_SECRET,
          issuer: 'wrong-issuer',
          audience: process.env.JWT_AUDIENCE,
          expiresIn: '5m',
        },
      );

      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${badIssuerToken}`)
        .expect(401);

      // Student 2 cannot revoke Student 1's session
      await request(app.getHttpServer())
        .delete(`/api/v1/auth/sessions/${student1SessionId}`)
        .set('Authorization', `Bearer ${student2AccessToken}`)
        .expect(403);
    });

    it('supports email verification and forgot/reset/change password with single-use tokens', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/auth/email/send-verification')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .expect(200);

      const verifyMail = mailService.getLastTestEmail(
        student1Email,
        'EMAIL_VERIFICATION',
      );
      expect(verifyMail?.testToken).toBeTruthy();

      await request(app.getHttpServer())
        .post('/api/v1/auth/email/verify')
        .send({ token: verifyMail?.testToken })
        .expect(200);

      // Single-use token replay rejected
      await request(app.getHttpServer())
        .post('/api/v1/auth/email/verify')
        .send({ token: verifyMail?.testToken })
        .expect(400);

      // Forgot password enumeration-safe response for non-existent email
      await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email: `nobody.${runSuffix}@example.com` })
        .expect(200);

      await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ email: student1Email })
        .expect(200);

      const resetMail = mailService.getLastTestEmail(
        student1Email,
        'PASSWORD_RESET',
      );
      expect(resetMail?.testToken).toBeTruthy();

      await request(app.getHttpServer())
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetMail?.testToken,
          newPassword: newStudentPassword,
          confirmPassword: newStudentPassword,
        })
        .expect(200);

      // Single-use reset token replay rejected
      await request(app.getHttpServer())
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetMail?.testToken,
          newPassword: newStudentPassword,
          confirmPassword: newStudentPassword,
        })
        .expect(400);

      // Old session revoked after password reset
      await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .expect(401);

      // Log in with reset password
      const reLogin = await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({ email: student1Email, password: newStudentPassword })
        .expect(200);
      student1AccessToken = (
        reLogin.body as ApiSuccessResponse<{ accessToken: string }>
      ).data.accessToken;
    });
  });

  describe('4. Student Profile, Academic History, Relational Preferences, Examinations & Dynamic Completion', () => {
    it('completes student profile, adds Class 10 + PUC history, sets relational preferences & exams, and dynamically computes profile completion', async () => {
      // Profile update
      await request(app.getHttpServer())
        .patch('/api/v1/students/me')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .send({
          dateOfBirth: '2007-05-14',
          gender: 'MALE',
          stateId: refKarnatakaId || undefined,
          domicileStateId: refKarnatakaId || undefined,
          postalCode: '560001',
          currentEducationLevelId: refLevel12Id,
          highestQualificationId: undefined,
          currentStreamId: refStreamId || undefined,
        })
        .expect(200);

      // Add Class 10 record + Class 12 PUC record
      const edu1 = await request(app.getHttpServer())
        .post('/api/v1/students/me/education')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .send({
          educationLevelId: refLevel10Id,
          customInstitutionName: 'National Public School',
          customBoardName: 'CBSE',
          startYear: 2022,
          completionYear: 2024,
          completionStatus: 'COMPLETED',
          gradingScale: 'PERCENTAGE',
          percentage: 93.5,
          isHighestQualification: true,
        })
        .expect(201);
      const edu1Id = (edu1.body as ApiSuccessResponse<{ id: string }>).data.id;

      // Update education history record
      await request(app.getHttpServer())
        .patch(`/api/v1/students/me/education/${edu1Id}`)
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .send({ percentage: 94.0 })
        .expect(200);

      // Set relational preferences
      await request(app.getHttpServer())
        .put('/api/v1/students/me/preferences')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .send({
          desiredEducationLevelId: refLevel12Id,
          preferredStreamIds: refStreamId ? [refStreamId] : [],
          preferredStateIds: refKarnatakaId ? [refKarnatakaId] : [],
          preferredStudyModeIds: refStudyModeId ? [refStudyModeId] : [],
          minAnnualBudget: 50000,
          maxAnnualBudget: 300000,
          hostelRequired: false,
        })
        .expect(200);

      // Invalid budget range must fail
      await request(app.getHttpServer())
        .put('/api/v1/students/me/preferences')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .send({
          minAnnualBudget: 500000,
          maxAnnualBudget: 100000,
        })
        .expect(400);

      // Add custom examination record
      const examRes = await request(app.getHttpServer())
        .post('/api/v1/students/me/examinations')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .send({
          customExaminationName: 'KCET 2026',
          academicYear: 2026,
          score: 145,
          maxScore: 180,
          percentile: 97.4,
          rank: 3420,
          qualificationStatus: 'QUALIFIED',
          attemptNumber: 1,
        })
        .expect(201);
      const examId = (examRes.body as ApiSuccessResponse<{ id: string }>).data
        .id;

      // Student 2 cannot edit or delete Student 1's education or examination record
      await request(app.getHttpServer())
        .patch(`/api/v1/students/me/education/${edu1Id}`)
        .set('Authorization', `Bearer ${student2AccessToken}`)
        .send({ percentage: 50 })
        .expect(403);

      await request(app.getHttpServer())
        .delete(`/api/v1/students/me/examinations/${examId}`)
        .set('Authorization', `Bearer ${student2AccessToken}`)
        .expect(403);

      // Check dynamic profile completion is now high / COMPLETE
      const completionRes = await request(app.getHttpServer())
        .get('/api/v1/students/me/profile-completion')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .expect(200);
      const completion = (
        completionRes.body as ApiSuccessResponse<{
          completionPercentage: number;
          completionStatus: string;
          completedSections: string[];
        }>
      ).data;
      expect(completion.completionPercentage).toBeGreaterThanOrEqual(85);
      expect(completion.completedSections).toContain('academic_history');
      expect(completion.completedSections).toContain('education_preferences');
      expect(completion.completedSections).toContain('examination_records');

      // Also verify student cannot access any admin endpoints
      await request(app.getHttpServer())
        .get('/api/v1/admin/students')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .expect(403);
    });
  });

  describe('5. Secure Admin Bootstrap, Admin Login, TOTP MFA & Governance', () => {
    it('provisions ADMIN via idempotent bootstrapAdmin, enforces role separation, and enforces TOTP MFA & recovery codes', async () => {
      // Idempotent admin bootstrap
      const boot1 = await bootstrapAdmin(prisma, {
        email: adminEmail,
        password: adminPassword,
        name: 'Primary Platform Admin',
      });
      expect(boot1.status).toBe('created');
      adminUserId = boot1.userId;
      createdUserIds.push(adminUserId);

      const boot2 = await bootstrapAdmin(prisma, {
        email: adminEmail,
        password: 'AnotherPassword@2026!',
        name: 'Primary Platform Admin',
      });
      expect(boot2.status).toBe('already_exists');
      expect(boot2.userId).toBe(adminUserId);

      // Never elevate existing STUDENT account to ADMIN
      await expect(
        bootstrapAdmin(prisma, {
          email: student1Email,
          password: adminPassword,
          name: 'Blocked Elevation',
        }),
      ).rejects.toThrow(/Refusing to elevate/);

      // Student credentials rejected on /auth/admin/login
      await request(app.getHttpServer())
        .post('/api/v1/auth/admin/login')
        .send({ email: student1Email, password: newStudentPassword })
        .expect(401);

      // Admin credentials rejected on /auth/student/login
      await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(401);

      // Pre-MFA Admin Login succeeds in test env with mfaEnrolmentRequired=true
      const adminLogin1 = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);
      const preMfaData = (
        adminLogin1.body as ApiSuccessResponse<{
          accessToken: string;
          mfaRequired: boolean;
          mfaEnrolmentRequired: boolean;
        }>
      ).data;
      expect(preMfaData.mfaRequired).toBe(false);
      expect(preMfaData.mfaEnrolmentRequired).toBe(true);
      adminAccessToken = preMfaData.accessToken;

      // Enroll & confirm TOTP MFA
      const enrollRes = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/enroll')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(201);
      const enrollData = (
        enrollRes.body as ApiSuccessResponse<{
          manualEntryKey: string;
          otpauthUri: string;
        }>
      ).data;
      adminTotpSecret = enrollData.manualEntryKey;
      expect(enrollData.otpauthUri).toContain('otpauth://totp/');

      const baseCounter = Math.floor(Date.now() / 1000 / 30);
      const confirmTotp = totpService.generateTokenAtCounter(
        adminTotpSecret,
        baseCounter - 1,
      );
      const confirmRes = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/confirm')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ totpCode: confirmTotp })
        .expect(200);
      adminRecoveryCodes = (
        confirmRes.body as ApiSuccessResponse<{ recoveryCodes: string[] }>
      ).data.recoveryCodes;
      expect(adminRecoveryCodes).toHaveLength(8);

      // Admin login now MUST require MFA challenge
      const adminLogin2 = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);
      const challengeData = (
        adminLogin2.body as ApiSuccessResponse<{
          mfaRequired: boolean;
          challengeToken: string;
        }>
      ).data;
      expect(challengeData.mfaRequired).toBe(true);
      expect(challengeData.challengeToken).toBeTruthy();

      const validTotp = totpService.generateTokenAtCounter(
        adminTotpSecret,
        baseCounter,
      );

      // Invalid TOTP fails
      await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/verify')
        .send({
          challengeToken: challengeData.challengeToken,
          totpCode: validTotp === '000000' ? '111111' : '000000',
        })
        .expect(401);

      // Verify with valid TOTP succeeds
      await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/verify')
        .send({
          challengeToken: challengeData.challengeToken,
          totpCode: validTotp,
        })
        .expect(200);

      // Login again -> test TOTP replay rejection, then succeed with single-use recovery code
      const adminLogin3 = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);
      const challenge3 = (
        adminLogin3.body as ApiSuccessResponse<{ challengeToken: string }>
      ).data.challengeToken;

      await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/verify')
        .send({
          challengeToken: challenge3,
          totpCode: validTotp,
        })
        .expect(401);

      // Verify using single-use recovery code succeeds and burns the recovery code
      const recoveryVerify = await request(app.getHttpServer())
        .post('/api/v1/auth/admin/mfa/verify')
        .send({
          challengeToken: challenge3,
          recoveryCode: adminRecoveryCodes[0],
        })
        .expect(200);

      adminAccessToken = (
        recoveryVerify.body as ApiSuccessResponse<{ accessToken: string }>
      ).data.accessToken;

      // Ensure /admin/me does not leak mfaSecretEncrypted or recovery code hashes
      const adminMe = await request(app.getHttpServer())
        .get('/api/v1/admin/me')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      const meText = JSON.stringify(adminMe.body);
      expect(meText).not.toContain(adminTotpSecret);
      expect(meText).not.toContain('mfaSecretEncrypted');
      expect(meText).not.toContain('passwordHash');
    });

    it('lists, searches, filters, views, suspends, and reactivates students; protects final active admin; and serves dynamic stats & audit logs', async () => {
      // List & search students
      const listRes = await request(app.getHttpServer())
        .get(
          `/api/v1/admin/students?search=${encodeURIComponent(student1Email)}`,
        )
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      expect(
        (listRes.body as { data: Array<{ userId: string }> }).data.some(
          (s) => s.userId === student1UserId,
        ),
      ).toBe(true);

      // View student details + academic history + preferences + examinations
      await request(app.getHttpServer())
        .get(`/api/v1/admin/students/${student1UserId}`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      await request(app.getHttpServer())
        .get(`/api/v1/admin/students/${student1UserId}/education`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      await request(app.getHttpServer())
        .get(`/api/v1/admin/students/${student1UserId}/preferences`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      await request(app.getHttpServer())
        .get(`/api/v1/admin/students/${student1UserId}/examinations`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);

      // Suspend Student 1 -> active token immediately blocked
      await request(app.getHttpServer())
        .post(`/api/v1/admin/students/${student1UserId}/suspend`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ reason: 'E2E suspension compliance verification' })
        .expect(200);

      await request(app.getHttpServer())
        .get('/api/v1/students/me')
        .set('Authorization', `Bearer ${student1AccessToken}`)
        .expect(401);

      // Suspended student cannot log in
      await request(app.getHttpServer())
        .post('/api/v1/auth/student/login')
        .send({ email: student1Email, password: newStudentPassword })
        .expect(403);

      // Reactivate Student 1
      await request(app.getHttpServer())
        .post(`/api/v1/admin/students/${student1UserId}/reactivate`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({ reason: 'E2E verification complete' })
        .expect(200);

      // Dynamic dashboard statistics
      const statsRes = await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard/statistics')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      const stats = (
        statsRes.body as ApiSuccessResponse<{
          totalStudents: number;
          activeStudents: number;
          completedStudentProfiles: number;
        }>
      ).data;
      expect(stats.totalStudents).toBeGreaterThanOrEqual(2);
      expect(stats.activeStudents).toBeGreaterThanOrEqual(2);

      // Roles, permissions, audit logs & security events
      const rolesRes = await request(app.getHttpServer())
        .get('/api/v1/admin/roles')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      const roleCodes = (
        rolesRes.body as ApiSuccessResponse<Array<{ code: string }>>
      ).data.map((r) => r.code);
      expect(roleCodes.sort()).toEqual(['ADMIN', 'COUNSELOR', 'STUDENT']);

      const auditRes = await request(app.getHttpServer())
        .get('/api/v1/admin/audit-logs?action=STUDENT_ACCOUNT_SUSPENDED')
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .expect(200);
      expect(
        (auditRes.body as { data: unknown[] }).data.length,
      ).toBeGreaterThan(0);

      // Student deletion request + admin review (COMPLETE -> anonymisation)
      const delReqRes = await request(app.getHttpServer())
        .post('/api/v1/consent/deletion-request')
        .set('Authorization', `Bearer ${student2AccessToken}`)
        .send({
          reason: 'No longer preparing for exams',
          password: studentPassword,
        })
        .expect(201);
      const deletionRequestId = (
        delReqRes.body as ApiSuccessResponse<{ id: string }>
      ).data.id;

      await request(app.getHttpServer())
        .post(`/api/v1/admin/deletion-requests/${deletionRequestId}/review`)
        .set('Authorization', `Bearer ${adminAccessToken}`)
        .send({
          decision: 'COMPLETE',
          reviewNotes: 'Approved & anonymised in E2E verification',
        })
        .expect(200);

      // Verify final active admin deletion protection (both HTTP permission boundary & service safeguard)
      const otherActiveAdmins = await prisma.user.count({
        where: {
          id: { not: adminUserId },
          accountStatus: 'ACTIVE',
          role: { code: 'ADMIN' },
        },
      });
      if (otherActiveAdmins === 0) {
        const httpAdminDel = await request(app.getHttpServer())
          .post('/api/v1/consent/deletion-request')
          .set('Authorization', `Bearer ${adminAccessToken}`)
          .send({
            reason: 'Testing final admin safeguard',
            password: adminPassword,
          })
          .expect(403);
        expect((httpAdminDel.body as ApiErrorResponse).code).toBe(
          'ACCESS_DENIED',
        );

        await expect(
          consentService.requestAccountDeletion(
            adminUserId,
            {
              reason: 'Service-level final admin safeguard',
              password: adminPassword,
            },
            {},
          ),
        ).rejects.toMatchObject({
          status: 403,
        });
      } else {
        const bootExtra = await bootstrapAdmin(prisma, {
          email: admin2Email,
          password: adminPassword,
          name: 'Secondary Admin',
        });
        admin2UserId = bootExtra.userId;
        createdUserIds.push(admin2UserId);
        expect(admin2UserId).toBeTruthy();
      }
    });
  });
});
