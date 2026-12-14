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
  ) {
    return this.discoveryService.listUniversities(search, stateId);
  }

  @Get('education-boards')
  @ApiOperation({ summary: 'List active education boards' })
  async listEducationBoards(@Query('stateId') stateId?: string) {
    return this.discoveryService.listEducationBoards(stateId);
  }

  @Get('programmes')
  @ApiOperation({ summary: 'List active programmes with taxonomy filters' })
  async listProgrammes(
    @Query('search') search?: string,
    @Query('educationLevelId') educationLevelId?: string,
    @Query('streamId') streamId?: string,
  ) {
    return this.discoveryService.listProgrammes({
      search,
      educationLevelId,
      streamId,
    });
  }

  @Get('examinations')
  @ApiOperation({ summary: 'List active examinations with filters' })
  async listExaminations(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.discoveryService.listExaminations({ search, categoryId });
  }
}
