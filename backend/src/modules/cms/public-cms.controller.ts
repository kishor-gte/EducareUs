import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { Public } from '../../common';
import { CmsService } from './cms.service';
import { SubmitContactEnquiryDto } from './dto/cms.dto';

@ApiTags('Public - Content Management')
@Public()
@Controller({ path: 'public/cms', version: '1' })
export class PublicCmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get('pages/:slug')
  @ApiOperation({ summary: 'Get published CMS page by slug' })
  async getPage(@Param('slug') slug: string) {
    return this.cmsService.getPublicPageBySlug(slug);
  }

  @Get('blogs')
  @ApiOperation({ summary: 'List published blogs and active categories' })
  async listBlogs(
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.cmsService.listPublicBlogs(category, search);
  }

  @Get('blogs/:slug')
  @ApiOperation({ summary: 'Get published blog post by slug' })
  async getBlog(@Param('slug') slug: string) {
    return this.cmsService.getPublicBlogBySlug(slug);
  }

  @Get('faqs')
  @ApiOperation({ summary: 'List published FAQs' })
  async listFaqs(
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.cmsService.listPublicFaqs(category, search);
  }

  @Post('contact-enquiries')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit a public contact enquiry (rate-limited)' })
  async submitEnquiry(
    @Body() dto: SubmitContactEnquiryDto,
    @Req() req: Request,
  ) {
    return this.cmsService.submitPublicEnquiry(
      dto,
      req.ip,
      req.headers['user-agent'],
    );
  }

  @Get('sitemap')
  @ApiOperation({ summary: 'Get published CMS slugs for public sitemap' })
  async getSitemapData() {
    return this.cmsService.getPublicSitemapData();
  }

  @Get('media/:id')
  @ApiOperation({ summary: 'Serve uploaded CMS image asset' })
  async serveMedia(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    return this.cmsService.serveMedia(id, res);
  }
}
