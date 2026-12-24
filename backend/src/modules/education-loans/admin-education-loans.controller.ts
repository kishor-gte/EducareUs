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
  RequireAdminMfa,
  RequirePermissions,
  RequireRoles,
} from '../../common';
import {
  CreateEducationLoanDto,
  UpdateEducationLoanDto,
} from './dto/education-loan.dto';
import { EducationLoansService } from './education-loans.service';

@ApiTags('Administrator - Education Loans')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/education-loans', version: '1' })
export class AdminEducationLoansController {
  constructor(private readonly service: EducationLoansService) {}

  @Get()
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List all education loan entries' })
  async list() {
    return {
      success: true,
      message: 'Education loan entries retrieved',
      data: await this.service.listAdmin(),
    };
  }

  @Post()
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create a new education loan type entry' })
  async create(@Body() dto: CreateEducationLoanDto) {
    return {
      success: true,
      message: 'Education loan entry created',
      data: await this.service.createAdmin(dto),
    };
  }

  @Patch(':id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update an education loan type entry' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEducationLoanDto,
  ) {
    return {
      success: true,
      message: 'Education loan entry updated',
      data: await this.service.updateAdmin(id, dto),
    };
  }

  @Delete(':id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Delete an education loan type entry' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    return {
      success: true,
      message: 'Education loan entry deleted',
      data: await this.service.deleteAdmin(id),
    };
  }
}
