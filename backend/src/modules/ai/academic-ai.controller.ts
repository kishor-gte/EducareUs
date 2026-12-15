import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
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
  BulkDiscoverProgrammesDto,
  ClassifyProgrammeDto,
  DiscoverSingleProgrammeDto,
  ResolveDuplicateProgrammesDto,
  ResolveOfferingMappingsDto,
} from './dto/academic-ai.dto';
import { AcademicIntelligenceService } from './services/academic-intelligence.service';

@ApiTags('Administrator — AI Academic Taxonomy & Programme Intelligence')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/academics', version: '1' })
export class AcademicAiController {
  constructor(
    private readonly academicAiService: AcademicIntelligenceService,
  ) {}

  @Get('ai/stats')
  @ApiOperation({ summary: 'Get Academic Taxonomy AI dashboard statistics' })
  async getStats() {
    return this.academicAiService.getDashboardStats();
  }

  @Post('ai/discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discover a single academic programme with AI' })
  async discoverSingle(
    @Body() dto: DiscoverSingleProgrammeDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.discoverSingleProgramme(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Post('ai/bulk-discover')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Start bulk academic programme discovery job' })
  async bulkDiscover(
    @Body() dto: BulkDiscoverProgrammesDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.bulkDiscoverProgrammes(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Post('ai/classify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Classify an academic programme name' })
  async classify(
    @Body() dto: ClassifyProgrammeDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.classifyProgramme(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Get('ai/data-quality')
  @ApiOperation({ summary: 'Get deterministic academic data quality metrics' })
  async getDataQuality() {
    return this.academicAiService.getDataQuality();
  }

  @Get('ai/duplicates')
  @ApiOperation({ summary: 'Scan for potential duplicate programmes' })
  async scanDuplicates() {
    return this.academicAiService.scanDuplicates();
  }

  @Post('ai/duplicates/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve a duplicate programme group' })
  async resolveDuplicate(
    @Body() dto: ResolveDuplicateProgrammesDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.resolveDuplicate(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Get('ai/unmapped-offerings')
  @ApiOperation({ summary: 'List institution programme offerings' })
  async listUnmappedOfferings() {
    return this.academicAiService.listUnmappedOfferings();
  }

  @Post('ai/resolve-offering-mappings')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Resolve programme offering mappings' })
  async resolveOfferingMappings(
    @Body() dto: ResolveOfferingMappingsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.resolveOfferingMappings(
      dto,
      user.userId,
      correlationId,
    );
  }

  @Get('programmes/:id/details')
  @ApiOperation({ summary: 'Get programme details and offerings' })
  async getProgrammeDetails(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicAiService.getProgrammeDetails(id);
  }

  @Post('programmes/:id/ai/enrich')
  @HttpCode(HttpStatus.OK)
  async enrichProgramme(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.runProgrammeAiAction(
      id,
      'ENRICH',
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/ai/verify')
  @HttpCode(HttpStatus.OK)
  async verifyProgramme(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.runProgrammeAiAction(
      id,
      'VERIFY',
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/ai/discover-eligibility')
  @HttpCode(HttpStatus.OK)
  async discoverEligibility(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.runProgrammeAiAction(
      id,
      'ELIGIBILITY',
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/ai/discover-specializations')
  @HttpCode(HttpStatus.OK)
  async discoverSpecializations(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.runProgrammeAiAction(
      id,
      'SPECIALIZATIONS',
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/ai/discover-pathways')
  @HttpCode(HttpStatus.OK)
  async discoverPathways(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.runProgrammeAiAction(
      id,
      'PATHWAYS',
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/ai/discover-examinations')
  @HttpCode(HttpStatus.OK)
  async discoverExaminations(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.runProgrammeAiAction(
      id,
      'EXAMINATIONS',
      user.userId,
      correlationId,
    );
  }

  @Get('programmes/:id/eligibilities')
  async listEligibilities(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicAiService.listProgrammeEligibilities(id);
  }

  @Post('programmes/:id/eligibilities')
  async createEligibility(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      entryQualificationLevelId: string;
      pathwayType: string;
      requiredStreamId?: string;
      minPercentage?: number;
      minAge?: number;
      maxAge?: number;
      isLateralEntry?: boolean;
      isAlternativePathway?: boolean;
      notes?: string;
    },
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.createProgrammeEligibility(
      id,
      body,
      user.userId,
      correlationId,
    );
  }

  @Get('programmes/:id/examinations')
  async listExams(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicAiService.listProgrammeExams(id);
  }

  @Post('programmes/:id/examinations')
  async mapExam(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { examinationId: string; isMandatory?: boolean },
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.mapProgrammeExam(
      id,
      body.examinationId,
      body.isMandatory ?? false,
      user.userId,
      correlationId,
    );
  }

  @Get('programmes/:id/pathways')
  async listPathways(@Param('id', ParseUUIDPipe) id: string) {
    return this.academicAiService.listProgrammePathways(id);
  }

  @Post('programmes/:id/pathways')
  async createPathway(
    @Param('id', ParseUUIDPipe) id: string,
    @Body()
    body: {
      pathwayName: string;
      targetProgrammeId?: string;
      targetEducationLevelId?: string;
      isLateralEntry?: boolean;
      description?: string;
    },
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.createProgrammePathway(
      id,
      body,
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/publish')
  @HttpCode(HttpStatus.OK)
  async publishProgramme(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.updateProgrammePublication(
      id,
      true,
      user.userId,
      correlationId,
    );
  }

  @Post('programmes/:id/unpublish')
  @HttpCode(HttpStatus.OK)
  async unpublishProgramme(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.academicAiService.updateProgrammePublication(
      id,
      false,
      user.userId,
      correlationId,
    );
  }
}
