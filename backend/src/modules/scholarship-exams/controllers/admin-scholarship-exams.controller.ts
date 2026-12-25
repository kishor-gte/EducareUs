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
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import {
  AppException,
  type AuthenticatedUser,
  CurrentUser,
  ErrorCode,
  Public,
  RequireRoles,
} from '../../../common';
import {
  CreateScholarshipCategoryDto,
  CreateScholarshipExamDto,
  CreateScholarshipQuestionDto,
  CreateScholarshipSubjectDto,
  CreateScholarshipTopicDto,
  GenerateAiQuestionsDto,
  ImportQuestionsCommitDto,
  ManualEvaluateAnswerDto,
  RecordScholarshipPayoutDto,
  ReorderQuestionsDto,
  ReviewIntegrityDto,
  ReviewScholarshipClaimDto,
  ReviewViolationDto,
  ScholarshipExamQueryDto,
  UpdateExamStatusDto,
  UpdateScholarshipExamDto,
} from '../dto/scholarship-exams.dto';
import { ScholarshipEvaluationService } from '../services/scholarship-evaluation.service';
import { ScholarshipExamService } from '../services/scholarship-exam.service';
import { ScholarshipPayoutService } from '../services/scholarship-payout.service';
import { ScholarshipQuestionAiService } from '../services/scholarship-question-ai.service';
import { ScholarshipRecordingService } from '../services/scholarship-recording.service';
import { ScholarshipTaxonomyService } from '../services/scholarship-taxonomy.service';

@ApiTags('Admin — Scholarship Examinations')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@Controller({ path: 'admin/scholarship-exams', version: '1' })
export class AdminScholarshipExamsController {
  constructor(
    private readonly taxonomyService: ScholarshipTaxonomyService,
    private readonly examService: ScholarshipExamService,
    private readonly evaluationService: ScholarshipEvaluationService,
    private readonly questionAiService: ScholarshipQuestionAiService,
    private readonly payoutService: ScholarshipPayoutService,
    private readonly recordingService: ScholarshipRecordingService,
  ) {}

  @Get(':examId/examinees')
  @RequireRoles('ADMIN', 'COUNSELOR')
  @ApiOperation({
    summary:
      'List all examinees sorted highest to lowest score with recordings & violations',
  })
  getExaminees(@Param('examId', ParseUUIDPipe) examId: string) {
    return this.examService.getExamExaminees(examId);
  }

  @Patch('attempts/:attemptId/contact-status')
  @RequireRoles('ADMIN', 'COUNSELOR')
  @ApiOperation({
    summary:
      'Update shared student call/contact status and feedback visible to all counselors',
  })
  updateContactStatus(
    @Param('attemptId', ParseUUIDPipe) attemptId: string,
    @Body()
    body: {
      contactStatus: 'CONTACTED' | 'NOT_CONTACTED';
      feedback?: string | null;
    },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const status =
      body?.contactStatus === 'NOT_CONTACTED' ? 'NOT_CONTACTED' : 'CONTACTED';
    return this.examService.updateAttemptContactStatus(
      attemptId,
      status,
      user.userId,
      body?.feedback,
    );
  }

  @Get(':examId/live-monitor')
  @ApiOperation({
    summary:
      'Live monitoring of active, completed, terminated & disconnected students',
  })
  getLiveMonitor(@Param('examId', ParseUUIDPipe) examId: string) {
    return this.examService.getAdminLiveMonitor(examId);
  }

  @Patch('integrity-reviews/:reviewId')
  @ApiOperation({
    summary: 'Adjudicate a flagged/terminated examination integrity review',
  })
  reviewIntegrity(
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: ReviewIntegrityDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.reviewIntegrity(reviewId, dto, user.userId);
  }

  @Get('recordings/:recordingId/stream-url')
  @ApiOperation({
    summary: 'Get short-lived HMAC-signed private playback URL for a recording',
  })
  getRecordingStreamUrl(
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.recordingService.createAuthorizedStreamUrl(
      recordingId,
      user.userId,
    );
  }

