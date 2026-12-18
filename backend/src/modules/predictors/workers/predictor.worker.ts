import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { type Job } from 'bullmq';
import { type CreatePredictionDto } from '../dto/predictors.dto';
import { PREDICTOR_QUEUE_NAME } from '../predictors.constants';
import { CollegePredictorService } from '../services/college-predictor.service';

@Processor(PREDICTOR_QUEUE_NAME)
export class PredictorWorker extends WorkerHost {
  private readonly logger = new Logger(PredictorWorker.name);

  constructor(private readonly predictorService: CollegePredictorService) {
    super();
  }

  async process(
    job: Job<{ requestId: string; dto: CreatePredictionDto }>,
  ): Promise<void> {
    this.logger.log(
      `Processing college prediction job ${job.data.requestId} (${job.data.dto.programmeCode}/${job.data.dto.examinationCode})`,
    );
    await this.predictorService.executePredictionJob(
      job.data.requestId,
      job.data.dto,
    );
  }
}
