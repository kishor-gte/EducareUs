import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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
  DiscoverAdmissionDto,
  AnalyzeAdmissionTrendsDto,
} from './dto/admission-ai.dto';
import { AdmissionIntelligenceService } from './services/admission-intelligence.service';

@ApiTags('Admin Admission AI')
@ApiBearerAuth()
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller('admin/admissions')
export class AdmissionAiController {
  constructor(
    private readonly admissionAiService: AdmissionIntelligenceService,
  ) {}

  @Get('ai/stats')
  @ApiOperation({ summary: 'Get admission AI dashboard stats' })
  async getStats() {
    return this.admissionAiService.getDashboardStats();
  }

  @Post('ai/discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discover official admission data with AI' })
  async discover(
    @Body() dto: DiscoverAdmissionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.admissionAiService.discoverAdmissionData(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Get('analytics/cutoff-trends')
  @ApiOperation({ summary: 'Get deterministic historical cutoff trends' })
  async getCutoffTrends(
    @Query('examinationId') examinationId?: string,
    @Query('academicSessionId') academicSessionId?: string,
  ) {
    return this.admissionAiService.getCutoffTrends({
      examinationId,
      academicSessionId,
    });
  }

  @Get('analytics/coverage')
  @ApiOperation({ summary: 'Get admission data coverage' })
  async getCoverage() {
    return this.admissionAiService.getDataCoverage();
  }

  @Get('ai/data-quality')
  @ApiOperation({ summary: 'Get admission data quality issues' })
  async getDataQuality() {
    return this.admissionAiService.getDataQuality();
  }

  @Post('analytics/ai-summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Summarize verified admission analytics with AI' })
  async summarizeAnalytics(
    @Body() dto: AnalyzeAdmissionTrendsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.admissionAiService.summarizeAnalyticsWithAi(
      dto,
      user.userId,
      correlationId,
    );
  }
}
