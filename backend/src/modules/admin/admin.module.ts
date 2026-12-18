import { Module } from '@nestjs/common';
import { StudentsModule } from '../students/students.module';
import { AdminAcademicsController } from './admin-academics.controller';
import { AdminAcademicsService } from './admin-academics.service';
import { AdminAdmissionsController } from './admin-admissions.controller';
import { AdminAdmissionsService } from './admin-admissions.service';
import { AdminCareersController } from './admin-careers.controller';
import { AdminCareersService } from './admin-careers.service';
import { AdminCounselorsController } from './admin-counselors.controller';
import { AdminCounselorsService } from './admin-counselors.service';
import { AdminController } from './admin.controller';
import { AdminExaminationsController } from './admin-examinations.controller';
import { AdminExaminationsService } from './admin-examinations.service';
import { AdminImportsController } from './admin-imports.controller';
import { AdminImportsService } from './admin-imports.service';
import { AdminInstitutionsController } from './admin-institutions.controller';
import { AdminInstitutionsService } from './admin-institutions.service';
import { AdminMessagesController } from './admin-messages.controller';
import { AdminSubscriptionsController } from './admin-subscriptions.controller';
import { AdminSubscriptionsService } from './admin-subscriptions.service';
import { AdminService } from './admin.service';

@Module({
  imports: [StudentsModule],
  controllers: [
    AdminController,
    AdminInstitutionsController,
    AdminAcademicsController,
    AdminExaminationsController,
    AdminAdmissionsController,
    AdminCareersController,
    AdminImportsController,
    AdminCounselorsController,
    AdminSubscriptionsController,
    AdminMessagesController,
  ],
  providers: [
    AdminService,
    AdminInstitutionsService,
    AdminAcademicsService,
    AdminExaminationsService,
    AdminAdmissionsService,
    AdminCareersService,
    AdminImportsService,
    AdminCounselorsService,
    AdminSubscriptionsService,
  ],
  exports: [
    AdminService,
    AdminInstitutionsService,
    AdminAcademicsService,
    AdminExaminationsService,
    AdminAdmissionsService,
    AdminCareersService,
    AdminImportsService,
    AdminCounselorsService,
    AdminSubscriptionsService,
  ],
})
export class AdminModule {}
