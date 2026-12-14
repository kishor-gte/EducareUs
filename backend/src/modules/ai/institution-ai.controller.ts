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
import {
  ApiBearerAuth,
  ApiOkResponse,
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
  BulkDiscoverInstitutionsDto,
  DiscoverAffiliatedCollegesDto,
  DiscoverBoardsDto,
  DiscoverSingleInstitutionDto,
  DiscoverUniversitiesDto,
  EnrichInstitutionDto,
  ExtractCompleteInstitutionDto,
  InstitutionAiListQueryDto,
  ResolveDuplicateGroupDto,
  ReviewChangeProposalDto,
  SaveAffiliatedCollegesDto,
  SaveAiInstitutionDto,
  SaveDiscoveredBoardsDto,
  SaveDiscoveredProgrammesDto,
  SaveDiscoveredUniversitiesDto,
} from './dto/institution-ai.dto';
import { InstitutionIntelligenceService } from './services/institution-intelligence.service';

@ApiTags('Administrator — AI Institutions, Universities & Boards')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin', version: '1' })
export class InstitutionAiController {
  constructor(
    private readonly institutionAiService: InstitutionIntelligenceService,
  ) {}

  @Get('institutions/ai/stats')
  @ApiOperation({
    summary:
      'Get real-time Institutions, Universities & Boards dashboard stats',
  })
  @ApiOkResponse({ description: 'Dashboard stats retrieved' })
  async getDashboardStats() {
    return {
      success: true,
      message: 'Institution dashboard statistics retrieved',
      data: await this.institutionAiService.getDashboardStats(),
    };
  }

  @Get('institutions/ai/proposals')
  @ApiOperation({
    summary: 'List AI enrichment change proposals (paginated)',
  })
  async listProposals(@Query() query: InstitutionAiListQueryDto) {
    return this.institutionAiService.listChangeProposals(query);
  }

