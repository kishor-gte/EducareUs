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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireAdminMfa,
  RequireRoles,
} from '../../common';
import { AdminAdmissionsService } from './admin-admissions.service';
import { BulkDeleteDto } from './dto/bulk-delete.dto';
import {
  CreatePredictorFieldDto,
  UpdatePredictorFieldDto,
} from '../predictors/dto/predictors.dto';
import {
  AdminListAdmissionsQueryDto,
  CreateAdmissionAuthorityDto,
  CreateAdmissionCycleDto,
  CreateCutoffDto,
  CreateFeeStructureDto,
  CreateSeatMatrixDto,
  UpdateAdmissionAuthorityDto,
  UpdateAdmissionCycleDto,
  UpdateCutoffDto,
  UpdateFeeStructureDto,
  UpdateSeatMatrixDto,
} from './dto/admin-admissions.dto';

@ApiTags('Administrator — Admissions & Cutoffs')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/admissions', version: '1' })
export class AdminAdmissionsController {
  constructor(
    private readonly adminAdmissionsService: AdminAdmissionsService,
  ) {}

  @Get('lookups')
  @ApiOperation({
    summary:
      'Get admission authorities, sessions, quotas, categories, offerings, rounds',
  })
  async getLookups() {
    return {
      success: true,
      message: 'Admission lookups retrieved successfully',
      data: await this.adminAdmissionsService.getLookups(),
    };
  }

  @Get('authorities')
  @ApiOperation({ summary: 'List admission authorities' })
  async listAuthorities(@Query() query: AdminListAdmissionsQueryDto) {
    return this.adminAdmissionsService.listAuthorities(query);
  }

