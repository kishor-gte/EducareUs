import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import {
  AccountStatusGuard,
  AdminMfaGuard,
  CorrelationIdMiddleware,
  JwtAuthGuard,
  PermissionsGuard,
  RolesGuard,
} from './common';
import {
  aiConfig,
  appConfig,
  authConfig,
  databaseConfig,
  redisConfig,
  rtcConfig,
  validateEnv,
} from './config';
import {
  DatabaseModule,
  LoggingModule,
  MailModule,
  QueuesModule,
  RealtimeModule,
  RedisModule,
  SecurityModule,
  SmsModule,
} from './infrastructure';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { AuthModule } from './modules/auth/auth.module';
import { CmsModule } from './modules/cms/cms.module';
import { ComparisonModule } from './modules/comparison/comparison.module';
import { ConsentModule } from './modules/consent/consent.module';
import { CounselorModule } from './modules/counselor/counselor.module';
import { EducationLoansModule } from './modules/education-loans/education-loans.module';
import { HealthModule } from './modules/health/health.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { PredictorsModule } from './modules/predictors/predictors.module';
import { RolesModule } from './modules/roles/roles.module';
import { ScholarshipExamsModule } from './modules/scholarship-exams/scholarship-exams.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { PublicDiscoveryModule } from './modules/public-discovery/public-discovery.module';
import { ShortlistModule } from './modules/shortlist/shortlist.module';
import { StudentsModule } from './modules/students/students.module';
import { UsersModule } from './modules/users/users.module';
import { VerificationModule } from './modules/verification/verification.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      envFilePath:
        process.env.NODE_ENV === 'test' ? ['.env.test', '.env'] : ['.env'],
      validate: validateEnv,
      load: [
        aiConfig,
        appConfig,
        databaseConfig,
        redisConfig,
        authConfig,
        rtcConfig,
      ],
    }),
    LoggingModule,
    DatabaseModule,
    RedisModule,
    QueuesModule,
    RealtimeModule,
    SecurityModule,
    SmsModule,
    MailModule,
    AuditLogsModule,
    VerificationModule,
    PermissionsModule,
    RolesModule,
    SessionsModule,
    UsersModule,
    ConsentModule,
    AuthModule,
    PublicDiscoveryModule,
    CmsModule,
    ShortlistModule,
    ComparisonModule,
    StudentsModule,
    AdminModule,
    CounselorModule,
    EducationLoansModule,
    AiModule,
    PredictorsModule,
    ScholarshipExamsModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AccountStatusGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AdminMfaGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes('{*path}');
  }
}
