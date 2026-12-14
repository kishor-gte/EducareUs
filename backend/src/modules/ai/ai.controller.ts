import { randomUUID } from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireAdminMfa,
  RequireRoles,
} from '../../common';
import {
  ApproveRecordsDto,
  CreateAiImportBatchDto,
  DiscoverSourcesDto,
  ListBatchRecordsQueryDto,
  PublishBatchDto,
  RejectRecordsDto,
  ResolveMappingDto,
  UpdateStagingRecordDto,
  ValidateManualUrlDto,
} from './dto/ai-import.dto';
import { AiConfigurationService } from './services/ai-configuration.service';
import { AiUsageService } from './services/ai-usage.service';
import { DocumentFetcherService } from './services/document-fetcher.service';
import { ImportOrchestrationService } from './services/import-orchestration.service';
import { ImportPublishingService } from './services/import-publishing.service';
import { SourceDiscoveryService } from './services/source-discovery.service';
import { UrlSecurityService } from './services/url-security.service';

@ApiTags('Administrator — AI Data Engine & Smart Imports')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin', version: '1' })
export class AiController {
  constructor(
    private readonly aiConfigService: AiConfigurationService,
    private readonly aiUsageService: AiUsageService,
    private readonly discoveryService: SourceDiscoveryService,
    private readonly documentFetcher: DocumentFetcherService,
    private readonly orchestrationService: ImportOrchestrationService,
    private readonly publishingService: ImportPublishingService,
    private readonly urlSecurity: UrlSecurityService,
  ) {}

  @Get('ai/status')
  @ApiOperation({
    summary: 'Get Gemini AI configuration, queue health, and usage summary',
  })
  async getAiStatus() {
    return {
      success: true,
      message: 'AI status retrieved successfully',
      data: await this.aiConfigService.getStatus(),
    };
  }

