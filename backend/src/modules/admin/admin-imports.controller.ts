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
import { AdminImportsService } from './admin-imports.service';
import { BulkDeleteDto } from './dto/bulk-delete.dto';
import {
  AdminListImportsQueryDto,
  CreateDataSourceDto,
  CreateImportBatchDto,
  UpdateDataSourceDto,
  UpdateImportBatchDto,
} from './dto/admin-imports.dto';

@ApiTags('Administrator — Official Data Imports')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/imports', version: '1' })
export class AdminImportsController {
  constructor(private readonly adminImportsService: AdminImportsService) {}

  @Get('lookups')
  @ApiOperation({ summary: 'Get data sources, academic sessions, and states' })
  async getLookups() {
    return {
      success: true,
      message: 'Import lookups retrieved successfully',
      data: await this.adminImportsService.getLookups(),
    };
  }

  @Get('sources')
  @ApiOperation({ summary: 'List official data sources' })
  async listSources(@Query() query: AdminListImportsQueryDto) {
    return this.adminImportsService.listSources(query);
  }

  @Post('sources')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register official data source' })
  async createSource(
    @Body() dto: CreateDataSourceDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Data source registered successfully',
      data: await this.adminImportsService.createSource(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('sources/:id')
  @ApiOperation({ summary: 'Update official data source' })
  async updateSource(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDataSourceDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Data source updated successfully',
      data: await this.adminImportsService.updateSource(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('batches')
  @ApiOperation({ summary: 'List import batches' })
  async listBatches(@Query() query: AdminListImportsQueryDto) {
    return this.adminImportsService.listBatches(query);
  }

  @Post('batches')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create import batch' })
  async createBatch(
    @Body() dto: CreateImportBatchDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Import batch created successfully',
      data: await this.adminImportsService.createBatch(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('batches/:id')
  @ApiOperation({ summary: 'Update import batch status and row counts' })
  async updateBatch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateImportBatchDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Import batch updated successfully',
      data: await this.adminImportsService.updateBatch(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('sources/:id')
  @ApiOperation({ summary: 'Delete an official data source' })
  async deleteSource(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Data source deleted successfully',
      data: await this.adminImportsService.deleteSource(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('sources/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete official data sources' })
  async bulkDeleteSources(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Data sources deleted successfully',
      data: await this.adminImportsService.bulkDeleteSources(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('batches/:id')
  @ApiOperation({ summary: 'Delete an import batch' })
  async deleteBatch(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Import batch deleted successfully',
      data: await this.adminImportsService.deleteBatch(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('batches/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Bulk delete import batches' })
  async bulkDeleteBatches(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Import batches deleted successfully',
      data: await this.adminImportsService.bulkDeleteBatches(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }
}
