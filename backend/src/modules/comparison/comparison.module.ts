import { Module } from '@nestjs/common';
import {
  ComparisonPublicController,
  ComparisonStudentController,
} from './comparison.controller';
import { ComparisonService } from './comparison.service';

@Module({
  controllers: [ComparisonPublicController, ComparisonStudentController],
  providers: [ComparisonService],
  exports: [ComparisonService],
})
export class ComparisonModule {}
