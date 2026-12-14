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
import { AdminAcademicsService } from './admin-academics.service';
import {
  AdminListAcademicsQueryDto,
  CreateDisciplineDto,
  CreateEducationLevelDto,
  CreateProgrammeDto,
  CreateQualificationDto,
  CreateStreamDto,
  UpdateDisciplineDto,
  UpdateEducationLevelDto,
  UpdateProgrammeDto,
  UpdateQualificationDto,
  UpdateStreamDto,
} from './dto/admin-academics.dto';

@ApiTags('Administrator — Academic Taxonomy')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/academics', version: '1' })
export class AdminAcademicsController {
  constructor(private readonly adminAcademicsService: AdminAcademicsService) {}

  @Get('lookups')
  @ApiOperation({ summary: 'Get academic taxonomy lookups' })
  async getLookups() {
    return {
      success: true,
      message: 'Academic lookups retrieved successfully',
      data: await this.adminAcademicsService.getLookups(),
    };
  }

  @Get('levels')
  @ApiOperation({ summary: 'List education levels' })
  async listLevels(@Query() query: AdminListAcademicsQueryDto) {
    return this.adminAcademicsService.listLevels(query);
  }

  @Post('levels')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create education level' })
  async createLevel(
    @Body() dto: CreateEducationLevelDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education level created successfully',
      data: await this.adminAcademicsService.createLevel(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('levels/:id')
  @ApiOperation({ summary: 'Update education level' })
  async updateLevel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateEducationLevelDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education level updated successfully',
      data: await this.adminAcademicsService.updateLevel(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('streams')
  @ApiOperation({ summary: 'List streams' })
  async listStreams(@Query() query: AdminListAcademicsQueryDto) {
    return this.adminAcademicsService.listStreams(query);
  }

  @Post('streams')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create stream' })
  async createStream(
    @Body() dto: CreateStreamDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Stream created successfully',
      data: await this.adminAcademicsService.createStream(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('streams/:id')
  @ApiOperation({ summary: 'Update stream' })
  async updateStream(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateStreamDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Stream updated successfully',
      data: await this.adminAcademicsService.updateStream(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('disciplines')
  @ApiOperation({ summary: 'List disciplines' })
  async listDisciplines(@Query() query: AdminListAcademicsQueryDto) {
    return this.adminAcademicsService.listDisciplines(query);
  }

  @Post('disciplines')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create discipline' })
  async createDiscipline(
    @Body() dto: CreateDisciplineDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Discipline created successfully',
      data: await this.adminAcademicsService.createDiscipline(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('disciplines/:id')
  @ApiOperation({ summary: 'Update discipline' })
  async updateDiscipline(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateDisciplineDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Discipline updated successfully',
      data: await this.adminAcademicsService.updateDiscipline(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('programmes')
  @ApiOperation({ summary: 'List programmes' })
  async listProgrammes(@Query() query: AdminListAcademicsQueryDto) {
    return this.adminAcademicsService.listProgrammes(query);
  }

  @Post('programmes')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create programme' })
  async createProgramme(
    @Body() dto: CreateProgrammeDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Programme created successfully',
      data: await this.adminAcademicsService.createProgramme(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('programmes/:id')
  @ApiOperation({ summary: 'Update programme' })
  async updateProgramme(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProgrammeDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Programme updated successfully',
      data: await this.adminAcademicsService.updateProgramme(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('qualifications')
  @ApiOperation({ summary: 'List qualifications' })
  async listQualifications(@Query() query: AdminListAcademicsQueryDto) {
    return this.adminAcademicsService.listQualifications(query);
  }

  @Post('qualifications')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create qualification' })
  async createQualification(
    @Body() dto: CreateQualificationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Qualification created successfully',
      data: await this.adminAcademicsService.createQualification(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('qualifications/:id')
  @ApiOperation({ summary: 'Update qualification' })
  async updateQualification(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateQualificationDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Qualification updated successfully',
      data: await this.adminAcademicsService.updateQualification(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }
}
