import {
  Body,
  Controller,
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
  RequirePermissions,
  RequireRoles,
} from '../../common';
import { AdminService } from './admin.service';
import {
  AdminAuditLogQueryDto,
  AdminDeletionRequestsQueryDto,
  AdminListStudentsQueryDto,
  AdminSecurityEventQueryDto,
  ReactivateStudentDto,
  ReviewDeletionRequestDto,
  RevokeStudentSessionsDto,
  SuspendStudentDto,
  UpdateAdminProfileDto,
} from './dto/admin.dto';

@ApiTags('Administrator')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('me')
  @RequirePermissions('profile.read_own')
  @ApiOperation({ summary: 'Get authenticated administrator profile' })
  @ApiOkResponse({ description: 'Administrator profile retrieved' })
  async getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return {
      success: true,
      message: 'Administrator profile retrieved successfully',
      data: await this.adminService.getMyProfile(user.userId),
    };
  }

  @Patch('me')
  @RequirePermissions('profile.update_own')
  @ApiOperation({ summary: 'Update permitted administrator profile fields' })
  @ApiOkResponse({ description: 'Administrator profile updated' })
  async updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateAdminProfileDto,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Administrator profile updated successfully',
      data: await this.adminService.updateMyProfile(
        user.userId,
        dto,
        correlationId,
      ),
    };
  }

  @Get('students')
  @RequirePermissions('users.read')
  @ApiOperation({
    summary:
      'List registered students with server-side filtering and pagination',
  })
  async listStudents(@Query() query: AdminListStudentsQueryDto) {
    return this.adminService.listStudents(query);
  }

  @Get('students/:id')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'View full non-sensitive student account details' })
  async getStudentDetail(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student account retrieved successfully',
      data: await this.adminService.getStudentDetail(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('students/:id/education')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'View student academic history records' })
  async getStudentEducation(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student education history retrieved successfully',
      data: await this.adminService.getStudentEducation(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('students/:id/preferences')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'View student educational preferences' })
  async getStudentPreferences(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student educational preferences retrieved successfully',
      data: await this.adminService.getStudentPreferences(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('students/:id/examinations')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'View student examination records' })
  async getStudentExaminations(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student examination records retrieved successfully',
      data: await this.adminService.getStudentExaminations(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('students/:id/suspend')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.suspend')
  @ApiOperation({
    summary: 'Suspend a student account and revoke all active sessions',
  })
  async suspendStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SuspendStudentDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student account suspended successfully',
      data: await this.adminService.suspendStudent(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('students/:id/reactivate')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.reactivate')
  @ApiOperation({ summary: 'Reactivate a suspended or deactivated student' })
  async reactivateStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReactivateStudentDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student account reactivated successfully',
      data: await this.adminService.reactivateStudent(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('students/:id/revoke-sessions')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.revoke_sessions')
  @ApiOperation({ summary: 'Revoke all active sessions for a student' })
  async revokeStudentSessions(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RevokeStudentSessionsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student sessions revoked successfully',
      data: await this.adminService.revokeStudentSessions(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('roles')
  @RequirePermissions('roles.read')
  @ApiOperation({ summary: 'List system roles and assigned permissions' })
  async listRoles() {
    return {
      success: true,
      message: 'Roles retrieved successfully',
      data: await this.adminService.listRoles(),
    };
  }

  @Get('permissions')
  @RequirePermissions('permissions.read')
  @ApiOperation({ summary: 'List all platform permissions' })
  async listPermissions() {
    return {
      success: true,
      message: 'Permissions retrieved successfully',
      data: await this.adminService.listPermissions(),
    };
  }

  @Get('audit-logs')
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'Query administrative and security audit logs' })
  async listAuditLogs(@Query() query: AdminAuditLogQueryDto) {
    return this.adminService.listAuditLogs(query);
  }

  @Get('security-events')
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'Query user account security events' })
  async listSecurityEvents(@Query() query: AdminSecurityEventQueryDto) {
    return this.adminService.listSecurityEvents(query);
  }

  @Get('deletion-requests')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List account deletion requests' })
  async listDeletionRequests(@Query() query: AdminDeletionRequestsQueryDto) {
    return this.adminService.listDeletionRequests(query);
  }

  @Post('deletion-requests/:id/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('users.update')
  @ApiOperation({
    summary:
      'Approve, reject, or complete/anonymise an account deletion request',
  })
  async reviewDeletionRequest(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewDeletionRequestDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Account deletion request reviewed successfully',
      data: await this.adminService.reviewDeletionRequest(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('dashboard/statistics')
  @RequirePermissions('reports.read')
  @ApiOperation({
    summary:
      'Retrieve dynamic Phase 3 student & account statistics computed from PostgreSQL',
  })
  async getDashboardStatistics() {
    return {
      success: true,
      message: 'Dashboard statistics retrieved successfully',
      data: await this.adminService.getDashboardStatistics(),
    };
  }
}
