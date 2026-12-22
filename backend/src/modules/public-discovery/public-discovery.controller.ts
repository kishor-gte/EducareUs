import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common';
import {
  type ListInstitutionsQuery,
  PublicDiscoveryService,
} from './public-discovery.service';

@ApiTags('Public Discovery')
@Public()
@Controller({ path: 'public', version: '1' })
export class PublicDiscoveryController {
  constructor(private readonly discoveryService: PublicDiscoveryService) {}

  @Get('filters')
  @ApiOperation({ summary: 'Get dynamic filter options for public directory' })
  async getFilterOptions() {
    return this.discoveryService.getFilterOptions();
  }

  @Get('districts')
  @ApiOperation({ summary: 'Get districts for a state' })
  async listDistricts(@Query('stateId') stateId?: string) {
    return this.discoveryService.listDistricts(stateId);
  }

  @Get('institutions')
  @ApiOperation({
    summary: 'List verified and published institutions with filters',
  })
  async listInstitutions(@Query() query: ListInstitutionsQuery) {
    return this.discoveryService.listInstitutions(query);
  }

  @Get('institutions/:slug')
  @ApiOperation({
    summary: 'Get verified and published institution details by slug',
  })
  async getInstitutionBySlug(@Param('slug') slug: string) {
    return this.discoveryService.getInstitutionBySlug(slug);
  }

  @Get('universities')
  @ApiOperation({ summary: 'List verified and published universities' })
  async listUniversities(
    @Query('search') search?: string,
    @Query('stateId') stateId?: string,
    @Query('universityCategory') universityCategory?: string,
  ) {
    return this.discoveryService.listUniversities(
      search,
      stateId,
      universityCategory,
    );
  }

  @Get('universities/:slug')
  @ApiOperation({
    summary: 'Get verified and published university details by slug',
  })
  async getUniversityBySlug(@Param('slug') slug: string) {
    return this.discoveryService.getUniversityBySlug(slug);
  }

  @Get('education-boards')
  @ApiOperation({ summary: 'List active education boards' })
  async listEducationBoards(@Query('stateId') stateId?: string) {
    return this.discoveryService.listEducationBoards(stateId);
  }

  @Get('programmes')
  @ApiOperation({
    summary:
      'List verified and published programmes with taxonomy filters and pagination',
  })
  async listProgrammes(
    @Query('search') search?: string,
    @Query('educationLevelId') educationLevelId?: string,
    @Query('level') level?: string,
    @Query('streamId') streamId?: string,
    @Query('disciplineId') disciplineId?: string,
    @Query('qualificationId') qualificationId?: string,
    @Query('studyModeId') studyModeId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.listProgrammes({
      search,
      educationLevelId,
      level,
      streamId,
      disciplineId,
      qualificationId,
      studyModeId,
      page,
      limit,
    });
  }

  @Get('programmes/:slug')
  @ApiOperation({
    summary: 'Get verified and published programme details by slug or code',
  })
  async getProgrammeBySlug(@Param('slug') slug: string) {
    return this.discoveryService.getProgrammeBySlug(slug);
  }

  @Get('examinations')
  @ApiOperation({
    summary: 'List verified and published examinations with filters',
  })
  async listExaminations(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('authorityId') authorityId?: string,
    @Query('scopeLevel') scopeLevel?: string,
    @Query('stateId') stateId?: string,
    @Query('competitiveOnly') competitiveOnly?: string,
    @Query('sort') sort?: 'name_asc' | 'name_desc',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.listExaminations({
      search,
      categoryId,
      authorityId,
      scopeLevel,
      stateId,
      competitiveOnly,
      sort,
      page,
      limit,
    });
  }

  @Get('examinations/:slug')
  @ApiOperation({
    summary: 'Get verified and published examination details by slug or code',
  })
  async getExaminationBySlug(@Param('slug') slug: string) {
    return this.discoveryService.getExaminationBySlug(slug);
  }

  @Get('exam-calendar')
  @ApiOperation({
    summary: 'List published examination schedule events for calendar',
  })
  async listExamCalendar(
    @Query('month') month?: string,
    @Query('eventType') eventType?: string,
    @Query('examinationId') examinationId?: string,
    @Query('examinationIds') examinationIds?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.discoveryService.listExamCalendar({
      month,
      eventType,
      examinationId,
      examinationIds,
      categoryId,
    });
  }

  @Get('admissions')
  @ApiOperation({
    summary: 'List active admission cycles and associated offerings',
  })
  async listAdmissions(
    @Query('search') search?: string,
    @Query('academicSessionId') academicSessionId?: string,
    @Query('authorityId') authorityId?: string,
    @Query('stateId') stateId?: string,
    @Query('sort') sort?: 'name_asc' | 'name_desc',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.listAdmissions({
      search,
      academicSessionId,
      authorityId,
      stateId,
      sort,
      page,
      limit,
    });
  }

  @Get('cutoffs')
  @ApiOperation({
    summary: 'List historical cutoffs for published institutions & offerings',
  })
  async listCutoffs(
    @Query('search') search?: string,
    @Query('examinationId') examinationId?: string,
    @Query('academicSessionId') academicSessionId?: string,
    @Query('institutionId') institutionId?: string,
    @Query('programmeId') programmeId?: string,
    @Query('quotaId') quotaId?: string,
    @Query('reservationCategoryId') reservationCategoryId?: string,
    @Query('cutoffType') cutoffType?: string,
    @Query('sort') sort?: 'rank_asc' | 'rank_desc' | 'year_desc',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.listCutoffs({
      search,
      examinationId,
      academicSessionId,
      institutionId,
      programmeId,
      quotaId,
      reservationCategoryId,
      cutoffType,
      sort,
      page,
      limit,
    });
  }

  @Get('cutoffs/trends')
  @ApiOperation({
    summary: 'Get comparable year-wise historical cutoff trends',
  })
  async getCutoffTrends(
    @Query('examinationId') examinationId?: string,
    @Query('programmeId') programmeId?: string,
    @Query('quotaId') quotaId?: string,
    @Query('reservationCategoryId') reservationCategoryId?: string,
    @Query('institutionId') institutionId?: string,
  ) {
    return this.discoveryService.getCutoffTrends({
      examinationId,
      programmeId,
      quotaId,
      reservationCategoryId,
      institutionId,
    });
  }

  @Get('streams')
  @ApiOperation({ summary: 'List active educational streams' })
  async listStreams() {
    return this.discoveryService.listStreams();
  }

  @Get('streams/:slug')
  @ApiOperation({
    summary: 'Get active stream details with paginated programmes',
  })
  async getStreamBySlug(
    @Param('slug') slug: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.discoveryService.getStreamBySlug(slug, { page, limit });
  }

  @Get('updates')
  @ApiOperation({
    summary:
      'List recent published examination schedules and active admission cycles',
  })
  async listUpdates() {
    return this.discoveryService.listUpdates();
  }
}
