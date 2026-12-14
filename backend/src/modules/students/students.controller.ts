import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequirePermissions,
  RequireRoles,
  RequireVerifiedAccount,
} from '../../common';
import {
  CreateStudentEducationDto,
  CreateStudentExaminationDto,
  UpdateStudentEducationDto,
  UpdateStudentExaminationDto,
  UpdateStudentProfileDto,
  UpdateStudentSettingsDto,
  UpsertStudentPreferencesDto,
} from './dto/students.dto';
import { StudentsService } from './students.service';

@ApiTags('Students')
@ApiBearerAuth('JWT-auth')
@RequireRoles('STUDENT')
@RequireVerifiedAccount()
@Controller({ path: 'students/me', version: '1' })
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Get authenticated student full profile' })
  @ApiOkResponse({ description: 'Student profile retrieved' })
  async getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getMyProfile(user.userId);
  }

  @Patch()
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Update authenticated student profile' })
  @ApiOkResponse({ description: 'Student profile updated' })
  async updateMyProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateStudentProfileDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.updateMyProfile(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Get('profile-completion')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Calculate pathway-aware student profile completion status',
  })
  @ApiOkResponse({ description: 'Profile completion evaluated dynamically' })
  async getProfileCompletion(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getMyProfileCompletion(user.userId);
  }

  @Get('education')
  @RequirePermissions('students.education.manage_own')
  @ApiOperation({
    summary: 'List authenticated student academic history records',
  })
  @ApiOkResponse({ description: 'Student academic history retrieved' })
  async listEducation(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.listEducationHistory(user.userId);
  }

  @Post('education')
  @RequirePermissions('students.education.manage_own')
  @ApiOperation({ summary: 'Add a student academic history record' })
  @ApiOkResponse({ description: 'Academic history record created' })
  async addEducation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateStudentEducationDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.addEducationHistory(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Patch('education/:id')
  @RequirePermissions('students.education.manage_own')
  @ApiOperation({ summary: 'Update an owned student academic history record' })
  @ApiOkResponse({ description: 'Academic history record updated' })
  async updateEducation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentEducationDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.updateEducationHistory(
      user.userId,
      id,
      dto,
      correlationId,
    );
  }

  @Delete('education/:id')
  @RequirePermissions('students.education.manage_own')
  @ApiOperation({ summary: 'Delete an owned student academic history record' })
  @ApiOkResponse({ description: 'Academic history record deleted' })
  async deleteEducation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.deleteEducationHistory(
      user.userId,
      id,
      correlationId,
    );
  }

  @Get('preferences')
  @RequirePermissions('students.preferences.manage_own')
  @ApiOperation({
    summary: 'Get authenticated student educational preferences',
  })
  @ApiOkResponse({ description: 'Student educational preferences retrieved' })
  async getPreferences(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getEducationPreferences(user.userId);
  }

  @Put('preferences')
  @RequirePermissions('students.preferences.manage_own')
  @ApiOperation({
    summary: 'Replace authenticated student relational educational preferences',
  })
  @ApiOkResponse({ description: 'Student educational preferences updated' })
  async upsertPreferences(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpsertStudentPreferencesDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.upsertEducationPreferences(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Get('examinations')
  @RequirePermissions('students.examinations.manage_own')
  @ApiOperation({ summary: 'List authenticated student examination records' })
  @ApiOkResponse({ description: 'Student examination records retrieved' })
  async listExaminations(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.listExaminationRecords(user.userId);
  }

  @Post('examinations')
  @RequirePermissions('students.examinations.manage_own')
  @ApiOperation({ summary: 'Add a student examination record' })
  @ApiOkResponse({ description: 'Student examination record created' })
  async addExamination(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateStudentExaminationDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.addExaminationRecord(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Patch('examinations/:id')
  @RequirePermissions('students.examinations.manage_own')
  @ApiOperation({ summary: 'Update an owned student examination record' })
  @ApiOkResponse({ description: 'Student examination record updated' })
  async updateExamination(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStudentExaminationDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.updateExaminationRecord(
      user.userId,
      id,
      dto,
      correlationId,
    );
  }

  @Delete('examinations/:id')
  @RequirePermissions('students.examinations.manage_own')
  @ApiOperation({ summary: 'Delete an owned student examination record' })
  @ApiOkResponse({ description: 'Student examination record deleted' })
  async deleteExamination(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.deleteExaminationRecord(
      user.userId,
      id,
      correlationId,
    );
  }

  @Get('settings')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Get student notification preferences and consent history',
  })
  @ApiOkResponse({ description: 'Student settings retrieved' })
  async getSettings(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getSettings(user.userId);
  }

  @Patch('settings')
  @RequirePermissions('students.update_own')
  @ApiOperation({
    summary: 'Update student notification and optional marketing settings',
  })
  @ApiOkResponse({ description: 'Student settings updated' })
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateStudentSettingsDto,
    @Req() req: Request,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.updateSettings(user.userId, dto, {
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      correlationId,
    });
  }
}
