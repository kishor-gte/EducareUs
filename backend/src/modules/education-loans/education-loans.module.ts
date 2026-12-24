import { Module } from '@nestjs/common';
import { AdminEducationLoansController } from './admin-education-loans.controller';
import { EducationLoansService } from './education-loans.service';
import { PublicEducationLoansController } from './public-education-loans.controller';

@Module({
  controllers: [
    AdminEducationLoansController,
    PublicEducationLoansController,
  ],
  providers: [EducationLoansService],
  exports: [EducationLoansService],
})
export class EducationLoansModule {}
