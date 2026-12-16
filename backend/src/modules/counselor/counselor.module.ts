import { Module } from '@nestjs/common';
import { CounselorController } from './counselor.controller';
import { CounselorService } from './counselor.service';

@Module({
  controllers: [CounselorController],
  providers: [CounselorService],
  exports: [CounselorService],
})
export class CounselorModule {}
