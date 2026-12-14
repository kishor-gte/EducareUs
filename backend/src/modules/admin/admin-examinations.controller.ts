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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireAdminMfa,
  RequireRoles,
} from '../../common';
import { AdminExaminationsService } from './admin-examinations.service';
import {
  AdminListExaminationsQueryDto,
  CreateExamAuthorityDto,
  CreateExaminationDto,
  CreateExamScheduleDto,
  UpdateExamAuthorityDto,
  UpdateExaminationDto,
} from './dto/admin-examinations.dto';

@ApiTags('Administrator — Examinations')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/examinations', version: '1' })
export class AdminExaminationsController {
  constructor(
    private readonly adminExaminationsService: AdminExaminationsService,
  ) {}

  @Get('lookups')
  @ApiOperation({
    summary:
      'Get examination categories, authorities, academic sessions, countries, states',
  })
  async getLookups() {
    return {
      success: true,
      message: 'Examination lookups retrieved successfully',
      data: await this.adminExaminationsService.getLookups(),
    };
  }

  @Get('authorities')
  @ApiOperation({ summary: 'List examination authorities' })
  async listAuthorities(@Query() query: AdminListExaminationsQueryDto) {
    return this.adminExaminationsService.listAuthorities(query);
  }

  @Post('authorities')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create examination authority' })
  async createAuthority(
    @Body() dto: CreateExamAuthorityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Examination authority created successfully',
      data: await this.adminExaminationsService.createAuthority(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('authorities/:id')
  @ApiOperation({ summary: 'Update examination authority' })
  async updateAuthority(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateExamAuthorityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Examination authority updated successfully',
      data: await this.adminExaminationsService.updateAuthority(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get()
  @ApiOperation({ summary: 'List examinations' })
  async listExaminations(@Query() query: AdminListExaminationsQueryDto) {
    return this.adminExaminationsService.listExaminations(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create examination' })
  async createExamination(
    @Body() dto: CreateExaminationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Examination created successfully',
      data: await this.adminExaminationsService.createExamination(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update examination' })
  async updateExamination(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateExaminationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Examination updated successfully',
      data: await this.adminExaminationsService.updateExamination(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get(':id/schedules')
  @ApiOperation({ summary: 'List examination sessions and schedule events' })
  async listExamSchedules(@Param('id', new ParseUUIDPipe()) id: string) {
    return {
      success: true,
      message: 'Examination schedules retrieved successfully',
      data: await this.adminExaminationsService.listExamSchedules(id),
    };
  }

  @Post(':id/schedules')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add schedule event to an examination session' })
  async addExamSchedule(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreateExamScheduleDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Examination schedule event added successfully',
      data: await this.adminExaminationsService.addExamSchedule(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }
}
