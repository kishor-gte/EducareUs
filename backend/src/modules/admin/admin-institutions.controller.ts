import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { AdminInstitutionsService } from './admin-institutions.service';
import { BulkDeleteDto } from './dto/bulk-delete.dto';
import {
  AdminListBoardsQueryDto,
  AdminListInstitutionsQueryDto,
  AdminListUniversitiesQueryDto,
  CreateBoardDto,
  CreateInstitutionAccreditationDto,
  CreateInstitutionAffiliationDto,
  CreateInstitutionDto,
  CreateInstitutionFacilityDto,
  CreateInstitutionFeeDto,
  CreateInstitutionPlacementDto,
  CreateInstitutionProgrammeOfferingDto,
  CreateInstitutionRankingDto,
  CreateInstitutionRecognitionDto,
  CreateInstitutionWebsiteDto,
  CreateUniversityDto,
  LinkUniversityAffiliationDto,
  LinkUniversityConstituentDto,
  ManualVerifyInstitutionDto,
  UpdateBoardDto,
  UpdateInstitutionDto,
  UpdateInstitutionProgrammeOfferingDto,
  UpdateUniversityDto,
} from './dto/admin-institutions.dto';

@ApiTags('Administrator — Institutions & Boards')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin', version: '1' })
export class AdminInstitutionsController {
  constructor(
    private readonly adminInstitutionsService: AdminInstitutionsService,
  ) {}

  @Get('geo/districts')
  @ApiOperation({
    summary: 'Get all districts for a state (synced from live external API)',
  })
  async getGeoDistricts(
    @Query('stateId', new ParseUUIDPipe()) stateId: string,
  ) {
    return {
      success: true,
      message: 'Districts retrieved successfully',
      data: await this.adminInstitutionsService.getGeoDistrictsByState(stateId),
    };
  }

  @Get('geo/cities')
  @ApiOperation({
    summary:
      'Get cities/towns for a state and optional district from live APIs',
  })
  async getGeoCities(
    @Query('stateId') stateId?: string,
    @Query('districtId') districtId?: string,
    @Query('district') district?: string,
  ) {
    return {
      success: true,
      message: 'Cities retrieved successfully',
      data: await this.adminInstitutionsService.getGeoCities({
        stateId,
        districtId,
        district,
      }),
    };
  }

  @Get('geo/pincode')
  @ApiOperation({
    summary: 'Resolve Indian 6-digit PIN code for a city/town from live APIs',
  })
  async lookupGeoPincode(
    @Query('city') city: string,
    @Query('state') state?: string,
    @Query('district') district?: string,
  ) {
    return {
      success: true,
      message: 'PIN code lookup completed',
      data: await this.adminInstitutionsService.lookupGeoPincode({
        city: city ?? '',
        state,
        district,
      }),
    };
  }

  @Get('geo/address-autocomplete')
  @ApiOperation({
    summary: 'Autocomplete Indian campus addresses from live geocoding APIs',
  })
  async autocompleteGeoAddress(
    @Query('q') q: string,
    @Query('state') state?: string,
    @Query('district') district?: string,
    @Query('city') city?: string,
  ) {
    return {
      success: true,
      message: 'Address suggestions retrieved successfully',
      data: await this.adminInstitutionsService.autocompleteGeoAddress({
        q: q ?? '',
        state,
        district,
        city,
      }),
    };
  }

  @Post('districts')
  @ApiOperation({ summary: 'Create or return a district by stateId and name' })
  async createDistrict(@Body() body: { stateId?: string; name?: string }) {
    const stateId = (body?.stateId ?? '').trim();
    const rawName = (body?.name ?? '').trim();
    if (!stateId || !rawName) {
      return {
        success: false,
        message: 'stateId and district name are required',
        data: null,
      };
    }
    const created = await this.adminInstitutionsService.createOrGetDistrict(
      stateId,
      rawName,
    );
    return {
      success: true,
      message: 'District saved successfully',
      data: created,
    };
  }

