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
  Put,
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
import { BulkDeleteDto } from './dto/bulk-delete.dto';
import {
  AdminAuditLogQueryDto,
  AdminDeletionRequestsQueryDto,
  AdminListStudentsQueryDto,
  AdminSecurityEventQueryDto,
  AdminStudentLocationLookupsQueryDto,
  AdminUpdateStudentDto,
  AdminUpdateStudentExaminationDto,
  ReactivateStudentDto,
  ReviewDeletionRequestDto,
  RevokeStudentSessionsDto,
  SuspendStudentDto,
  UpdateAdminProfileDto,
} from './dto/admin.dto';
import {
  CreateStudentEducationDto,
  CreateStudentExaminationDto,
  UpdateStudentEducationDto,
  UpsertStudentPreferencesDto,
} from '../students/dto/students.dto';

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

  @Get('students/lookups')
  @RequirePermissions('users.read')
  @ApiOperation({
    summary: 'Get master data lookups for admin student management',
  })
  async getStudentLookups() {
    return {
      success: true,
      message: 'Student lookups retrieved successfully',
      data: await this.adminService.getStudentLookups(),
    };
  }

  @Get('students/lookups/locations')
  @RequirePermissions('users.read')
  @ApiOperation({
    summary: 'Get district and city lookups filtered by state/district',
  })
  async getStudentLocationLookups(
    @Query() query: AdminStudentLocationLookupsQueryDto,
  ) {
    return {
      success: true,
      message: 'Location lookups retrieved successfully',
      data: await this.adminService.getStudentLocationLookups(query),
    };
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

  @Patch('students/:id')
  @RequirePermissions('users.update')
  @ApiOperation({
    summary: 'Update student account, user profile, and student profile',
  })
  async updateStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AdminUpdateStudentDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student account and profile updated successfully',
      data: await this.adminService.updateStudent(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('students/:id')
  @RequirePermissions('users.update')
  @ApiOperation({
    summary: 'Permanently delete a student account and all associated records',
  })
  async deleteStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student account deleted successfully',
      data: await this.adminService.deleteStudent(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('students/:id/education')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Add an academic history record for a student' })
  async addStudentEducation(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateStudentEducationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student academic record created successfully',
      data: await this.adminService.addStudentEducation(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('students/:id/education/:recordId')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update a student academic history record' })
  async updateStudentEducation(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: UpdateStudentEducationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student academic record updated successfully',
      data: await this.adminService.updateStudentEducation(
        id,
        recordId,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('students/:id/education/:recordId')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Delete a student academic history record' })
  async deleteStudentEducation(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student academic record deleted successfully',
      data: await this.adminService.deleteStudentEducation(
        id,
        recordId,
        user.userId,
        correlationId,
      ),
    };
  }

  @Put('students/:id/preferences')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create or update student educational preferences' })
  async upsertStudentPreferences(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpsertStudentPreferencesDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student preferences updated successfully',
      data: await this.adminService.upsertStudentPreferences(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('students/:id/preferences')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Reset/delete student educational preferences' })
  async deleteStudentPreferences(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student preferences cleared successfully',
      data: await this.adminService.deleteStudentPreferences(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('students/:id/examinations')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Add an examination record for a student' })
  async addStudentExamination(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateStudentExaminationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student examination record created successfully',
      data: await this.adminService.addStudentExamination(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('students/:id/examinations/:recordId')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update a student examination record' })
  async updateStudentExamination(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @Body() dto: AdminUpdateStudentExaminationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student examination record updated successfully',
      data: await this.adminService.updateStudentExamination(
        id,
        recordId,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('students/:id/examinations/:recordId')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Delete a student examination record' })
  async deleteStudentExamination(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recordId', ParseUUIDPipe) recordId: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student examination record deleted successfully',
      data: await this.adminService.deleteStudentExamination(
        id,
        recordId,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('students/:id/sessions/:sessionId')
  @RequirePermissions('users.revoke_sessions')
  @ApiOperation({ summary: 'Revoke a single active session for a student' })
  async revokeStudentSession(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Student session revoked successfully',
      data: await this.adminService.revokeStudentSession(
        id,
        sessionId,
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

  @Delete('audit-logs/:id')
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'Delete an audit log entry' })
  async deleteAuditLog(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Audit log deleted successfully',
      data: await this.adminService.deleteAuditLog(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('audit-logs/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'Bulk delete audit log entries' })
  async bulkDeleteAuditLogs(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Audit logs deleted successfully',
      data: await this.adminService.bulkDeleteAuditLogs(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('security-events/:id')
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'Delete a security event entry' })
  async deleteSecurityEvent(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Security event deleted successfully',
      data: await this.adminService.deleteSecurityEvent(
        id,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('security-events/bulk-delete')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions('audit_logs.read')
  @ApiOperation({ summary: 'Bulk delete security event entries' })
  async bulkDeleteSecurityEvents(
    @Body() dto: BulkDeleteDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Security events deleted successfully',
      data: await this.adminService.bulkDeleteSecurityEvents(
        dto.ids,
        user.userId,
        correlationId,
      ),
    };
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