  @Post('ai/test-connection')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Test live Gemini API connectivity' })
  async testAiConnection(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Gemini API connection verified',
      data: await this.aiConfigService.testConnection(user.userId),
    };
  }

  @Get('ai/usage')
  @ApiOperation({ summary: 'Get Gemini API usage metrics and recent logs' })
  async getAiUsage() {
    return {
      success: true,
      message: 'AI usage summary retrieved successfully',
      data: await this.aiUsageService.getUsageSummary(),
    };
  }

  @Get('imports/summary')
  @ApiOperation({ summary: 'Get dynamic import summary metrics' })
  async getImportSummary() {
    return {
      success: true,
      message: 'Import summary retrieved successfully',
      data: await this.orchestrationService.getSummaryMetrics(),
    };
  }

  @Get('imports/ai/lookups')
  @ApiOperation({ summary: 'Get dynamic lookups for AI Smart Import wizard' })
  async getAiLookups() {
    return {
      success: true,
      message: 'AI import lookups retrieved successfully',
      data: await this.orchestrationService.getAiLookups(),
    };
  }

  @Post('imports/ai/discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Discover official sources using Gemini Search Grounding',
  })
  async discoverSources(
    @Body() dto: DiscoverSourcesDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Official source discovery completed',
      data: await this.discoveryService.discoverOfficialSources({
        ...dto,
        actorId: user.userId,
      }),
    };
  }

  @Post('imports/ai/validate-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Validate an official document URL against SSRF and domain rules',
  })
  async validateManualUrl(@Body() dto: ValidateManualUrlDto) {
    const safeUrl = await this.urlSecurity.assertSafePublicUrl(dto.url);
    const domain = this.urlSecurity.extractDomain(safeUrl.toString());
    return {
      success: true,
      message: 'URL validated safely',
      data: {
        url: safeUrl.toString(),
        domain,
        isGovOrNic:
          domain.endsWith('.gov.in') ||
          domain.endsWith('.nic.in') ||
          domain.endsWith('.ac.in'),
      },
    };
  }

  @Post('imports/ai/upload')
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  @ApiOperation({
    summary: 'Upload official PDF/XLSX/CSV/image documents for AI import',
  })
  async uploadDocuments(
    @UploadedFiles()
    files: Array<{ originalname: string; mimetype: string; buffer: Buffer }>,
  ) {
    const stagingKey = `uploads-${randomUUID()}`;
    const uploaded = [];
    for (const file of files ?? []) {
      const stored = await this.documentFetcher.storeUploadedBuffer({
        buffer: file.buffer,
        fileName: file.originalname,
        mimeType: file.mimetype,
        batchId: stagingKey,
      });
      uploaded.push({
        title: stored.fileName,
        documentType: stored.mimeType.includes('pdf')
          ? 'PDF'
          : stored.mimeType.includes('csv')
            ? 'CSV'
            : stored.mimeType.includes('spreadsheet')
              ? 'XLSX'
              : 'IMAGE',
        storagePath: stored.storagePath,
        checksumSha256: stored.checksumSha256,
        mimeType: stored.mimeType,
        fileSizeBytes: stored.fileSizeBytes,
        verificationStatus: 'VERIFIED_OFFICIAL',
      });
    }
    return {
      success: true,
      message: `${uploaded.length} document(s) uploaded and verified`,
      data: { files: uploaded },
    };
  }

  @Post('imports/ai/batches')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create an AI import batch and enqueue extraction job',
  })
  async createAiBatch(
    @Body() dto: CreateAiImportBatchDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'AI import batch created and queued',
      data: await this.orchestrationService.createAiBatch({
        ...dto,
        actorId: user.userId,
        correlationId,
      }),
    };
  }

  @Get('imports/batches/:id')
  @ApiOperation({
    summary: 'Get AI import batch details, sources, jobs, and staging metrics',
  })
  async getBatchDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return {
      success: true,
      message: 'Import batch retrieved successfully',
      data: await this.orchestrationService.getBatchDetail(id),
    };
  }

  @Get('imports/batches/:id/records')
  @ApiOperation({
    summary: 'List paginated staging records for an import batch',
  })
  async getBatchRecords(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query() query: ListBatchRecordsQueryDto,
  ) {
    return this.orchestrationService.getBatchRecords(id, query);
  }

  @Get('imports/batches/:id/errors')
  @ApiOperation({ summary: 'Get processing errors for an import batch' })
  async getBatchErrors(@Param('id', new ParseUUIDPipe()) id: string) {
    return {
      success: true,
      message: 'Import batch errors retrieved successfully',
      data: await this.orchestrationService.getBatchErrors(id),
    };
  }

  @Patch('imports/batches/:id/records/:recordId')
  @ApiOperation({ summary: 'Edit and re-validate a staged import record' })
  async updateRecord(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('recordId', new ParseUUIDPipe()) recordId: string,
    @Body() dto: UpdateStagingRecordDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Staging record updated and re-validated',
      data: await this.orchestrationService.updateRecord({
        batchId: id,
        recordId,
        normalizedPayload: dto.normalizedPayload,
        actorId: user.userId,
        correlationId,
      }),
    };
  }

  @Post('imports/batches/:id/resolve-mappings')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Map unmapped institution/programme names and optionally save alias',
  })
  async resolveMappings(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ResolveMappingDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Reference mapping resolved and batch re-validated',
      data: await this.orchestrationService.resolveMappings({
        batchId: id,
        ...dto,
        actorId: user.userId,
        correlationId,
      }),
    };
  }

  @Post('imports/batches/:id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve validated staging records' })
  async approveRecords(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ApproveRecordsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Records approved successfully',
      data: await this.orchestrationService.approveRecords({
        batchId: id,
        ...dto,
        actorId: user.userId,
        correlationId,
      }),
    };
  }

  @Post('imports/batches/:id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject staging records' })
  async rejectRecords(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RejectRecordsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Records rejected successfully',
      data: await this.orchestrationService.rejectRecords({
        batchId: id,
        ...dto,
        actorId: user.userId,
        correlationId,
      }),
    };
  }

  @Post('imports/batches/:id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publish approved records to production educational tables',
  })
  async publishBatch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: PublishBatchDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Approved records published successfully',
      data: await this.publishingService.publishApprovedRecords({
        importBatchId: id,
        recordIds: dto.recordIds,
        actorId: user.userId,
        correlationId,
      }),
    };
  }

  @Post('imports/batches/:id/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry an import batch' })
  async retryBatch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Import batch re-queued',
      data: await this.orchestrationService.retryBatch(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('imports/batches/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an active import batch' })
  async cancelBatch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Import batch cancelled',
      data: await this.orchestrationService.cancelBatch(
        id,
        user.userId,
        correlationId,
      ),
    };
  }
}
