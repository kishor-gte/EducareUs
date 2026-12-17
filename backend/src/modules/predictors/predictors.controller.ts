import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import {
  type AuthenticatedUser,
  CurrentUser,
  Public,
  RequirePermissions,
  RequireRoles,
  RequireVerifiedAccount,
} from '../../common';
import {
  CreatePredictionDto,
  GetFiltersQueryDto,
  ListPredictorHistoryQueryDto,
  SavePredictedCollegeDto,
} from './dto/predictors.dto';
import { CollegePredictorService } from './services/college-predictor.service';

@ApiTags('College Predictor')
@Controller({ path: 'predictors', version: '1' })
export class PredictorsController {
  constructor(
    private readonly predictorService: CollegePredictorService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  @Public()
  @Get('programmes')
  @ApiOperation({
    summary: 'List strictly supported programmes for the AI College Predictor',
  })
  async getProgrammes() {
    return this.predictorService.getSupportedProgrammes();
  }

  @Public()
  @Get('filters')
  @ApiOperation({
    summary:
      'Get dynamic examinations, counselling authorities, quotas, categories, and verified specializations',
  })
  async getFilters(@Query() query: GetFiltersQueryDto) {
    return this.predictorService.getDynamicFilters(query);
  }

  @ApiBearerAuth('JWT-auth')
  @RequireRoles('STUDENT')
  @RequireVerifiedAccount()
  @RequirePermissions('students.read_own')
  @Get('profile-prefill')
  @ApiOperation({
    summary:
      'Retrieve authenticated student profile, exam records, and preferences for predictor auto-fill',
  })
  async getProfilePrefill(@CurrentUser() user: AuthenticatedUser) {
    return this.predictorService.getStudentProfilePrefill(user.userId);
  }

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('predict')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary:
      'Start an AI-grounded college admission prediction job for a supported programme',
  })
  async predict(@Body() dto: CreatePredictionDto, @Req() req: Request) {
    const userId = this.extractOptionalUserId(req);
    return this.predictorService.createPredictionJob(dto, userId);
  }

  @Public()
  @Get('jobs/:id')
  @ApiOperation({ summary: 'Get live status and progress of a prediction job' })
  async getJobStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    const userId = this.extractOptionalUserId(req);
    return this.predictorService.getJobStatus(id, userId);
  }

  @ApiBearerAuth('JWT-auth')
  @RequireRoles('STUDENT')
  @RequireVerifiedAccount()
  @RequirePermissions('students.read_own')
  @Get('history')
  @ApiOperation({ summary: 'List authenticated student prediction history' })
  async getHistory(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPredictorHistoryQueryDto,
  ) {
    return this.predictorService.listHistory(user.userId, query);
  }

  @Public()
  @Get('results/:id')
  @ApiOperation({
    summary:
      'Get completed prediction results, verified sources, and historical cutoff trends',
  })
  async getResults(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() req: Request,
  ) {
    const userId = this.extractOptionalUserId(req);
    return this.predictorService.getPredictionResults(id, userId);
  }

  @ApiBearerAuth('JWT-auth')
  @RequireRoles('STUDENT')
  @RequireVerifiedAccount()
  @RequirePermissions('students.update_own')
  @Post('results/:id/save')
  @ApiOperation({
    summary:
      'Save a predicted college result to student shortlist and prediction record',
  })
  async saveResult(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SavePredictedCollegeDto,
  ) {
    return this.predictorService.savePredictedCollege(id, user.userId, dto);
  }

  @ApiBearerAuth('JWT-auth')
  @RequireRoles('STUDENT')
  @RequireVerifiedAccount()
  @RequirePermissions('students.update_own')
  @Delete('history/:id')
  @ApiOperation({ summary: 'Delete an owned prediction history record' })
  async deleteHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.predictorService.deleteHistory(id, user.userId);
  }

  private extractOptionalUserId(req: Request): string | undefined {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return undefined;
    }
    const token = authHeader.slice(7).trim();
    if (!token) return undefined;

    try {
      const secret = this.configService.get<string>('auth.jwtAccessSecret');
      const payload = this.jwtService.verify<{ sub?: string; userId?: string }>(
        token,
        secret ? { secret } : undefined,
      );
      return payload.sub ?? payload.userId;
    } catch {
      return undefined;
    }
  }
}
