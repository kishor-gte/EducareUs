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
  CurrentUser,
  RequirePermissions,
  RequireRoles,
  RequireVerifiedAccount,
} from '../../common';
import { CareersService } from './careers.service';
import {
  CareerAiGuidanceDto,
  CareerAssessmentDto,
  CareerRecommendationsDto,
  CareerRoadmapDto,
  CreateActionPlanDto,
  RequestCounselorGuidanceDto,
  SaveCareerDto,
  UpdateActionTaskDto,
} from './dto/careers.dto';

@ApiTags('Student Career Intelligence')
@ApiBearerAuth('JWT-auth')
@RequireRoles('STUDENT')
@RequireVerifiedAccount()
@Controller({ path: 'student/careers', version: '1' })
export class StudentCareersController {
  constructor(private readonly careersService: CareersService) {}

  @Post('ai/guidance')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Ask Gemini AI career guidance assistant' })
  async askGuidance(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CareerAiGuidanceDto,
  ) {
    return this.careersService.askCareerGuidance(user.userId, dto);
  }

  @Get('ai/conversations')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'List student AI career guidance conversations' })
  async listConversations(@CurrentUser() user: AuthenticatedUser) {
    return this.careersService.listConversations(user.userId);
  }

  @Get('ai/conversations/:id')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Get a single AI career guidance conversation' })
  async getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.careersService.getConversation(user.userId, id);
  }

  @Delete('ai/conversations/:id')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Delete an AI career guidance conversation' })
  async deleteConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.careersService.deleteConversation(user.userId, id);
  }

  @Get('ai/recommendations')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Get latest profile-based AI career recommendations',
  })
  async getRecommendations(@CurrentUser() user: AuthenticatedUser) {
    return this.careersService.getLatestRecommendations(user.userId);
  }

  @Post('ai/recommendations')
  @RequirePermissions('students.read_own')
  @ApiOperation({
    summary: 'Generate profile-based AI career recommendations',
  })
  async generateRecommendations(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CareerRecommendationsDto,
  ) {
    return this.careersService.generateRecommendations(user.userId, dto);
  }

  @Get('assessment')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'Get latest exploratory career assessment' })
  async getLatestAssessment(@CurrentUser() user: AuthenticatedUser) {
    return this.careersService.getLatestAssessment(user.userId);
  }

  @Post('assessment')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Submit exploratory career assessment to Gemini' })
  async submitAssessment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CareerAssessmentDto,
  ) {
    return this.careersService.submitAssessment(user.userId, dto);
  }

  @Post('ai/roadmap')
  @RequirePermissions('students.update_own')
  @ApiOperation({
    summary: 'Generate and optionally save a personalised roadmap',
  })
  async generateRoadmap(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CareerRoadmapDto,
  ) {
    return this.careersService.generateAndSaveRoadmap(user.userId, dto);
  }

  @Get('roadmaps')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'List student saved career roadmaps' })
  async listRoadmaps(@CurrentUser() user: AuthenticatedUser) {
    return this.careersService.listRoadmaps(user.userId);
  }

  @Delete('roadmaps/:id')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Delete a saved career roadmap' })
  async deleteRoadmap(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.careersService.deleteRoadmap(user.userId, id);
  }

  @Get('saved')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'List student saved careers' })
  async listSavedCareers(@CurrentUser() user: AuthenticatedUser) {
    return this.careersService.listSavedCareers(user.userId);
  }

  @Post('saved')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Save a career to student profile' })
  async saveCareer(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveCareerDto,
  ) {
    return this.careersService.saveCareer(user.userId, dto);
  }

  @Delete('saved/:careerId')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Remove a saved career by ID or slug' })
  async unsaveCareer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('careerId') careerId: string,
  ) {
    return this.careersService.unsaveCareer(user.userId, careerId);
  }

  @Get('action-plans')
  @RequirePermissions('students.read_own')
  @ApiOperation({ summary: 'List student career action plans and tasks' })
  async listActionPlans(@CurrentUser() user: AuthenticatedUser) {
    return this.careersService.listActionPlans(user.userId);
  }

  @Post('action-plans')
  @RequirePermissions('students.update_own')
  @ApiOperation({
    summary: 'Create a career action plan from a roadmap or goals',
  })
  async createActionPlan(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateActionPlanDto,
  ) {
    return this.careersService.createActionPlan(user.userId, dto);
  }

  @Patch('action-plans/:planId/tasks/:taskId')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Update action plan task status or target date' })
  async updateActionTask(
    @CurrentUser() user: AuthenticatedUser,
    @Param('planId', ParseUUIDPipe) planId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() dto: UpdateActionTaskDto,
  ) {
    return this.careersService.updateActionTask(
      user.userId,
      planId,
      taskId,
      dto,
    );
  }

  @Delete('action-plans/:planId')
  @RequirePermissions('students.update_own')
  @ApiOperation({ summary: 'Delete a career action plan' })
  async deleteActionPlan(
    @CurrentUser() user: AuthenticatedUser,
    @Param('planId', ParseUUIDPipe) planId: string,
  ) {
    return this.careersService.deleteActionPlan(user.userId, planId);
  }

  @Post('counselor-guidance')
  @RequirePermissions('students.update_own')
  @ApiOperation({
    summary:
      'Request expert career counselling and optionally share roadmap/recommendation with assigned counsellor',
  })
  async requestCounselorGuidance(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestCounselorGuidanceDto,
  ) {
    return this.careersService.requestCounselorGuidance(user.userId, dto);
  }
}