  @Post('authorities')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create admission authority' })
  async createAuthority(
    @Body() dto: CreateAdmissionAuthorityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission authority created successfully',
      data: await this.adminAdmissionsService.createAuthority(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('authorities/:id')
  @ApiOperation({ summary: 'Update admission authority' })
  async updateAuthority(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAdmissionAuthorityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission authority updated successfully',
      data: await this.adminAdmissionsService.updateAuthority(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('cycles')
  @ApiOperation({ summary: 'List admission cycles' })
  async listCycles(@Query() query: AdminListAdmissionsQueryDto) {
    return this.adminAdmissionsService.listCycles(query);
  }

  @Post('cycles')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create admission cycle' })
  async createCycle(
    @Body() dto: CreateAdmissionCycleDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission cycle created successfully',
      data: await this.adminAdmissionsService.createCycle(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('cycles/:id')
  @ApiOperation({ summary: 'Update admission cycle' })
  async updateCycle(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateAdmissionCycleDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission cycle updated successfully',
      data: await this.adminAdmissionsService.updateCycle(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('cutoffs')
  @ApiOperation({ summary: 'List historical cutoffs' })
  async listCutoffs(@Query() query: AdminListAdmissionsQueryDto) {
    return this.adminAdmissionsService.listCutoffs(query);
  }

  @Post('cutoffs')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create historical cutoff record' })
  async createCutoff(
    @Body() dto: CreateCutoffDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Historical cutoff recorded successfully',
      data: await this.adminAdmissionsService.createCutoff(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('seat-matrices')
  @ApiOperation({ summary: 'List seat matrices' })
  async listSeatMatrices(@Query() query: AdminListAdmissionsQueryDto) {
    return this.adminAdmissionsService.listSeatMatrices(query);
  }

  @Post('seat-matrices')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create seat matrix record' })
  async createSeatMatrix(
    @Body() dto: CreateSeatMatrixDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Seat matrix recorded successfully',
      data: await this.adminAdmissionsService.createSeatMatrix(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('cutoffs/:id')
  @ApiOperation({ summary: 'Update historical cutoff record' })
  async updateCutoff(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCutoffDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Historical cutoff updated successfully',
      data: await this.adminAdmissionsService.updateCutoff(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('seat-matrices/:id')
  @ApiOperation({ summary: 'Update seat matrix record' })
  async updateSeatMatrix(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateSeatMatrixDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Seat matrix updated successfully',
      data: await this.adminAdmissionsService.updateSeatMatrix(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('fee-structures')
  @ApiOperation({ summary: 'List fee structures' })
  async listFeeStructures(@Query() query: AdminListAdmissionsQueryDto) {
    return this.adminAdmissionsService.listFeeStructures(query);
  }

  @Post('fee-structures')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create fee structure' })
  async createFeeStructure(
    @Body() dto: CreateFeeStructureDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Fee structure recorded successfully',
      data: await this.adminAdmissionsService.createFeeStructure(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('fee-structures/:id')
  @ApiOperation({ summary: 'Update fee structure' })
  async updateFeeStructure(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateFeeStructureDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Fee structure updated successfully',
      data: await this.adminAdmissionsService.updateFeeStructure(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('predictor-reviews')
  @ApiOperation({
    summary:
      'List AI-discovered predictor sources and unverified institutions for admin review',
  })
  async getPredictorReviews() {
    return this.adminAdmissionsService.getPredictorReviews();
  }

  @Patch('predictor-sources/:id/review')
  @ApiOperation({
    summary: 'Approve or reject an AI-discovered predictor source',
  })
  async reviewPredictorSource(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() body: { status: 'VERIFIED_BY_ADMIN' | 'REJECTED'; notes?: string },
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      data: await this.adminAdmissionsService.reviewPredictorSource(
        id,
        body.status,
        user.userId,
        body.notes,
        correlationId,
      ),
    };
  }

  @Get('predictor-monitoring')
  @ApiOperation({
    summary: 'Monitor predictor coverage and Gemini research failures',
  })
  async getPredictorMonitoring() {
    return this.adminAdmissionsService.getPredictorMonitoring();
  }

  @Get('predictor-fields')
  @ApiOperation({ summary: 'List dynamic predictor form fields' })
  async listPredictorFields() {
    return this.adminAdmissionsService.listPredictorFields();
  }

  @Post('predictor-fields')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a dynamic predictor form field' })
  async createPredictorField(
    @Body() dto: CreatePredictorFieldDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Predictor field created successfully',
      data: await this.adminAdmissionsService.createPredictorField(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('predictor-fields/:id')
  @ApiOperation({ summary: 'Update a dynamic predictor form field' })
  async updatePredictorField(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdatePredictorFieldDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Predictor field updated successfully',
      data: await this.adminAdmissionsService.updatePredictorField(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('predictor-fields/:id')
  @ApiOperation({ summary: 'Delete a dynamic predictor form field' })
  async deletePredictorField(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Predictor field deleted successfully',
      data: await this.adminAdmissionsService.deletePredictorField(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('predictor-fields/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete predictor fields' })
  async bulkDeletePredictorFields(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Predictor fields deleted successfully',
      data: await this.adminAdmissionsService.bulkDeletePredictorFields(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('cutoffs/:id')
  @ApiOperation({ summary: 'Delete a historical cutoff' })
  async deleteCutoff(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Historical cutoff deleted successfully',
      data: await this.adminAdmissionsService.deleteCutoff(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('cutoffs/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete historical cutoffs' })
  async bulkDeleteCutoffs(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Historical cutoffs deleted successfully',
      data: await this.adminAdmissionsService.bulkDeleteCutoffs(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('seat-matrices/:id')
  @ApiOperation({ summary: 'Delete a seat matrix' })
  async deleteSeatMatrix(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Seat matrix deleted successfully',
      data: await this.adminAdmissionsService.deleteSeatMatrix(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('seat-matrices/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete seat matrices' })
  async bulkDeleteSeatMatrices(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Seat matrices deleted successfully',
      data: await this.adminAdmissionsService.bulkDeleteSeatMatrices(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('fee-structures/:id')
  @ApiOperation({ summary: 'Delete a fee structure' })
  async deleteFeeStructure(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Fee structure deleted successfully',
      data: await this.adminAdmissionsService.deleteFeeStructure(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('fee-structures/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete fee structures' })
  async bulkDeleteFeeStructures(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Fee structures deleted successfully',
      data: await this.adminAdmissionsService.bulkDeleteFeeStructures(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('cycles/:id')
  @ApiOperation({ summary: 'Delete an admission cycle' })
  async deleteCycle(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission cycle deleted successfully',
      data: await this.adminAdmissionsService.deleteCycle(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('cycles/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete admission cycles' })
  async bulkDeleteCycles(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission cycles deleted successfully',
      data: await this.adminAdmissionsService.bulkDeleteCycles(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('authorities/:id')
  @ApiOperation({ summary: 'Delete an admission authority' })
  async deleteAuthority(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission authority deleted successfully',
      data: await this.adminAdmissionsService.deleteAuthority(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('authorities/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete admission authorities' })
  async bulkDeleteAuthorities(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Admission authorities deleted successfully',
      data: await this.adminAdmissionsService.bulkDeleteAuthorities(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }
}
