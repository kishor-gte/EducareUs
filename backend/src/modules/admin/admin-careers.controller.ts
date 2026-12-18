import {
  Body,
  Controller,
  Get,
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
  RequirePermissions,
  RequireRoles,
} from '../../common';
import { AdminCareersService } from './admin-careers.service';
import {
  CreateCareerCategoryDto,
  CreateCareerRoleDto,
  UpdateCareerCategoryDto,
  UpdateCareerRoleDto,
} from './dto/admin-careers.dto';

@ApiTags('Administrator - Careers')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/careers', version: '1' })
export class AdminCareersController {
  constructor(private readonly adminCareersService: AdminCareersService) {}

  @Get('categories')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List career categories' })
  async listCategories() {
    return {
      success: true,
      message: 'Career categories retrieved successfully',
      data: await this.adminCareersService.listCategories(),
    };
  }

  @Post('categories')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create a career category' })
  async createCategory(
    @Body() dto: CreateCareerCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Career category created successfully',
      data: await this.adminCareersService.createCategory(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('categories/:id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update a career category' })
  async updateCategory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCareerCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Career category updated successfully',
      data: await this.adminCareersService.updateCategory(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('roles')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List career roles' })
  async listRoles(@Query('categoryId') categoryId?: string) {
    return {
      success: true,
      message: 'Career roles retrieved successfully',
      data: await this.adminCareersService.listRoles(categoryId),
    };
  }

  @Post('roles')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create a career role' })
  async createRole(
    @Body() dto: CreateCareerRoleDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Career role created successfully',
      data: await this.adminCareersService.createRole(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('roles/:id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update a career role' })
  async updateRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCareerRoleDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Career role updated successfully',
      data: await this.adminCareersService.updateRole(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }
}
