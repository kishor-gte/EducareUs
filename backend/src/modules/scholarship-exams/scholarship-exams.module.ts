import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AdminScholarshipExamsController } from './controllers/admin-scholarship-exams.controller';
import { PublicScholarshipExamsController } from './controllers/public-scholarship-exams.controller';
import { StudentScholarshipExamsController } from './controllers/student-scholarship-exams.controller';
import { SCHOLARSHIP_EXAM_QUEUE } from './scholarship-exams.constants';
import { ScholarshipEvaluationService } from './services/scholarship-evaluation.service';
import { ScholarshipExamService } from './services/scholarship-exam.service';
import { ScholarshipPayoutService } from './services/scholarship-payout.service';
import { ScholarshipQuestionAiService } from './services/scholarship-question-ai.service';
import { ScholarshipRecordingService } from './services/scholarship-recording.service';
import { ScholarshipTaxonomyService } from './services/scholarship-taxonomy.service';
import { ScholarshipExamWorker } from './workers/scholarship-exam.worker';

@Module({
  imports: [
    BullModule.registerQueue({
      name: SCHOLARSHIP_EXAM_QUEUE,
    }),
    AiModule,
  ],
  controllers: [
    AdminScholarshipExamsController,
    StudentScholarshipExamsController,
    PublicScholarshipExamsController,
  ],
  providers: [
    ScholarshipTaxonomyService,
    ScholarshipEvaluationService,
    ScholarshipQuestionAiService,
    ScholarshipPayoutService,
    ScholarshipRecordingService,
    ScholarshipExamService,
    ScholarshipExamWorker,
  ],
  exports: [ScholarshipExamService, ScholarshipEvaluationService],
})
export class ScholarshipExamsModule {}
