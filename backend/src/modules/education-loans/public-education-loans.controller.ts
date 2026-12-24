import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common';
import { EducationLoansService } from './education-loans.service';

@ApiTags('Public - Education Loans')
@Public()
@Controller({ path: 'public/education-loans', version: '1' })
export class PublicEducationLoansController {
  constructor(private readonly service: EducationLoansService) {}

  @Get()
  @ApiOperation({ summary: 'List published education loan types and guides' })
  async list() {
    return this.service.listPublic();
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get a published education loan guide by slug' })
  async getBySlug(@Param('slug') slug: string) {
    return this.service.getPublicBySlug(slug);
  }
}
