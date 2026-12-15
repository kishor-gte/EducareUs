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
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  Public,
  RequirePermissions,
  RequireRoles,
  RequireVerifiedAccount,
} from '../../common';
import { ComparisonService } from './comparison.service';
import {
  CompareEntitiesDto,
  CreateSavedComparisonDto,
  SearchOfferingsQueryDto,
  UpdateSavedComparisonDto,
} from './dto/comparison.dto';

@ApiTags('Public Comparison')
@Public()
@Controller({ path: 'public/compare', version: '1' })
export class ComparisonPublicController {
  constructor(private readonly comparisonService: ComparisonService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Compare 2 to 4 eligible institutions, universities, programmes, or offerings',
  })
  @ApiOkResponse({ description: 'Structured comparison matrix' })
  async compare(@Body() dto: CompareEntitiesDto) {
    return this.comparisonService.comparePublic(dto);
  }

  @Get('offerings')
  @ApiOperation({
    summary:
      'Search eligible published programme offerings for comparison selector',
  })
  @ApiOkResponse({ description: 'Paginated offering choices' })
  async searchOfferings(@Query() query: SearchOfferingsQueryDto) {
    return this.comparisonService.searchOfferings(query);
  }
}

@ApiTags('Student Comparisons')
@ApiBearerAuth('JWT-auth')
@RequireRoles('STUDENT')
@RequireVerifiedAccount()
@Controller({ path: 'students/me/comparisons', version: '1' })
export class ComparisonStudentController {
  constructor(private readonly comparisonService: ComparisonService) {}

  @Get('count')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Get authenticated student saved comparison count' })
  async getSavedCount(@CurrentUser() user: AuthenticatedUser) {
    return this.comparisonService.getSavedCount(user.userId);
  }

  @Get()
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'List authenticated student saved comparisons' })
  async listSaved(@CurrentUser() user: AuthenticatedUser) {
    return this.comparisonService.listSavedComparisons(user.userId);
  }

  @Get(':id')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Get owned saved comparison with live hydrated data',
  })
  async getOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.comparisonService.getSavedComparison(user.userId, id);
  }

  @Post()
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Save a named comparison set' })
  @ApiCreatedResponse({ description: 'Comparison saved' })
  async createSaved(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateSavedComparisonDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.comparisonService.createSavedComparison(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Patch(':id')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Rename or update an owned saved comparison' })
  async updateSaved(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSavedComparisonDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.comparisonService.updateSavedComparison(
      user.userId,
      id,
      dto,
      correlationId,
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Delete an owned saved comparison' })
  async deleteSaved(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @CorrelationId() correlationId: string,
  ) {
    return this.comparisonService.deleteSavedComparison(
      user.userId,
      id,
      correlationId,
    );
  }
}
