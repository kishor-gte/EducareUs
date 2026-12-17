import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { AiModule } from '../ai/ai.module';
import { UrlSecurityService } from '../ai/services/url-security.service';
import { PredictorsController } from './predictors.controller';
import { PREDICTOR_QUEUE_NAME } from './predictors.constants';
import { AdmissionDataResearchService } from './services/admission-data-research.service';
import { AdmissionSourceVerificationService } from './services/admission-source-verification.service';
import { CollegePredictorService } from './services/college-predictor.service';
import { CutoffNormalizationService } from './services/cutoff-normalization.service';
import { PredictionCalculationService } from './services/prediction-calculation.service';
import { PredictionExplanationService } from './services/prediction-explanation.service';
import { PredictorEligibilityService } from './services/predictor-eligibility.service';
import { PredictorWorker } from './workers/predictor.worker';

@Module({
  imports: [
    AiModule,
    BullModule.registerQueue({
      name: PREDICTOR_QUEUE_NAME,
    }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('auth.jwtAccessSecret'),
      }),
    }),
  ],
  controllers: [PredictorsController],
  providers: [
    UrlSecurityService,
    PredictorEligibilityService,
    CutoffNormalizationService,
    AdmissionSourceVerificationService,
    AdmissionDataResearchService,
    PredictionCalculationService,
    PredictionExplanationService,
    CollegePredictorService,
    PredictorWorker,
  ],
  exports: [
    CollegePredictorService,
    PredictorEligibilityService,
    CutoffNormalizationService,
    PredictionCalculationService,
  ],
})
export class PredictorsModule {}
