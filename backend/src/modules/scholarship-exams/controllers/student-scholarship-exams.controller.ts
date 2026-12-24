import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  AppException,
  type AuthenticatedUser,
  CurrentUser,
  ErrorCode,
  RequireRoles,
} from '../../../common';
import {
  AttemptHeartbeatDto,
  LogViolationDto,
  SaveAnswerDto,
  StartAttemptDto,
  SubmitAttemptDto,
  SubmitExamConsentDto,
  SubmitScholarshipClaimDto,
} from '../dto/scholarship-exams.dto';
import { ScholarshipExamService } from '../services/scholarship-exam.service';
import { ScholarshipPayoutService } from '../services/scholarship-payout.service';
import { ScholarshipRecordingService } from '../services/scholarship-recording.service';

@ApiTags('Student — Scholarship Examinations')
@ApiBearerAuth('JWT-auth')
@RequireRoles('STUDENT')
@Controller({ path: 'student/scholarship-exams', version: '1' })
export class StudentScholarshipExamsController {
  constructor(
    private readonly examService: ScholarshipExamService,
    private readonly payoutService: ScholarshipPayoutService,
    private readonly recordingService: ScholarshipRecordingService,
  ) {}

  @Get('discover')
  @ApiOperation({
    summary: 'List all published exams enriched with student status',
  })
  discover(@CurrentUser() user: AuthenticatedUser) {
    return this.examService.discoverExamsForStudent(user.userId);
  }

  @Get(':examId/storage-health')
  @ApiOperation({ summary: 'Verify private recording storage availability' })
  checkStorageHealth() {
    return this.recordingService.checkStorageHealth();
  }

  @Post(':examId/consent')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Save informed consent for recording and proctoring',
  })
  saveConsent(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: SubmitExamConsentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.saveExamConsent(examId, user.userId, dto);
  }

  @Post(':examId/attempt/heartbeat')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Report camera/mic/recording status and sync server timer',
  })
  heartbeat(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: AttemptHeartbeatDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.recordHeartbeat(examId, user.userId, dto);
  }

  @Post(':examId/attempt/:attemptId/recording/chunk')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Upload encrypted-at-rest video/audio recording chunk',
  })
  uploadChunk(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body('sequenceNumber') seqRaw: string,
    @Body('mimeType') mimeType: string,
    @Body('durationMs') durRaw: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (!file || !file.buffer) {
      throw new AppException('Recording chunk file is missing.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.VALIDATION_ERROR,
      });
    }
    return this.recordingService.uploadChunk({
      attemptId,
      studentUserId: user.userId,
      sequenceNumber: Number(seqRaw) || 0,
      mimeType: mimeType || file?.mimetype || 'video/webm',
      durationMs: durRaw ? Number(durRaw) : undefined,
      buffer: file.buffer,
    });
  }

  @Post(':examId/attempt/:attemptId/recording/finalize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stop and finalize recording session' })
  finalizeRecording(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.recordingService.finalizeRecording(attemptId, user.userId);
  }

  @Get('my-exams')
  @ApiOperation({
    summary: 'List registered exams, attempts, results, and wins',
  })
  getMyExams(@CurrentUser() user: AuthenticatedUser) {
    return this.examService.getStudentMyExams(user.userId);
  }

  @Get(':examId/eligibility')
  @ApiOperation({ summary: 'Check student eligibility for an examination' })
  checkEligibility(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.checkEligibility(examId, user.userId);
  }

  @Post(':examId/register')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Register for a scholarship examination (free)' })
  register(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.registerStudent(examId, user.userId);
  }

  @Post(':examId/attempt/start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Start or resume a live scholarship examination attempt',
  })
  startOrResume(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: StartAttemptDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.startOrResumeAttempt(examId, user.userId, dto);
  }

  @Post(':examId/attempt/answer')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Autosave a candidate answer' })
  saveAnswer(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: SaveAnswerDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.saveAnswer(examId, user.userId, dto);
  }

  @Post(':examId/attempt/violation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Log a browser integrity signal during an attempt' })
  logViolation(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: LogViolationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.logViolation(examId, user.userId, dto);
  }

  @Post(':examId/attempt/submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit examination attempt (idempotent)' })
  submitAttempt(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: SubmitAttemptDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.submitAttempt(examId, user.userId, dto);
  }

  @Get(':examId/result')
  @ApiOperation({
    summary: 'View published result and scholarship eligibility',
  })
  getResult(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.getStudentResult(examId, user.userId);
  }

  @Post(':examId/claim')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit encrypted scholarship payout claim details',
  })
  submitClaim(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: SubmitScholarshipClaimDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.payoutService.submitStudentClaim(user.userId, examId, dto);
  }
}
