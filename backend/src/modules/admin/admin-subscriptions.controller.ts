import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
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
import { AdminSubscriptionsService } from './admin-subscriptions.service';
import {
  CreateSubscriptionPackageDto,
  UpdateSubscriptionPackageDto,
} from './dto/admin-subscriptions.dto';

@ApiTags('Administrator - Subscriptions')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/subscriptions', version: '1' })
export class AdminSubscriptionsController {
  constructor(
    private readonly adminSubscriptionsService: AdminSubscriptionsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all subscription packages' })
  async listPackages() {
    return {
      success: true,
      message: 'Subscription packages retrieved successfully',
      data: await this.adminSubscriptionsService.listPackages(),
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new subscription package' })
  async createPackage(
    @Body() dto: CreateSubscriptionPackageDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Subscription package created successfully',
      data: await this.adminSubscriptionsService.createPackage(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a subscription package' })
  async updatePackage(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSubscriptionPackageDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Subscription package updated successfully',
      data: await this.adminSubscriptionsService.updatePackage(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a subscription package' })
  async deletePackage(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Subscription package deleted successfully',
      data: await this.adminSubscriptionsService.deletePackage(
        id,
        user.userId,
        correlationId,
      ),
    };
  }
}
