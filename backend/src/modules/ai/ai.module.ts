import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { InstitutionAiController } from './institution-ai.controller';
import { GeminiProvider } from './providers/gemini.provider';
import {
  AI_IMPORT_QUEUE_NAME,
  AiConfigurationService,
} from './services/ai-configuration.service';
import { AiUsageService } from './services/ai-usage.service';
import { DataValidationService } from './services/data-validation.service';
import { DocumentExtractionService } from './services/document-extraction.service';
import { DocumentFetcherService } from './services/document-fetcher.service';
import { ImportOrchestrationService } from './services/import-orchestration.service';
import { ImportPublishingService } from './services/import-publishing.service';
import { InstitutionIntelligenceService } from './services/institution-intelligence.service';
import { SourceDiscoveryService } from './services/source-discovery.service';
import { UrlSecurityService } from './services/url-security.service';
import { AiImportWorker } from './workers/ai-import.worker';

@Module({
  imports: [
    BullModule.registerQueue({
      name: AI_IMPORT_QUEUE_NAME,
    }),
  ],
  controllers: [AiController, InstitutionAiController],
  providers: [
    GeminiProvider,
    AiConfigurationService,
    AiUsageService,
    UrlSecurityService,
    SourceDiscoveryService,
    DocumentFetcherService,
    DocumentExtractionService,
    DataValidationService,
    ImportPublishingService,
    ImportOrchestrationService,
    InstitutionIntelligenceService,
    AiImportWorker,
  ],
  exports: [
    GeminiProvider,
    AiConfigurationService,
    AiUsageService,
    ImportOrchestrationService,
    ImportPublishingService,
  ],
})
export class AiModule {}