  @Public()
  @Get('recordings/:recordingId/play')
  @ApiOperation({
    summary:
      'Stream authorized recording bytes using short-lived HMAC signature',
  })
  async playRecording(
    @Param('recordingId', ParseUUIDPipe) recordingId: string,
    @Query('exp') exp: string,
    @Query('sig') sig: string,
    @Res() res: Response,
  ) {
    const { buffer, mimeType } =
      await this.recordingService.readCombinedRecordingBuffer(
        recordingId,
        exp,
        sig,
      );
    const baseMime = mimeType.split(';')[0] || 'video/webm';
    res.setHeader('Content-Type', baseMime);
    res.setHeader('Content-Length', String(buffer.length));
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'private, no-store');
    res.status(HttpStatus.OK).send(buffer);
  }

  @Get('dashboard-stats')
  @ApiOperation({ summary: 'Get scholarship examination dashboard metrics' })
  getDashboardStats() {
    return this.examService.getAdminDashboardStats();
  }

  @Get('taxonomy')
  @ApiOperation({ summary: 'List dynamic categories, subjects, and topics' })
  listTaxonomy() {
    return this.taxonomyService.listTaxonomy();
  }

  @Post('taxonomy/categories')
  @ApiOperation({ summary: 'Create a new scholarship exam category' })
  createCategory(
    @Body() dto: CreateScholarshipCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.taxonomyService.createCategory(dto, user.userId);
  }

  @Post('taxonomy/subjects')
  @ApiOperation({ summary: 'Create a new subject under a category' })
  createSubject(@Body() dto: CreateScholarshipSubjectDto) {
    return this.taxonomyService.createSubject(dto);
  }

  @Post('taxonomy/topics')
  @ApiOperation({ summary: 'Create a new topic under a subject' })
  createTopic(@Body() dto: CreateScholarshipTopicDto) {
    return this.taxonomyService.createTopic(dto);
  }

  @Get('question-bank')
  @ApiOperation({ summary: 'List reusable question bank items' })
  listQuestionBank(@Query('search') search?: string) {
    return this.examService.listQuestionBank(search);
  }

  @Get('questions/template')
  @ApiOperation({ summary: 'Download Excel question import template' })
  downloadTemplate(@Res() res: Response) {
    const buffer = this.questionAiService.buildExcelTemplateBuffer();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="scholarship-questions-template.xlsx"',
    );
    res.send(buffer);
  }

  @Get()
  @RequireRoles('ADMIN', 'COUNSELOR')
  @ApiOperation({
    summary: 'List all scholarship exams with filters & pagination',
  })
  listExams(@Query() query: ScholarshipExamQueryDto) {
    return this.examService.listAdminExams(query);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new scholarship examination' })
  createExam(
    @Body() dto: CreateScholarshipExamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.createExam(dto, user.userId);
  }

  @Get(':examId')
  @ApiOperation({ summary: 'Get full scholarship exam details for admin' })
  getExam(@Param('examId', ParseUUIDPipe) examId: string) {
    return this.examService.getAdminExamById(examId);
  }

  @Put(':examId')
  @ApiOperation({ summary: 'Update scholarship exam configuration' })
  updateExam(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: UpdateScholarshipExamDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.updateExam(examId, dto, user.userId);
  }

  @Patch(':examId/status')
  @ApiOperation({ summary: 'Update exam lifecycle status with validation' })
  updateStatus(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: UpdateExamStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.updateExamStatus(examId, dto, user.userId);
  }

  @Delete(':examId')
  @ApiOperation({
    summary: 'Delete a scholarship exam (blocked if paid payouts exist)',
  })
  deleteExam(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.deleteExam(examId, user.userId);
  }

  @Post(':examId/duplicate')
  @ApiOperation({ summary: 'Duplicate an existing exam as a draft' })
  duplicateExam(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.duplicateExam(examId, user.userId);
  }

  // Question Builder
  @Post(':examId/questions')
  @ApiOperation({ summary: 'Add a question to the scholarship exam' })
  addQuestion(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: CreateScholarshipQuestionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.addQuestion(examId, dto, user.userId);
  }

  @Delete(':examId/questions/:questionId')
  @ApiOperation({ summary: 'Delete a question before attempts start' })
  deleteQuestion(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
  ) {
    return this.examService.deleteQuestion(examId, questionId);
  }

  @Patch(':examId/questions/:questionId/approve')
  @ApiOperation({ summary: 'Approve an AI-generated question for publishing' })
  approveAiQuestion(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.approveAiQuestion(examId, questionId, user.userId);
  }

  @Patch(':examId/questions/reorder')
  @ApiOperation({ summary: 'Reorder questions in the exam' })
  reorderQuestions(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: ReorderQuestionsDto,
  ) {
    return this.examService.reorderQuestions(examId, dto);
  }

  @Post(':examId/questions/ai-generate')
  @ApiOperation({ summary: 'Generate draft questions using Gemini AI' })
  generateAiQuestions(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: GenerateAiQuestionsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.questionAiService.generateQuestionsForExam(
      examId,
      dto,
      user.userId,
    );
  }

  @Post(':examId/questions/import-preview')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Preview & validate questions from an Excel file' })
  previewImport(@UploadedFile() file: Express.Multer.File) {
    if (!file || !file.buffer) {
      throw new AppException(
        'Please upload a valid Excel (.xlsx, .xls, or .csv) file.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
        },
      );
    }
    return this.questionAiService.parseExcelQuestionsBuffer(file.buffer);
  }

  @Post(':examId/questions/import-commit')
  @ApiOperation({ summary: 'Commit validated imported questions into exam' })
  async commitImport(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Body() dto: ImportQuestionsCommitDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    let added = 0;
    let skipped = 0;
    for (const q of dto.questions) {
      try {
        await this.examService.addQuestion(examId, q, user.userId);
        added += 1;
      } catch {
        skipped += 1;
      }
    }
    return { added, skipped };
  }

  // Monitoring, Evaluation, Rankings, Winners
  @Get(':examId/monitor')
  @ApiOperation({
    summary: 'View participants, attempts, violations, results, winners',
  })
  getMonitor(@Param('examId', ParseUUIDPipe) examId: string) {
    return this.examService.getExamParticipantsAndAttempts(examId);
  }

  @Patch('answers/:answerId/evaluate')
  @ApiOperation({ summary: 'Manually evaluate a descriptive/short answer' })
  manualEvaluate(
    @Param('answerId', ParseUUIDPipe) answerId: string,
    @Body() dto: ManualEvaluateAnswerDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.evaluationService.manualEvaluateAnswer({
      answerId,
      marksAwarded: dto.marksAwarded,
      isCorrect: dto.isCorrect,
      evaluatorNote: dto.evaluatorNote,
      actorUserId: user.userId,
    });
  }

  @Patch('violations/:violationId/review')
  @ApiOperation({
    summary: 'Review and adjudicate a logged integrity violation',
  })
  reviewViolation(
    @Param('violationId', ParseUUIDPipe) violationId: string,
    @Body() dto: ReviewViolationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.reviewViolation(violationId, dto, user.userId);
  }

  @Post(':examId/generate-rankings')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Evaluate attempts, compute rankings, select Rank 1 & 2 winners',
  })
  generateRankings(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.evaluationService.generateRankingsAndSelectWinners(
      examId,
      user.userId,
    );
  }

  @Post(':examId/approve-winners')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Approve selected scholarship winners before publishing',
  })
  approveWinners(
    @Param('examId', ParseUUIDPipe) examId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.examService.approveWinners(examId, user.userId);
  }

  // Scholarship Claims & Payouts
  @Get(':examId/claims')
  @ApiOperation({
    summary: 'List masked scholarship claims and payout history',
  })
  listClaims(@Param('examId', ParseUUIDPipe) examId: string) {
    return this.payoutService.listClaimsForExam(examId);
  }

  @Patch('claims/:claimId/review')
  @ApiOperation({
    summary: 'Approve, reject, or move a scholarship claim to review',
  })
  reviewClaim(
    @Param('claimId', ParseUUIDPipe) claimId: string,
    @Body() dto: ReviewScholarshipClaimDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.payoutService.reviewClaim(claimId, dto, user.userId);
  }

  @Post('claims/:claimId/payouts')
  @ApiOperation({
    summary: 'Record an auditable manual bank transfer or UPI payout',
  })
  recordPayout(
    @Param('claimId', ParseUUIDPipe) claimId: string,
    @Body() dto: RecordScholarshipPayoutDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.payoutService.recordManualPayout(claimId, dto, user.userId);
  }

  @Get(':examId/export-report')
  @ApiOperation({ summary: 'Export exam results report to Excel' })
  async exportReport(
    @Param('examId', ParseUUIDPipe) examId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.examService.exportExamReportExcel(examId);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="scholarship-exam-report-${examId.slice(0, 8)}.xlsx"`,
    );
    res.send(buffer);
  }
}
