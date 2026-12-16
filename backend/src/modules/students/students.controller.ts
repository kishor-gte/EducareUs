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
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { createReadStream } from 'node:fs';
import type { Request, Response } from 'express';
import { createMessageAttachmentMulterOptions } from '../../infrastructure/realtime/counselor-messaging.service';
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
  RequestEmailChangeDto,
  RequestMobileChangeDto,
  SaveProfileDraftDto,
  UpdateStudentEducationDto,
  UpdateStudentExaminationDto,
  UpdateStudentProfileDto,
  UpdateStudentSettingsDto,
  UpsertStudentPreferencesDto,
  VerifyEmailChangeDto,
  VerifyMobileChangeDto,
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

  @Get('counselor')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary:
      'Get permanently assigned counselor for the authenticated student (assigns one randomly if not yet assigned)',
  })
  @ApiOkResponse({ description: 'Assigned counselor retrieved' })
  async getMyCounselor(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getOrAssignCounselor(user.userId);
  }

  @Get('messages')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Get messages with permanently assigned counselor',
  })
  async getMyMessages(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getMyMessages(user.userId);
  }

  @Get('messages/unread-count')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Get unread messages count from assigned counselor',
  })
  async getMyUnreadMessagesCount(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getMyUnreadMessagesCount(user.userId);
  }

  @Post('messages/read')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Mark counselor messages as read',
  })
  async markMyMessagesRead(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.markMyMessagesRead(user.userId);
  }

  @Post('messages')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Send a message to permanently assigned counselor',
  })
  async sendMyMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Body() payload: { body?: string; replyToMessageId?: string },
  ) {
    return this.studentsService.sendMyMessage(
      user.userId,
      payload?.body ?? '',
      { replyToMessageId: payload?.replyToMessageId },
    );
  }

  @Post('messages/upload')
  @RequirePermissions('students.read_own')
  @UseInterceptors(
    FileInterceptor('file', createMessageAttachmentMulterOptions()),
  )
  @ApiOperation({
    summary: 'Upload any file attachment in student-counselor chat',
  })
  async uploadMyMessageAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
    @Body() payload: { body?: string; replyToMessageId?: string },
  ) {
    return this.studentsService.sendMyMessage(
      user.userId,
      payload?.body ?? '',
      {
        replyToMessageId: payload?.replyToMessageId,
        file,
      },
    );
  }

  @Delete('messages/:messageId')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Delete a chat message for me or for everyone',
  })
  async deleteMyMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('scope') scope?: string,
  ) {
    return this.studentsService.deleteMyMessage(
      user.userId,
      messageId,
      scope === 'everyone' ? 'everyone' : 'me',
    );
  }

  @Get('messages/attachments/:messageId')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Download or preview a chat attachment',
  })
  async getMyMessageAttachment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('messageId', ParseUUIDPipe) messageId: string,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    const info = await this.studentsService.getMyMessageAttachment(
      user.userId,
      messageId,
    );
    const disposition = download === '1' ? 'attachment' : 'inline';
    const safeFileName = encodeURIComponent(info.fileName);
    res.setHeader('Content-Type', info.mimeType);
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename*=UTF-8''${safeFileName}`,
    );
    createReadStream(info.filePath).pipe(res);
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

  @Get('profile-draft')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Get saved student profile wizard draft' })
  async getProfileDraft(@CurrentUser() user: AuthenticatedUser) {
    return this.studentsService.getProfileDraft(user.userId);
  }

  @Put('profile-draft')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Save student profile wizard draft' })
  async saveProfileDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveProfileDraftDto,
  ) {
    return this.studentsService.saveProfileDraft(user.userId, dto);
  }

  @Post('complete-profile')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Validate and mark student profile as completed' })
  async completeProfile(
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.completeProfile(user.userId, correlationId);
  }

  @Get('master-data/countries')
  @RequirePermissions('students.read_own')
  async listCountries() {
    return this.studentsService.listCountries();
  }

  @Get('master-data/states')
  @RequirePermissions('students.read_own')
  async listStates(@Query('countryId') countryId?: string) {
    return this.studentsService.listStates(countryId);
  }

  @Get('master-data/districts')
  @RequirePermissions('students.read_own')
  async listDistricts(@Query('stateId') stateId?: string) {
    return this.studentsService.listDistricts(stateId);
  }

  @Get('master-data/sub-districts')
  @RequirePermissions('students.read_own')
  async listSubDistricts(@Query('districtId') districtId?: string) {
    return this.studentsService.listSubDistricts(districtId);
  }

  @Get('master-data/cities')
  @RequirePermissions('students.read_own')
  async listCities(@Query('districtId') districtId?: string) {
    return this.studentsService.listCities(districtId);
  }

  @Get('master-data/education-levels')
  @RequirePermissions('students.read_own')
  async listEducationLevels() {
    return this.studentsService.listEducationLevels();
  }

  @Get('master-data/qualifications')
  @RequirePermissions('students.read_own')
  async listQualifications(
    @Query('educationLevelId') educationLevelId?: string,
  ) {
    return this.studentsService.listQualifications(educationLevelId);
  }

  @Get('master-data/streams')
  @RequirePermissions('students.read_own')
  async listStreams() {
    return this.studentsService.listStreams();
  }

  @Get('master-data/examinations')
  @RequirePermissions('students.read_own')
  async listExaminationsMaster(@Query('categoryId') categoryId?: string) {
    return this.studentsService.listExaminationsMaster(categoryId);
  }

  @Get('master-data/examination-categories')
  @RequirePermissions('students.read_own')
  async listExaminationCategories() {
    return this.studentsService.listExaminationCategories();
  }

  @Post('profile-photo')
  @RequirePermissions('students.update_own')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Upload authenticated student profile photograph' })
  async uploadProfilePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile()
    file: {
      mimetype: string;
      size: number;
      buffer: Buffer;
      originalname: string;
    },
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.uploadProfilePhoto(
      user.userId,
      file,
      correlationId,
    );
  }

  @Delete('profile-photo')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Remove authenticated student profile photograph' })
  async removeProfilePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.removeProfilePhoto(user.userId, correlationId);
  }

  @Get('profile-photo')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Serve authenticated student profile photograph' })
  async getProfilePhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ) {
    return this.studentsService.serveProfilePhoto(user.userId, res);
  }

  @Post('contact/mobile/request-otp')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Request OTP to change registered mobile number' })
  async requestMobileChangeOtp(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestMobileChangeDto,
  ) {
    return this.studentsService.requestMobileChangeOtp(user.userId, dto);
  }

  @Post('contact/mobile/verify')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Verify OTP and update registered mobile number' })
  async verifyMobileChangeOtp(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: VerifyMobileChangeDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.verifyMobileChangeOtp(
      user.userId,
      dto,
      correlationId,
    );
  }

  @Post('contact/email/request-otp')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Request OTP to change registered email address' })
  async requestEmailChangeOtp(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestEmailChangeDto,
  ) {
    return this.studentsService.requestEmailChangeOtp(user.userId, dto);
  }

  @Post('contact/email/verify')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Verify OTP and update registered email address' })
  async verifyEmailChangeOtp(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: VerifyEmailChangeDto,
    @CorrelationId() correlationId: string,
  ) {
    return this.studentsService.verifyEmailChangeOtp(
      user.userId,
      dto,
      correlationId,
    );
  }
}
