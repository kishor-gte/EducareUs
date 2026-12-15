import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireAdminMfa,
  RequireRoles,
} from '../../common';
import {
  DiscoverExaminationDto,
  BulkDiscoverExaminationsDto,
} from './dto/examination-ai.dto.js';
import { ExaminationIntelligenceService } from './services/examination-intelligence.service.js';

@ApiTags('Admin Examination AI')
@ApiBearerAuth()
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller('admin/examinations')
export class ExaminationAiController {
  constructor(
    private readonly examinationAiService: ExaminationIntelligenceService,
  ) {}

  @Get('ai/stats')
  @ApiOperation({ summary: 'Get examination AI dashboard stats' })
  async getStats() {
    return this.examinationAiService.getDashboardStats();
  }

  @Post('ai/discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discover a single examination with AI' })
  async discoverSingle(
    @Body() dto: DiscoverExaminationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.examinationAiService.discoverSingleExamination(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Post('ai/bulk-discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk discover examinations with AI' })
  async bulkDiscover(
    @Body() dto: BulkDiscoverExaminationsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.examinationAiService.bulkDiscoverExaminations(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Get('calendar')
  @ApiOperation({ summary: 'Get examination calendar events' })
  async getCalendar(@Query('examinationId') examinationId?: string) {
    return this.examinationAiService.getCalendarEvents(examinationId);
  }

  @Get('ai/data-quality')
  @ApiOperation({ summary: 'Get examination data quality report' })
  async getDataQuality() {
    return this.examinationAiService.getDataQuality();
  }

  @Post('ai/duplicates/scan')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Scan for duplicate examinations' })
  async scanDuplicates() {
    return this.examinationAiService.scanDuplicates();
  }

  @Get(':id/detail')
  @ApiOperation({ summary: 'Get examination details workspace data' })
  async getDetail(@Param('id', ParseUUIDPipe) id: string) {
    return this.examinationAiService.getExaminationDetail(id);
  }

  @Post(':id/ai/action')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run AI action on examination' })
  async runAiAction(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      actionType: 'ENRICH' | 'VERIFY' | 'FETCH_UPDATES' | 'SYLLABUS';
    },
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.examinationAiService.runExaminationAiAction(
      id,
      body.actionType,
      user.userId,
      correlationId,
    );
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish examination' })
  async publish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.examinationAiService.updateExaminationPublication(
      id,
      true,
      user.userId,
      correlationId,
    );
  }

  @Post(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Unpublish examination' })
  async unpublish(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.examinationAiService.updateExaminationPublication(
      id,
      false,
      user.userId,
      correlationId,
    );
  }
}