  @Post('institutions/ai/proposals/:proposalId/review')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve or reject an AI change proposal' })
  async reviewProposal(
    @Param('proposalId', new ParseUUIDPipe()) proposalId: string,
    @Body() dto: ReviewChangeProposalDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: `Proposal ${dto.decision === 'APPROVE' ? 'approved' : 'rejected'}`,
      data: await this.institutionAiService.reviewChangeProposal(
        proposalId,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('institutions/ai/data-quality')
  @ApiOperation({
    summary: 'Get institution data quality & completeness report (paginated)',
  })
  async getDataQuality(@Query() query: InstitutionAiListQueryDto) {
    return this.institutionAiService.getDataQualityReport(query);
  }

  @Post('institutions/ai/duplicates/scan')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Scan active institutions for potential duplicates',
  })
  async scanDuplicates(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Duplicate scan completed',
      data: await this.institutionAiService.scanDuplicates(user.userId),
    };
  }

  @Get('institutions/ai/duplicates')
  @ApiOperation({ summary: 'List institution duplicate groups (paginated)' })
  async listDuplicates(@Query() query: InstitutionAiListQueryDto) {
    return this.institutionAiService.listDuplicateGroups(query);
  }

  @Post('institutions/ai/duplicates/:groupId/resolve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Merge or dismiss an institution duplicate group' })
  async resolveDuplicate(
    @Param('groupId', new ParseUUIDPipe()) groupId: string,
    @Body() dto: ResolveDuplicateGroupDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Duplicate group resolved',
      data: await this.institutionAiService.resolveDuplicateGroup(
        groupId,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('institutions/ai/verification-history')
  @ApiOperation({
    summary: 'List institution verification history (paginated)',
  })
  async listVerificationHistory(@Query() query: InstitutionAiListQueryDto) {
    return this.institutionAiService.listVerificationHistory(query);
  }

  @Post('institutions/ai/discover-single')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discover official institution candidates via AI' })
  async discoverSingle(
    @Body() dto: DiscoverSingleInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Institution discovery completed',
      data: await this.institutionAiService.discoverSingleInstitution(
        dto,
        user.userId,
      ),
    };
  }

  @Post('institutions/ai/extract-complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Extract complete institution details from verified official URL',
  })
  async extractComplete(
    @Body() dto: ExtractCompleteInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Institution details extracted',
      data: await this.institutionAiService.extractCompleteInstitution(
        dto,
        user.userId,
      ),
    };
  }

  @Post('institutions/ai/save')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Save or publish AI-extracted institution record',
  })
  async saveAiInstitution(
    @Body() dto: SaveAiInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution saved successfully',
      data: await this.institutionAiService.saveAiInstitution(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('institutions/ai/discover-bulk')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Discover institutions in bulk by location and type',
  })
  async discoverBulk(
    @Body() dto: BulkDiscoverInstitutionsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Bulk institution discovery completed',
      data: await this.institutionAiService.bulkDiscoverInstitutions(
        dto,
        user.userId,
      ),
    };
  }

  @Get('institutions/:id/detail')
  @ApiOperation({
    summary: 'Get complete institution detail, relations, and verification log',
  })
  async getInstitutionDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return {
      success: true,
      message: 'Institution detail retrieved',
      data: await this.institutionAiService.getInstitutionDetail(id),
    };
  }

  @Post('institutions/:id/ai/enrich')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Enrich missing institution fields into change proposals',
  })
  async enrichInstitution(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: EnrichInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution enrichment proposals generated',
      data: await this.institutionAiService.enrichInstitution(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('institutions/:id/ai/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify existing institution against official web sources',
  })
  async verifyInstitution(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution official verification completed',
      data: await this.institutionAiService.verifyInstitutionOfficialInfo(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('institutions/:id/ai/discover-programmes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Discover academic programme offerings for an institution',
  })
  async discoverProgrammes(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Programme discovery completed',
      data: await this.institutionAiService.discoverProgrammesForInstitution(
        id,
        user.userId,
      ),
    };
  }

  @Post('institutions/:id/ai/save-programmes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Map and save discovered programmes to institution offerings',
  })
  async saveProgrammes(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SaveDiscoveredProgrammesDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Programme offerings mapped',
      data: await this.institutionAiService.saveDiscoveredProgrammes(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('universities/ai/discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discover universities using AI grounding' })
  async discoverUniversities(
    @Body() dto: DiscoverUniversitiesDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'University discovery completed',
      data: await this.institutionAiService.discoverUniversities(
        dto,
        user.userId,
      ),
    };
  }

  @Post('universities/ai/save')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Save discovered universities' })
  async saveUniversities(
    @Body() dto: SaveDiscoveredUniversitiesDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Universities saved',
      data: await this.institutionAiService.saveDiscoveredUniversities(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('universities/:id/ai/discover-colleges')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Discover affiliated colleges for a university via AI',
  })
  async discoverAffiliatedColleges(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: DiscoverAffiliatedCollegesDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Affiliated colleges discovery completed',
      data: await this.institutionAiService.discoverAffiliatedColleges(
        id,
        dto,
        user.userId,
      ),
    };
  }

  @Post('universities/:id/ai/save-colleges')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Map and save discovered affiliated colleges to university',
  })
  async saveAffiliatedColleges(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SaveAffiliatedCollegesDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Affiliated colleges mapped',
      data: await this.institutionAiService.saveAffiliatedColleges(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('boards/ai/discover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Discover education boards using AI grounding' })
  async discoverBoards(
    @Body() dto: DiscoverBoardsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return {
      success: true,
      message: 'Education board discovery completed',
      data: await this.institutionAiService.discoverBoards(dto, user.userId),
    };
  }

  @Post('boards/ai/save')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Save discovered education boards' })
  async saveBoards(
    @Body() dto: SaveDiscoveredBoardsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education boards saved',
      data: await this.institutionAiService.saveDiscoveredBoards(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }
}