  @Post('institution-types')
  @ApiOperation({ summary: 'Create or return an institution type by name' })
  async createInstitutionType(@Body() body: { name?: string }) {
    const rawName = (body?.name ?? '').trim();
    if (!rawName) {
      return {
        success: false,
        message: 'Institution type name is required',
        data: null,
      };
    }
    const created =
      await this.adminInstitutionsService.createOrGetInstitutionType(rawName);
    return {
      success: true,
      message: 'Institution type saved successfully',
      data: created,
    };
  }

  @Get('institutions/lookups')
  @ApiOperation({
    summary: 'Get institution types, ownerships, countries, and states',
  })
  @ApiOkResponse({ description: 'Lookups retrieved' })
  async getLookups() {
    return {
      success: true,
      message: 'Institution lookups retrieved successfully',
      data: await this.adminInstitutionsService.getLookups(),
    };
  }

  @Get('institutions')
  @ApiOperation({ summary: 'List educational institutions' })
  @ApiOkResponse({ description: 'Institutions retrieved' })
  async listInstitutions(@Query() query: AdminListInstitutionsQueryDto) {
    return this.adminInstitutionsService.listInstitutions(query);
  }

  @Post('institutions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create educational institution' })
  async createInstitution(
    @Body() dto: CreateInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution created successfully',
      data: await this.adminInstitutionsService.createInstitution(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('institutions/:id')
  @ApiOperation({ summary: 'Update educational institution' })
  async updateInstitution(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution updated successfully',
      data: await this.adminInstitutionsService.updateInstitution(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('universities')
  @ApiOperation({ summary: 'List universities' })
  async listUniversities(@Query() query: AdminListUniversitiesQueryDto) {
    return this.adminInstitutionsService.listUniversities(query);
  }

  @Get('universities/:id')
  @ApiOperation({ summary: 'Get university details' })
  async getUniversityDetail(@Param('id', new ParseUUIDPipe()) id: string) {
    return {
      success: true,
      message: 'University details retrieved successfully',
      data: await this.adminInstitutionsService.getUniversityDetail(id),
    };
  }

  @Post('universities')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create university' })
  async createUniversity(
    @Body() dto: CreateUniversityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'University created successfully',
      data: await this.adminInstitutionsService.createUniversity(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('universities/:id')
  @ApiOperation({ summary: 'Update university' })
  async updateUniversity(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUniversityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'University updated successfully',
      data: await this.adminInstitutionsService.updateUniversity(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('boards')
  @ApiOperation({ summary: 'List education boards' })
  async listBoards(@Query() query: AdminListBoardsQueryDto) {
    return this.adminInstitutionsService.listBoards(query);
  }

  @Post('boards')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create education board' })
  async createBoard(
    @Body() dto: CreateBoardDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education board created successfully',
      data: await this.adminInstitutionsService.createBoard(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('boards/:id')
  @ApiOperation({ summary: 'Update education board' })
  async updateBoard(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateBoardDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education board updated successfully',
      data: await this.adminInstitutionsService.updateBoard(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('institutions/:id/programmes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Manually add programme offering to institution' })
  async addProgrammeOffering(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionProgrammeOfferingDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Programme offering added successfully',
      data: await this.adminInstitutionsService.addProgrammeOffering(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('institutions/:id/programmes/:offeringId')
  @ApiOperation({ summary: 'Update institution programme offering' })
  async updateProgrammeOffering(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('offeringId', new ParseUUIDPipe()) offeringId: string,
    @Body() dto: UpdateInstitutionProgrammeOfferingDto,
  ) {
    return {
      success: true,
      message: 'Programme offering updated successfully',
      data: await this.adminInstitutionsService.updateProgrammeOffering(
        id,
        offeringId,
        dto,
      ),
    };
  }

  @Delete('institutions/:id/programmes/:offeringId')
  @ApiOperation({ summary: 'Delete institution programme offering' })
  async deleteProgrammeOffering(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('offeringId', new ParseUUIDPipe()) offeringId: string,
  ) {
    return {
      success: true,
      message: 'Programme offering removed successfully',
      data: await this.adminInstitutionsService.deleteProgrammeOffering(
        id,
        offeringId,
      ),
    };
  }

  @Post('institutions/:id/affiliations')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add university affiliation' })
  async addAffiliation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionAffiliationDto,
  ) {
    return {
      success: true,
      message: 'Affiliation added successfully',
      data: await this.adminInstitutionsService.addAffiliation(id, dto),
    };
  }

  @Delete('institutions/:id/affiliations/:affiliationId')
  @ApiOperation({ summary: 'Remove university affiliation' })
  async deleteAffiliation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('affiliationId', new ParseUUIDPipe()) affiliationId: string,
  ) {
    return {
      success: true,
      message: 'Affiliation removed successfully',
      data: await this.adminInstitutionsService.deleteAffiliation(
        id,
        affiliationId,
      ),
    };
  }

  @Post('institutions/:id/accreditations')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add accreditation' })
  async addAccreditation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionAccreditationDto,
  ) {
    return {
      success: true,
      message: 'Accreditation added successfully',
      data: await this.adminInstitutionsService.addAccreditation(id, dto),
    };
  }

  @Delete('institutions/:id/accreditations/:accreditationId')
  @ApiOperation({ summary: 'Remove accreditation' })
  async deleteAccreditation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('accreditationId', new ParseUUIDPipe()) accreditationId: string,
  ) {
    return {
      success: true,
      message: 'Accreditation removed successfully',
      data: await this.adminInstitutionsService.deleteAccreditation(
        id,
        accreditationId,
      ),
    };
  }

  @Post('institutions/:id/recognitions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add regulatory recognition' })
  async addRecognition(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionRecognitionDto,
  ) {
    return {
      success: true,
      message: 'Regulatory recognition added successfully',
      data: await this.adminInstitutionsService.addRecognition(id, dto),
    };
  }

  @Delete('institutions/:id/recognitions/:recognitionId')
  @ApiOperation({ summary: 'Remove regulatory recognition' })
  async deleteRecognition(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('recognitionId', new ParseUUIDPipe()) recognitionId: string,
  ) {
    return {
      success: true,
      message: 'Regulatory recognition removed successfully',
      data: await this.adminInstitutionsService.deleteRecognition(
        id,
        recognitionId,
      ),
    };
  }

  @Post('institutions/:id/fees')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add programme fee structure' })
  async addFeeStructure(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionFeeDto,
  ) {
    return {
      success: true,
      message: 'Fee structure added successfully',
      data: await this.adminInstitutionsService.addFeeStructure(id, dto),
    };
  }

  @Delete('institutions/:id/fees/:feeId')
  @ApiOperation({ summary: 'Remove programme fee structure' })
  async deleteFeeStructure(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('feeId', new ParseUUIDPipe()) feeId: string,
  ) {
    return {
      success: true,
      message: 'Fee structure removed successfully',
      data: await this.adminInstitutionsService.deleteFeeStructure(id, feeId),
    };
  }

  @Post('institutions/:id/websites')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add official website/source URL' })
  async addWebsite(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionWebsiteDto,
  ) {
    return {
      success: true,
      message: 'Official source added successfully',
      data: await this.adminInstitutionsService.addWebsite(id, dto),
    };
  }

  @Delete('institutions/:id/websites/:websiteId')
  @ApiOperation({ summary: 'Remove official website/source URL' })
  async deleteWebsite(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('websiteId', new ParseUUIDPipe()) websiteId: string,
  ) {
    return {
      success: true,
      message: 'Official source removed successfully',
      data: await this.adminInstitutionsService.deleteWebsite(id, websiteId),
    };
  }

  @Post('institutions/:id/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Manually verify institution and record verification history',
  })
  async manualVerifyInstitution(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ManualVerifyInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution verification recorded',
      data: await this.adminInstitutionsService.manualVerifyInstitution(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('institutions/:id/rankings')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add institution ranking' })
  async addRanking(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionRankingDto,
  ) {
    return {
      success: true,
      message: 'Ranking added successfully',
      data: await this.adminInstitutionsService.addRanking(id, dto),
    };
  }

  @Delete('institutions/:id/rankings/:rankingId')
  @ApiOperation({ summary: 'Remove institution ranking' })
  async deleteRanking(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('rankingId', new ParseUUIDPipe()) rankingId: string,
  ) {
    return {
      success: true,
      message: 'Ranking removed successfully',
      data: await this.adminInstitutionsService.deleteRanking(id, rankingId),
    };
  }

  @Post('institutions/:id/facilities')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add campus facility' })
  async addFacility(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionFacilityDto,
  ) {
    return {
      success: true,
      message: 'Facility added successfully',
      data: await this.adminInstitutionsService.addFacility(id, dto),
    };
  }

  @Delete('institutions/:id/facilities/:facilityId')
  @ApiOperation({ summary: 'Remove campus facility' })
  async deleteFacility(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('facilityId', new ParseUUIDPipe()) facilityId: string,
  ) {
    return {
      success: true,
      message: 'Facility removed successfully',
      data: await this.adminInstitutionsService.deleteFacility(id, facilityId),
    };
  }

  @Post('institutions/:id/placements')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add placement statistics record' })
  async addPlacement(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateInstitutionPlacementDto,
  ) {
    return {
      success: true,
      message: 'Placement statistics added successfully',
      data: await this.adminInstitutionsService.addPlacement(id, dto),
    };
  }

  @Delete('institutions/:id/placements/:placementId')
  @ApiOperation({ summary: 'Remove placement statistics record' })
  async deletePlacement(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('placementId', new ParseUUIDPipe()) placementId: string,
  ) {
    return {
      success: true,
      message: 'Placement statistics removed successfully',
      data: await this.adminInstitutionsService.deletePlacement(
        id,
        placementId,
      ),
    };
  }

  @Post('universities/:id/constituents')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Link constituent/parent-owned institution to university',
  })
  async linkUniversityConstituent(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: LinkUniversityConstituentDto,
  ) {
    return {
      success: true,
      message: 'Constituent institution linked successfully',
      data: await this.adminInstitutionsService.linkUniversityConstituent(
        id,
        dto,
      ),
    };
  }

  @Delete('universities/:id/constituents/:institutionId')
  @ApiOperation({ summary: 'Unlink constituent institution from university' })
  async unlinkUniversityConstituent(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('institutionId', new ParseUUIDPipe()) institutionId: string,
  ) {
    return {
      success: true,
      message: 'Constituent institution unlinked successfully',
      data: await this.adminInstitutionsService.unlinkUniversityConstituent(
        id,
        institutionId,
      ),
    };
  }

  @Post('universities/:id/affiliations')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Link affiliated institution to university' })
  async linkUniversityAffiliation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: LinkUniversityAffiliationDto,
  ) {
    return {
      success: true,
      message: 'Affiliated institution linked successfully',
      data: await this.adminInstitutionsService.linkUniversityAffiliation(
        id,
        dto,
      ),
    };
  }

  @Delete('universities/:id/affiliations/:affiliationId')
  @ApiOperation({ summary: 'Unlink affiliated institution from university' })
  async unlinkUniversityAffiliation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('affiliationId', new ParseUUIDPipe()) affiliationId: string,
  ) {
    return {
      success: true,
      message: 'Affiliated institution unlinked successfully',
      data: await this.adminInstitutionsService.unlinkUniversityAffiliation(
        id,
        affiliationId,
      ),
    };
  }

  @Delete('institutions/:id')
  @ApiOperation({ summary: 'Delete an educational institution' })
  async deleteInstitution(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution deleted successfully',
      data: await this.adminInstitutionsService.deleteInstitution(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('institutions/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete educational institutions' })
  async bulkDeleteInstitutions(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institutions deleted successfully',
      data: await this.adminInstitutionsService.bulkDeleteInstitutions(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('universities/:id')
  @ApiOperation({ summary: 'Delete a university' })
  async deleteUniversity(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'University deleted successfully',
      data: await this.adminInstitutionsService.deleteUniversity(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('universities/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete universities' })
  async bulkDeleteUniversities(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Universities deleted successfully',
      data: await this.adminInstitutionsService.bulkDeleteUniversities(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('boards/:id')
  @ApiOperation({ summary: 'Delete an education board' })
  async deleteBoard(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education board deleted successfully',
      data: await this.adminInstitutionsService.deleteBoard(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('boards/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete education boards' })
  async bulkDeleteBoards(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education boards deleted successfully',
      data: await this.adminInstitutionsService.bulkDeleteBoards(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }
}
