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
  RequireRoles,
} from '../../common';
import { AdminInstitutionsService } from './admin-institutions.service';
import {
  AdminListBoardsQueryDto,
  AdminListInstitutionsQueryDto,
  AdminListUniversitiesQueryDto,
  CreateBoardDto,
  CreateInstitutionDto,
  CreateUniversityDto,
  UpdateBoardDto,
  UpdateInstitutionDto,
  UpdateUniversityDto,
} from './dto/admin-institutions.dto';

@ApiTags('Administrator — Institutions & Boards')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin', version: '1' })
export class AdminInstitutionsController {
  constructor(
    private readonly adminInstitutionsService: AdminInstitutionsService,
  ) {}

  @Get('institutions/lookups')
  @ApiOperation({
    summary: 'Get institution types, ownerships, countries, and states',
  })
  @ApiOkResponse({ description: 'Lookups retrieved' })
  async getLookups() {
    return {
      success: true,
      message: 'Institution lookups retrieved successfully',
      data: await this.adminInstitutionsService.getLookups(),
    };
  }

  @Get('institutions')
  @ApiOperation({ summary: 'List educational institutions' })
  @ApiOkResponse({ description: 'Institutions retrieved' })
  async listInstitutions(@Query() query: AdminListInstitutionsQueryDto) {
    return this.adminInstitutionsService.listInstitutions(query);
  }

  @Post('institutions')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create educational institution' })
  async createInstitution(
    @Body() dto: CreateInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution created successfully',
      data: await this.adminInstitutionsService.createInstitution(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('institutions/:id')
  @ApiOperation({ summary: 'Update educational institution' })
  async updateInstitution(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateInstitutionDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Institution updated successfully',
      data: await this.adminInstitutionsService.updateInstitution(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('universities')
  @ApiOperation({ summary: 'List universities' })
  async listUniversities(@Query() query: AdminListUniversitiesQueryDto) {
    return this.adminInstitutionsService.listUniversities(query);
  }

  @Post('universities')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create university' })
  async createUniversity(
    @Body() dto: CreateUniversityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'University created successfully',
      data: await this.adminInstitutionsService.createUniversity(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('universities/:id')
  @ApiOperation({ summary: 'Update university' })
  async updateUniversity(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateUniversityDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'University updated successfully',
      data: await this.adminInstitutionsService.updateUniversity(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('boards')
  @ApiOperation({ summary: 'List education boards' })
  async listBoards(@Query() query: AdminListBoardsQueryDto) {
    return this.adminInstitutionsService.listBoards(query);
  }

  @Post('boards')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create education board' })
  async createBoard(
    @Body() dto: CreateBoardDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education board created successfully',
      data: await this.adminInstitutionsService.createBoard(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Patch('boards/:id')
  @ApiOperation({ summary: 'Update education board' })
  async updateBoard(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateBoardDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Education board updated successfully',
      data: await this.adminInstitutionsService.updateBoard(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }
}
