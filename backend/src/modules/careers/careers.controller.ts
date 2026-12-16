import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { type AuthenticatedUser, CurrentUser, Public } from '../../common';
import { CareersService } from './careers.service';
import { CompareCareersDto, ListCareersQueryDto } from './dto/careers.dto';

@ApiTags('Careers Discovery')
@Public()
@Controller({ path: 'careers', version: '1' })
export class CareersController {
  constructor(private readonly careersService: CareersService) {}

  @Get('overview')
  @ApiOperation({
    summary:
      'Get career categories, Indian streams, education levels, skills, certifications, and verified portal references',
  })
  async getOverview() {
    return this.careersService.getOverview();
  }

  @Get()
  @ApiOperation({
    summary:
      'Search and filter verified career roles with optional AI intent interpretation',
  })
  async listCareers(@Query() query: ListCareersQueryDto) {
    return this.careersService.listCareers(query);
  }

  @Post('compare')
  @ApiOperation({ summary: 'Compare 2 to 3 career pathways side by side' })
  async compareCareers(
    @Body() dto: CompareCareersDto,
    @CurrentUser() user?: AuthenticatedUser,
  ) {
    return this.careersService.compareCareers(dto, user?.userId);
  }

  @Get(':slug')
  @ApiOperation({
    summary:
      'Get career profile by slug (verified DB record or clearly labelled AI exploratory profile)',
  })
  async getCareerBySlug(
    @Param('slug') slug: string,
    @Query('title') title?: string,
  ) {
    return this.careersService.getCareerBySlug(slug, title);
  }

  @Get(':slug/roadmap')
  @ApiOperation({ summary: 'Get career roadmap by slug' })
  async getCareerRoadmap(
    @Param('slug') slug: string,
    @Query('stage') stage?: string,
  ) {
    return this.careersService.getCareerRoadmapPublic(slug, stage);
  }

  @Get(':slug/programmes')
  @ApiOperation({ summary: 'Get academic programmes mapped to career' })
  async getCareerProgrammes(@Param('slug') slug: string) {
    return this.careersService.getCareerProgrammes(slug);
  }

  @Get(':slug/skills')
  @ApiOperation({
    summary: 'Get verified skills and certifications related to career',
  })
  async getCareerSkills(@Param('slug') slug: string) {
    return this.careersService.getCareerSkillsAndCertifications(slug);
  }

  @Get(':slug/certifications')
  @ApiOperation({ summary: 'Get certifications related to career' })
  async getCareerCertifications(@Param('slug') slug: string) {
    return this.careersService.getCareerSkillsAndCertifications(slug);
  }

  @Get(':slug/opportunities')
  @ApiOperation({
    summary: 'Get verified internships and official Indian opportunity portals',
  })
  async getCareerOpportunities(@Param('slug') slug: string) {
    return this.careersService.getCareerOpportunities(slug);
  }
}
