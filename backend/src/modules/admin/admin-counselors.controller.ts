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
  RequirePermissions,
  RequireRoles,
} from '../../common';
import { AdminCounselorsService } from './admin-counselors.service';
import {
  AdminListCounselorsQueryDto,
  CounselorActionReasonDto,
  CreateCounselorDto,
  ReassignCounselorStudentsDto,
  ResetCounselorPasswordDto,
  SuspendCounselorDto,
  UpdateCounselorDto,
} from './dto/admin-counselors.dto';

@ApiTags('Administrator - Counselors')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/counselors', version: '1' })
export class AdminCounselorsController {
  constructor(
    private readonly adminCounselorsService: AdminCounselorsService,
  ) {}

  @Get()
  @RequirePermissions('users.read')
  @ApiOperation({
    summary: 'List counselors with server-side filtering and pagination',
  })
  async listCounselors(@Query() query: AdminListCounselorsQueryDto) {
    return this.adminCounselorsService.listCounselors(query);
  }

  @Post()
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create a new counselor account' })
  async createCounselor(
    @Body() dto: CreateCounselorDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor created successfully',
      data: await this.adminCounselorsService.createCounselor(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch(':id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update counselor profile and contact details' })
  async updateCounselor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCounselorDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor updated successfully',
      data: await this.adminCounselorsService.updateCounselor(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Reset counselor password by administrator' })
  async resetCounselorPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResetCounselorPasswordDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor password reset successfully',
      data: await this.adminCounselorsService.resetCounselorPassword(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.suspend')
  @ApiOperation({ summary: 'Suspend counselor account and revoke sessions' })
  async suspendCounselor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuspendCounselorDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor suspended successfully',
      data: await this.adminCounselorsService.suspendCounselor(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post(':id/reactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.reactivate')
  @ApiOperation({ summary: 'Reactivate a suspended counselor account' })
  async reactivateCounselor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CounselorActionReasonDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor reactivated successfully',
      data: await this.adminCounselorsService.reactivateCounselor(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post(':id/revoke-sessions')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.revoke_sessions')
  @ApiOperation({ summary: 'Revoke all active sessions for a counselor' })
  async revokeCounselorSessions(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CounselorActionReasonDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor sessions revoked successfully',
      data: await this.adminCounselorsService.revokeCounselorSessions(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post(':id/deactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.suspend')
  @ApiOperation({
    summary:
      'Safely deactivate a counselor account while preserving student entitlements and history',
  })
  async deactivateCounselor(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CounselorActionReasonDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor deactivated successfully',
      data: await this.adminCounselorsService.deactivateCounselor(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post(':id/reassign-students')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.update')
  @ApiOperation({
    summary:
      'Reassign all students from this counselor to another active counselor while preserving quota and history',
  })
  async reassignStudents(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReassignCounselorStudentsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Assigned students reassigned successfully',
      data: await this.adminCounselorsService.reassignStudents(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete(':id')
  @RequirePermissions('users.update')
  @ApiOperation({
    summary:
      'Delete a counselor account (blocked if dependent student assignments, messages, or calls exist)',
  })
  async deleteCounselor(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Counselor deleted successfully',
      data: await this.adminCounselorsService.deleteCounselor(
        id,
        user.userId,
        correlationId,
      ),
    };
  }
}
