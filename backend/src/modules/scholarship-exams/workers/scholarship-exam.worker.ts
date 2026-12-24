import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import {
  SCHOLARSHIP_EXAM_QUEUE,
  type ScholarshipExamJobName,
  type ScholarshipExamJobPayload,
} from '../scholarship-exams.constants';
import { ScholarshipExamService } from '../services/scholarship-exam.service';

@Processor(SCHOLARSHIP_EXAM_QUEUE)
export class ScholarshipExamWorker extends WorkerHost {
  private readonly logger = new Logger(ScholarshipExamWorker.name);

  constructor(private readonly examService: ScholarshipExamService) {
    super();
  }

  async process(job: Job<ScholarshipExamJobPayload>): Promise<void> {
    const { attemptId, examId } = job.data;
    this.logger.debug(
      `Processing ${job.name} exam=${examId} attempt=${attemptId ?? 'n/a'}`,
    );

    switch (job.name as ScholarshipExamJobName) {
      case 'attempt-deadline-submit':
        if (attemptId) {
          await this.examService.finalizeAttempt(attemptId, 'AUTO_SUBMITTED');
        }
        break;
      case 'exam-reminder':
        this.logger.log(`Scheduled reminder processed for exam=${examId}`);
        break;
      default:
        this.logger.warn(`Unknown scholarship exam job: ${job.name}`);
    }
  }
}
