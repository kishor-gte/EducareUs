import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthenticatedUser,
  CorrelationId,
  CurrentUser,
  RequireAdminMfa,
  RequirePermissions,
  RequireRoles,
} from '../../common';
import {
  CmsEnquiryStatus,
  CmsPageCategory,
} from '../../generated/prisma/client';
import { CmsService } from './cms.service';
import {
  CreateBlogCategoryDto,
  DeleteCmsTargetDto,
  ReorderFaqsDto,
  SaveBlogPostDraftDto,
  SaveCmsPageDraftDto,
  SaveFaqDraftDto,
  UpdateEnquiryStatusDto,
} from './dto/cms.dto';

@ApiTags('Administrator - Content Management')
@ApiBearerAuth('JWT-auth')
@RequireRoles('ADMIN')
@RequireAdminMfa()
@Controller({ path: 'admin/cms', version: '1' })
export class AdminCmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get('overview')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Get CMS dashboard overview for all 7 categories' })
  async getDashboardOverview() {
    return {
      success: true,
      message: 'CMS dashboard overview retrieved',
      data: await this.cmsService.getDashboardOverview(),
    };
  }

  // =========================================================================
  // PAGES (Terms, Privacy, Contact, Refund, About)
  // =========================================================================

  @Get('pages/:category')
  @RequirePermissions('users.read')
  @ApiOperation({
    summary: 'Get admin page draft, published state, and revisions',
  })
  async getAdminPage(
    @Param('category', new ParseEnumPipe(CmsPageCategory))
    category: CmsPageCategory,
  ) {
    return {
      success: true,
      message: 'CMS page retrieved',
      data: await this.cmsService.getAdminPage(category),
    };
  }

  @Post('pages/:category/draft')
  @RequirePermissions('users.update')
  @ApiOperation({
    summary: 'Save page draft without overwriting published version',
  })
  async savePageDraft(
    @Param('category', new ParseEnumPipe(CmsPageCategory))
    category: CmsPageCategory,
    @Body() dto: SaveCmsPageDraftDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Draft saved successfully',
      data: await this.cmsService.savePageDraft(
        category,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('pages/:category/publish')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Publish latest draft for a CMS page' })
  async publishPage(
    @Param('category', new ParseEnumPipe(CmsPageCategory))
    category: CmsPageCategory,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Page published successfully',
      data: await this.cmsService.publishPage(
        category,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('pages/:category/preview')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Preview draft or published page as admin' })
  async getPagePreview(
    @Param('category', new ParseEnumPipe(CmsPageCategory))
    category: CmsPageCategory,
  ) {
    return {
      success: true,
      message: 'Preview retrieved',
      data: await this.cmsService.getPagePreview(category),
    };
  }

  @Delete('pages/:category')
  @RequirePermissions('users.update')
  @ApiOperation({
    summary: 'Soft-delete draft, published, or all page content',
  })
  async deletePage(
    @Param('category', new ParseEnumPipe(CmsPageCategory))
    category: CmsPageCategory,
    @Body() dto: DeleteCmsTargetDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Content deleted successfully',
      data: await this.cmsService.deletePage(
        category,
        dto?.target ?? 'ALL',
        user.userId,
        correlationId,
      ),
    };
  }

  // =========================================================================
  // BLOGS
  // =========================================================================

  @Get('blog-categories')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List blog categories' })
  async listBlogCategories() {
    return {
      success: true,
      message: 'Blog categories retrieved',
      data: await this.cmsService.listAdminBlogCategories(),
    };
  }

  @Post('blog-categories')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create a blog category' })
  async createBlogCategory(
    @Body() dto: CreateBlogCategoryDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Blog category created',
      data: await this.cmsService.createBlogCategory(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Get('blogs')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List all admin blogs' })
  async listBlogs(@Query('status') status?: string) {
    return {
      success: true,
      message: 'Blogs retrieved',
      data: await this.cmsService.listAdminBlogs(status),
    };
  }

  @Get('blogs/:id')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'Get blog detail and revisions' })
  async getBlog(@Param('id', ParseUUIDPipe) id: string) {
    return {
      success: true,
      message: 'Blog retrieved',
      data: await this.cmsService.getAdminBlog(id),
    };
  }

  @Post('blogs/draft')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create or update a blog post draft' })
  async saveBlogDraft(
    @Body() dto: SaveBlogPostDraftDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Blog draft saved',
      data: await this.cmsService.saveBlogDraft(
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  @Post('blogs/:id/publish')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Publish a blog post' })
  async publishBlog(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Blog published',
      data: await this.cmsService.publishBlog(id, user.userId, correlationId),
    };
  }

  @Post('blogs/:id/unpublish')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Unpublish a blog post' })
  async unpublishBlog(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Blog unpublished',
      data: await this.cmsService.unpublishBlog(id, user.userId, correlationId),
    };
  }

  @Delete('blogs/:id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Soft-delete a blog post' })
  async deleteBlog(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Blog deleted',
      data: await this.cmsService.deleteBlog(id, user.userId, correlationId),
    };
  }

  // =========================================================================
  // FAQs
  // =========================================================================

  @Get('faqs')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List all admin FAQs' })
  async listFaqs() {
    return {
      success: true,
      message: 'FAQs retrieved',
      data: await this.cmsService.listAdminFaqs(),
    };
  }

  @Post('faqs/draft')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Create or update an FAQ draft' })
  async saveFaqDraft(
    @Body() dto: SaveFaqDraftDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'FAQ draft saved',
      data: await this.cmsService.saveFaqDraft(dto, user.userId, correlationId),
    };
  }

  @Post('faqs/:id/publish')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Publish an FAQ' })
  async publishFaq(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'FAQ published',
      data: await this.cmsService.publishFaq(id, user.userId, correlationId),
    };
  }

  @Post('faqs/reorder')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Reorder FAQs' })
  async reorderFaqs(
    @Body() dto: ReorderFaqsDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'FAQs reordered',
      data: await this.cmsService.reorderFaqs(
        dto.orderedIds,
        user.userId,
        correlationId,
      ),
    };
  }

  @Delete('faqs/:id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Soft-delete an FAQ' })
  async deleteFaq(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'FAQ deleted',
      data: await this.cmsService.deleteFaq(id, user.userId, correlationId),
    };
  }

  // =========================================================================
  // CONTACT ENQUIRIES
  // =========================================================================

  @Get('enquiries')
  @RequirePermissions('users.read')
  @ApiOperation({ summary: 'List submitted contact enquiries' })
  async listEnquiries(
    @Query('status') status?: CmsEnquiryStatus,
    @Query('search') search?: string,
  ) {
    return {
      success: true,
      message: 'Contact enquiries retrieved',
      data: await this.cmsService.listAdminEnquiries(status, search),
    };
  }

  @Patch('enquiries/:id')
  @RequirePermissions('users.update')
  @ApiOperation({ summary: 'Update contact enquiry status and admin notes' })
  async updateEnquiryStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEnquiryStatusDto,
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Enquiry status updated',
      data: await this.cmsService.updateEnquiryStatus(
        id,
        dto,
        user.userId,
        correlationId,
      ),
    };
  }

  // =========================================================================
  // MEDIA UPLOAD
  // =========================================================================

  @Post('media/upload')
  @RequirePermissions('users.update')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @ApiOperation({ summary: 'Upload an image for CMS rich text or blog cover' })
  async uploadMedia(
    @UploadedFile()
    file: {
      mimetype: string;
      size: number;
      buffer: Buffer;
      originalname: string;
    },
    @CurrentUser() user: AuthenticatedUser,
    @CorrelationId() correlationId?: string,
  ) {
    return {
      success: true,
      message: 'Image uploaded successfully',
      data: await this.cmsService.uploadMedia(file, user.userId, correlationId),
    };
  }
}
