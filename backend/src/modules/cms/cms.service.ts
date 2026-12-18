import { HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { Response } from 'express';
import { AppException, ErrorCode } from '../../common';
import {
  AuditOutcome,
  CmsEnquiryStatus,
  CmsPageCategory,
  CmsRevisionAction,
  Prisma,
} from '../../generated/prisma/client';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { MailService } from '../../infrastructure/mail/mail.service';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { sanitizeCmsHtml, sanitizePlainText } from './cms-sanitizer.util';
import {
  CreateBlogCategoryDto,
  SaveBlogPostDraftDto,
  SaveCmsPageDraftDto,
  SaveFaqDraftDto,
  SubmitContactEnquiryDto,
  UpdateEnquiryStatusDto,
} from './dto/cms.dto';

export const CMS_PAGE_META: Record<
  CmsPageCategory,
  {
    slug: string;
    defaultTitle: string;
    adminRoute: string;
    publicRoute: string;
  }
> = {
  TERMS_AND_CONDITIONS: {
    slug: 'terms-and-conditions',
    defaultTitle: 'Terms & Conditions',
    adminRoute: '/admin/content/terms-and-conditions',
    publicRoute: '/terms-and-conditions',
  },
  PRIVACY_POLICY: {
    slug: 'privacy-policy',
    defaultTitle: 'Privacy Policy',
    adminRoute: '/admin/content/privacy-policy',
    publicRoute: '/privacy-policy',
  },
  CONTACT_US: {
    slug: 'contact-us',
    defaultTitle: 'Contact Us',
    adminRoute: '/admin/content/contact-us',
    publicRoute: '/contact-us',
  },
  REFUND_CANCELLATION_POLICY: {
    slug: 'refund-cancellation-policy',
    defaultTitle: 'Refund & Cancellation Policy',
    adminRoute: '/admin/content/refund-cancellation-policy',
    publicRoute: '/refund-cancellation-policy',
  },
  ABOUT_US: {
    slug: 'about-us',
    defaultTitle: 'About Us',
    adminRoute: '/admin/content/about-us',
    publicRoute: '/about-us',
  },
};

export const CATEGORY_BY_SLUG: Record<string, CmsPageCategory> = {
  'terms-and-conditions': CmsPageCategory.TERMS_AND_CONDITIONS,
  terms: CmsPageCategory.TERMS_AND_CONDITIONS,
  'privacy-policy': CmsPageCategory.PRIVACY_POLICY,
  'contact-us': CmsPageCategory.CONTACT_US,
  contact: CmsPageCategory.CONTACT_US,
  'refund-cancellation-policy': CmsPageCategory.REFUND_CANCELLATION_POLICY,
  'about-us': CmsPageCategory.ABOUT_US,
  about: CmsPageCategory.ABOUT_US,
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
}

const ALLOWED_IMAGE_MIMES = new Map<string, string>([
  ['image/png', '.png'],
  ['image/jpeg', '.jpg'],
  ['image/jpg', '.jpg'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

@Injectable()
export class CmsService {
  private readonly logger = new Logger(CmsService.name);
  private readonly uploadDir = path.resolve(process.cwd(), 'uploads', 'cms');

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogsService: AuditLogsService,
    @Optional() private readonly redis?: RedisService,
    @Optional() private readonly mailService?: MailService,
  ) {}

  private async invalidatePublicCache(keys: string[]) {
    if (!this.redis) return;
    try {
      for (const key of keys) {
        await this.redis.del('cms', key);
      }
    } catch {
      // Cache invalidation failure should not break persistence
    }
  }

  private async getActorName(actorId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: actorId },
      select: {
        email: true,
        adminProfile: { select: { displayName: true } },
        userProfile: { select: { fullName: true } },
      },
    });
    return (
      user?.adminProfile?.displayName ??
      user?.userProfile?.fullName ??
      user?.email ??
      'Administrator'
    );
  }

  private sanitizeStructuredData(
    input: Record<string, unknown> | undefined,
  ): Prisma.InputJsonValue | undefined {
    if (!input) return undefined;
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input)) {
      if (typeof val === 'string') {
        result[key] = key.toLowerCase().includes('html')
          ? sanitizeCmsHtml(val)
          : sanitizePlainText(val);
      } else if (Array.isArray(val)) {
        result[key] = val.map((item: unknown): unknown => {
          if (typeof item === 'string') return sanitizePlainText(item);
          if (item && typeof item === 'object') {
            return this.sanitizeStructuredData(item as Record<string, unknown>);
          }
          return item;
        });
      } else if (val && typeof val === 'object') {
        result[key] = this.sanitizeStructuredData(
          val as Record<string, unknown>,
        );
      } else {
        result[key] = val;
      }
    }
    return result as Prisma.InputJsonValue;
  }

  // =========================================================================
  // ADMIN DASHBOARD OVERVIEW (ALL 7 CATEGORIES)
  // =========================================================================

  async getDashboardOverview() {
    const [pages, blogStats, faqStats, enquiryCount] = await Promise.all([
      this.prisma.cmsPage.findMany({ where: { deletedAt: null } }),
      this.prisma.cmsBlogPost.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          isPublished: true,
          hasDraft: true,
          updatedAt: true,
          publishedAt: true,
          lastModifiedByName: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.cmsFaq.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          isPublished: true,
          hasDraft: true,
          updatedAt: true,
          publishedAt: true,
          lastModifiedByName: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.cmsContactEnquiry.count({
        where: { status: CmsEnquiryStatus.NEW },
      }),
    ]);

    const pageMap = new Map(pages.map((p) => [p.category, p]));

    const pageCard = (category: CmsPageCategory) => {
      const meta = CMS_PAGE_META[category];
      const p = pageMap.get(category);
      const status = !p ? 'NOT_CREATED' : p.isPublished ? 'PUBLISHED' : 'DRAFT';
      return {
        key: category,
        title: p?.draftTitle || p?.publishedTitle || meta.defaultTitle,
        publicationStatus: status,
        hasDraft: p?.hasDraft ?? false,
        isPublished: p?.isPublished ?? false,
        updatedAt: p?.updatedAt ?? null,
        publishedAt: p?.publishedAt ?? null,
        lastModifiedBy: p?.lastModifiedByName ?? null,
        adminRoute: meta.adminRoute,
        publicRoute: meta.publicRoute,
        slug: meta.slug,
      };
    };

    const publishedBlogs = blogStats.filter((b) => b.isPublished);
    const blogStatus =
      blogStats.length === 0
        ? 'NOT_CREATED'
        : publishedBlogs.length > 0
          ? 'PUBLISHED'
          : 'DRAFT';

    const publishedFaqs = faqStats.filter((f) => f.isPublished);
    const faqStatus =
      faqStats.length === 0
        ? 'NOT_CREATED'
        : publishedFaqs.length > 0
          ? 'PUBLISHED'
          : 'DRAFT';

    const categories = [
      pageCard(CmsPageCategory.TERMS_AND_CONDITIONS),
      pageCard(CmsPageCategory.PRIVACY_POLICY),
      pageCard(CmsPageCategory.CONTACT_US),
      {
        key: 'BLOGS',
        title: `Blogs (${publishedBlogs.length} published / ${blogStats.length} total)`,
        publicationStatus: blogStatus,
        hasDraft: blogStats.some((b) => b.hasDraft),
        isPublished: publishedBlogs.length > 0,
        updatedAt: blogStats[0]?.updatedAt ?? null,
        publishedAt: publishedBlogs[0]?.publishedAt ?? null,
        lastModifiedBy: blogStats[0]?.lastModifiedByName ?? null,
        adminRoute: '/admin/content/blogs',
        publicRoute: '/blogs',
        slug: 'blogs',
      },
      pageCard(CmsPageCategory.REFUND_CANCELLATION_POLICY),
      {
        key: 'FAQS',
        title: `FAQs (${publishedFaqs.length} published / ${faqStats.length} total)`,
        publicationStatus: faqStatus,
        hasDraft: faqStats.some((f) => f.hasDraft),
        isPublished: publishedFaqs.length > 0,
        updatedAt: faqStats[0]?.updatedAt ?? null,
        publishedAt: publishedFaqs[0]?.publishedAt ?? null,
        lastModifiedBy: faqStats[0]?.lastModifiedByName ?? null,
        adminRoute: '/admin/content/faqs',
        publicRoute: '/faqs',
        slug: 'faqs',
      },
      pageCard(CmsPageCategory.ABOUT_US),
    ];

    return {
      categories,
      newEnquiriesCount: enquiryCount,
    };
  }

  // =========================================================================
  // ADMIN CONTENT PAGES (DRAFT / PUBLISH / PREVIEW / DELETE / REVISIONS)
  // =========================================================================

  async getAdminPage(category: CmsPageCategory) {
    const meta = CMS_PAGE_META[category];
    const page = await this.prisma.cmsPage.findUnique({
      where: { category },
      include: {
        revisions: {
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
      },
    });

    if (!page || page.deletedAt) {
      return {
        category,
        slug: meta.slug,
        defaultTitle: meta.defaultTitle,
        exists: false,
        hasDraft: false,
        isPublished: false,
        publicationStatus: 'NOT_CREATED',
        page: null,
        revisions: page?.revisions ?? [],
      };
    }

    return {
      category,
      slug: meta.slug,
      defaultTitle: meta.defaultTitle,
      exists: true,
      hasDraft: page.hasDraft,
      isPublished: page.isPublished,
      publicationStatus: page.isPublished ? 'PUBLISHED' : 'DRAFT',
      page,
      revisions: page.revisions,
    };
  }

  async savePageDraft(
    category: CmsPageCategory,
    dto: SaveCmsPageDraftDto,
    actorId: string,
    correlationId?: string,
  ) {
    const meta = CMS_PAGE_META[category];
    const actorName = await this.getActorName(actorId);
    const cleanTitle = sanitizePlainText(dto.title);
    const cleanHeading = dto.heading
      ? sanitizePlainText(dto.heading)
      : cleanTitle;
    const cleanHtml = sanitizeCmsHtml(dto.contentHtml);
    const cleanStructured = this.sanitizeStructuredData(dto.structuredData);
    const cleanSeoTitle = dto.seoTitle
      ? sanitizePlainText(dto.seoTitle)
      : undefined;
    const cleanSeoDesc = dto.seoDescription
      ? sanitizePlainText(dto.seoDescription)
      : undefined;
    const effectiveDate = dto.effectiveDate
      ? new Date(dto.effectiveDate)
      : null;

    const existing = await this.prisma.cmsPage.findUnique({
      where: { category },
    });

    let saved;
    if (!existing) {
      saved = await this.prisma.cmsPage.create({
        data: {
          category,
          slug: meta.slug,
          hasDraft: true,
          draftTitle: cleanTitle,
          draftHeading: cleanHeading,
          draftContentHtml: cleanHtml,
          draftStructuredData: cleanStructured,
          draftEffectiveDate: effectiveDate,
          draftSeoTitle: cleanSeoTitle,
          draftSeoDescription: cleanSeoDesc,
          isPublished: false,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    } else {
      // Never overwrite published* fields when saving a draft
      saved = await this.prisma.cmsPage.update({
        where: { id: existing.id },
        data: {
          deletedAt: null,
          hasDraft: true,
          draftTitle: cleanTitle,
          draftHeading: cleanHeading,
          draftContentHtml: cleanHtml,
          draftStructuredData: cleanStructured ?? Prisma.JsonNull,
          draftEffectiveDate: effectiveDate,
          draftSeoTitle: cleanSeoTitle ?? null,
          draftSeoDescription: cleanSeoDesc ?? null,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    }

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'PAGE',
        entityId: saved.id,
        pageId: saved.id,
        action: existing
          ? CmsRevisionAction.DRAFT_SAVED
          : CmsRevisionAction.CREATED,
        versionNumber: saved.publishedVersion + 1,
        title: cleanTitle,
        snapshot: {
          title: cleanTitle,
          heading: cleanHeading,
          contentHtml: cleanHtml,
          structuredData: cleanStructured ?? null,
          effectiveDate: dto.effectiveDate ?? null,
          seoTitle: cleanSeoTitle ?? null,
          seoDescription: cleanSeoDesc ?? null,
        },
        actorId,
        actorName,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.page.draft_saved',
      targetEntity: 'CmsPage',
      targetRecordId: saved.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { category, title: cleanTitle },
    });

    return saved;
  }

  async publishPage(
    category: CmsPageCategory,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.cmsPage.findUnique({
      where: { category },
    });

    if (!existing || existing.deletedAt) {
      throw new AppException('Save a draft before publishing this page.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const titleToPublish = existing.draftTitle ?? existing.publishedTitle;
    const htmlToPublish =
      existing.draftContentHtml ?? existing.publishedContentHtml ?? '';
    const structuredToPublish =
      existing.draftStructuredData ?? existing.publishedStructuredData;

    if (
      !titleToPublish?.trim() ||
      (!htmlToPublish.trim() && !structuredToPublish)
    ) {
      throw new AppException(
        'Page title and content are required before publishing.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const actorName = await this.getActorName(actorId);
    const nextVersion = existing.publishedVersion + 1;
    const now = new Date();

    const published = await this.prisma.cmsPage.update({
      where: { id: existing.id },
      data: {
        isPublished: true,
        hasDraft: false,
        publishedVersion: nextVersion,
        publishedTitle: titleToPublish,
        publishedHeading:
          existing.draftHeading ?? existing.publishedHeading ?? titleToPublish,
        publishedContentHtml: htmlToPublish,
        publishedStructuredData:
          structuredToPublish !== null && structuredToPublish !== undefined
            ? (structuredToPublish as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        publishedEffectiveDate:
          existing.draftEffectiveDate ?? existing.publishedEffectiveDate,
        publishedSeoTitle: existing.draftSeoTitle ?? existing.publishedSeoTitle,
        publishedSeoDescription:
          existing.draftSeoDescription ?? existing.publishedSeoDescription,
        publishedAt: now,
        publishedById: actorId,
        lastModifiedById: actorId,
        lastModifiedByName: actorName,
      },
    });

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'PAGE',
        entityId: published.id,
        pageId: published.id,
        action: CmsRevisionAction.PUBLISHED,
        versionNumber: nextVersion,
        title: titleToPublish,
        snapshot: {
          title: titleToPublish,
          heading: published.publishedHeading,
          contentHtml: htmlToPublish,
          structuredData: published.publishedStructuredData,
          effectiveDate: published.publishedEffectiveDate,
        },
        actorId,
        actorName,
      },
    });

    await this.invalidatePublicCache([
      `cms:page:${published.slug}`,
      'cms:sitemap',
    ]);

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.page.published',
      targetEntity: 'CmsPage',
      targetRecordId: published.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { category, version: nextVersion },
    });

    return published;
  }

  async deletePage(
    category: CmsPageCategory,
    target: 'DRAFT' | 'PUBLISHED' | 'ALL',
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.cmsPage.findUnique({
      where: { category },
    });
    if (!existing || existing.deletedAt) {
      throw new AppException('Content page not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const actorName = await this.getActorName(actorId);
    let updated;

    if (target === 'DRAFT' && existing.isPublished) {
      // Discard draft only; preserve published version
      updated = await this.prisma.cmsPage.update({
        where: { id: existing.id },
        data: {
          hasDraft: false,
          draftTitle: existing.publishedTitle,
          draftHeading: existing.publishedHeading,
          draftContentHtml: existing.publishedContentHtml,
          draftStructuredData:
            existing.publishedStructuredData !== null
              ? (existing.publishedStructuredData as Prisma.InputJsonValue)
              : Prisma.JsonNull,
          draftEffectiveDate: existing.publishedEffectiveDate,
          draftSeoTitle: existing.publishedSeoTitle,
          draftSeoDescription: existing.publishedSeoDescription,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    } else if (target === 'PUBLISHED' && existing.hasDraft) {
      // Remove published from public visibility, keep draft
      updated = await this.prisma.cmsPage.update({
        where: { id: existing.id },
        data: {
          isPublished: false,
          publishedTitle: null,
          publishedHeading: null,
          publishedContentHtml: null,
          publishedStructuredData: Prisma.JsonNull,
          publishedAt: null,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    } else {
      // Soft-delete entire page
      updated = await this.prisma.cmsPage.update({
        where: { id: existing.id },
        data: {
          isPublished: false,
          hasDraft: false,
          deletedAt: new Date(),
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    }

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'PAGE',
        entityId: updated.id,
        pageId: updated.id,
        action: CmsRevisionAction.DELETED,
        versionNumber: updated.publishedVersion,
        title: existing.draftTitle ?? existing.publishedTitle,
        snapshot: { target },
        actorId,
        actorName,
      },
    });

    await this.invalidatePublicCache([
      `cms:page:${updated.slug}`,
      'cms:sitemap',
    ]);

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.page.deleted',
      targetEntity: 'CmsPage',
      targetRecordId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { category, target },
    });

    return updated;
  }

  async getPagePreview(category: CmsPageCategory) {
    const page = await this.prisma.cmsPage.findUnique({
      where: { category },
    });
    if (!page || page.deletedAt) {
      throw new AppException('No draft or published content to preview.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      category: page.category,
      slug: page.slug,
      isDraftPreview: page.hasDraft || !page.isPublished,
      title: page.draftTitle ?? page.publishedTitle,
      heading: page.draftHeading ?? page.publishedHeading,
      contentHtml: page.draftContentHtml ?? page.publishedContentHtml ?? '',
      structuredData: page.draftStructuredData ?? page.publishedStructuredData,
      effectiveDate: page.draftEffectiveDate ?? page.publishedEffectiveDate,
      seoTitle: page.draftSeoTitle ?? page.publishedSeoTitle,
      seoDescription: page.draftSeoDescription ?? page.publishedSeoDescription,
      updatedAt: page.updatedAt,
    };
  }

  // =========================================================================
  // BLOG MANAGEMENT
  // =========================================================================

  async listAdminBlogCategories() {
    return this.prisma.cmsBlogCategory.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { draftPosts: true, publishedPosts: true } },
      },
    });
  }

  async createBlogCategory(
    dto: CreateBlogCategoryDto,
    actorId: string,
    correlationId?: string,
  ) {
    const name = sanitizePlainText(dto.name);
    const baseSlug = toSlug(name) || 'category';
    const existing = await this.prisma.cmsBlogCategory.findUnique({
      where: { slug: baseSlug },
    });
    const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const created = await this.prisma.cmsBlogCategory.create({
      data: {
        name,
        slug,
        description: dto.description
          ? sanitizePlainText(dto.description)
          : null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.blog_category.created',
      targetEntity: 'CmsBlogCategory',
      targetRecordId: created.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { name: created.name, slug: created.slug },
    });

    return created;
  }

  async listAdminBlogs(status?: string) {
    const where: Prisma.CmsBlogPostWhereInput = { deletedAt: null };
    if (status === 'PUBLISHED') where.isPublished = true;
    if (status === 'DRAFT') where.isPublished = false;

    return this.prisma.cmsBlogPost.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      include: {
        draftCategory: { select: { id: true, name: true, slug: true } },
        publishedCategory: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async getAdminBlog(id: string) {
    const post = await this.prisma.cmsBlogPost.findFirst({
      where: { id, deletedAt: null },
      include: {
        draftCategory: { select: { id: true, name: true, slug: true } },
        publishedCategory: { select: { id: true, name: true, slug: true } },
        revisions: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!post) {
      throw new AppException('Blog post not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }
    return post;
  }

  async saveBlogDraft(
    dto: SaveBlogPostDraftDto,
    actorId: string,
    correlationId?: string,
  ) {
    const actorName = await this.getActorName(actorId);
    const cleanTitle = sanitizePlainText(dto.title);
    const cleanShort = dto.shortDescription
      ? sanitizePlainText(dto.shortDescription)
      : null;
    const cleanHtml = sanitizeCmsHtml(dto.contentHtml);
    const cleanAuthor = dto.authorName
      ? sanitizePlainText(dto.authorName)
      : actorName;
    const cleanTags = (dto.tags ?? [])
      .map((t) => sanitizePlainText(t))
      .filter(Boolean);
    const cleanSeoTitle = dto.seoTitle ? sanitizePlainText(dto.seoTitle) : null;
    const cleanSeoDesc = dto.seoDescription
      ? sanitizePlainText(dto.seoDescription)
      : null;
    const cleanImages = (
      dto.featuredImageUrls && dto.featuredImageUrls.length > 0
        ? dto.featuredImageUrls
        : dto.featuredImageUrl
          ? [dto.featuredImageUrl]
          : []
    )
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 12);
    const primaryImage = cleanImages[0] ?? null;

    let saved;
    if (dto.id) {
      const existing = await this.prisma.cmsBlogPost.findFirst({
        where: { id: dto.id, deletedAt: null },
      });
      if (!existing) {
        throw new AppException('Blog post not found.', {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        });
      }
      saved = await this.prisma.cmsBlogPost.update({
        where: { id: existing.id },
        data: {
          hasDraft: true,
          draftTitle: cleanTitle,
          draftShortDescription: cleanShort,
          draftContentHtml: cleanHtml,
          draftFeaturedImageUrl: primaryImage,
          draftImages: cleanImages,
          draftAuthorName: cleanAuthor,
          draftCategoryId: dto.categoryId ?? null,
          draftTags: cleanTags,
          draftSeoTitle: cleanSeoTitle,
          draftSeoDescription: cleanSeoDesc,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
        include: {
          draftCategory: { select: { id: true, name: true, slug: true } },
        },
      });
    } else {
      const baseSlug = toSlug(dto.slug || cleanTitle) || 'post';
      const slugExists = await this.prisma.cmsBlogPost.findUnique({
        where: { slug: baseSlug },
      });
      const slug = slugExists
        ? `${baseSlug}-${Date.now().toString(36)}`
        : baseSlug;

      saved = await this.prisma.cmsBlogPost.create({
        data: {
          slug,
          hasDraft: true,
          draftTitle: cleanTitle,
          draftShortDescription: cleanShort,
          draftContentHtml: cleanHtml,
          draftFeaturedImageUrl: primaryImage,
          draftImages: cleanImages,
          draftAuthorName: cleanAuthor,
          draftCategoryId: dto.categoryId ?? null,
          draftTags: cleanTags,
          draftSeoTitle: cleanSeoTitle,
          draftSeoDescription: cleanSeoDesc,
          isPublished: false,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
        include: {
          draftCategory: { select: { id: true, name: true, slug: true } },
        },
      });
    }

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'BLOG',
        entityId: saved.id,
        blogPostId: saved.id,
        action: dto.id
          ? CmsRevisionAction.DRAFT_SAVED
          : CmsRevisionAction.CREATED,
        versionNumber: saved.publishedVersion + 1,
        title: cleanTitle,
        snapshot: {
          title: cleanTitle,
          shortDescription: cleanShort,
          contentHtml: cleanHtml,
          authorName: cleanAuthor,
          tags: cleanTags,
        },
        actorId,
        actorName,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.blog.draft_saved',
      targetEntity: 'CmsBlogPost',
      targetRecordId: saved.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { slug: saved.slug, title: cleanTitle },
    });

    return saved;
  }

  async publishBlog(id: string, actorId: string, correlationId?: string) {
    const existing = await this.prisma.cmsBlogPost.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new AppException('Blog post not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const title = existing.draftTitle ?? existing.publishedTitle;
    const html = existing.draftContentHtml ?? existing.publishedContentHtml;
    if (!title?.trim() || !html?.trim()) {
      throw new AppException(
        'Blog title and content are required before publishing.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    const actorName = await this.getActorName(actorId);
    const nextVersion = existing.publishedVersion + 1;
    const imagesToPublish =
      existing.draftImages.length > 0
        ? existing.draftImages
        : existing.draftFeaturedImageUrl
          ? [existing.draftFeaturedImageUrl]
          : existing.publishedImages;

    const published = await this.prisma.cmsBlogPost.update({
      where: { id: existing.id },
      data: {
        isPublished: true,
        hasDraft: false,
        publishedVersion: nextVersion,
        publishedTitle: title,
        publishedShortDescription:
          existing.draftShortDescription ?? existing.publishedShortDescription,
        publishedContentHtml: html,
        publishedFeaturedImageUrl:
          imagesToPublish[0] ??
          existing.draftFeaturedImageUrl ??
          existing.publishedFeaturedImageUrl,
        publishedImages: imagesToPublish,
        publishedAuthorName:
          existing.draftAuthorName ?? existing.publishedAuthorName,
        publishedCategoryId:
          existing.draftCategoryId ?? existing.publishedCategoryId,
        publishedTags:
          existing.draftTags.length > 0
            ? existing.draftTags
            : existing.publishedTags,
        publishedSeoTitle: existing.draftSeoTitle ?? existing.publishedSeoTitle,
        publishedSeoDescription:
          existing.draftSeoDescription ?? existing.publishedSeoDescription,
        publishedAt: existing.publishedAt ?? new Date(),
        publishedById: actorId,
        lastModifiedById: actorId,
        lastModifiedByName: actorName,
      },
      include: {
        publishedCategory: { select: { id: true, name: true, slug: true } },
      },
    });

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'BLOG',
        entityId: published.id,
        blogPostId: published.id,
        action: CmsRevisionAction.PUBLISHED,
        versionNumber: nextVersion,
        title,
        snapshot: { title, contentHtml: html },
        actorId,
        actorName,
      },
    });

    await this.invalidatePublicCache([
      `cms:blog:${published.slug}`,
      'cms:sitemap',
    ]);

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.blog.published',
      targetEntity: 'CmsBlogPost',
      targetRecordId: published.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { slug: published.slug, version: nextVersion },
    });

    return published;
  }

  async unpublishBlog(id: string, actorId: string, correlationId?: string) {
    const existing = await this.prisma.cmsBlogPost.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new AppException('Blog post not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const actorName = await this.getActorName(actorId);
    const updated = await this.prisma.cmsBlogPost.update({
      where: { id },
      data: {
        isPublished: false,
        hasDraft: true,
        lastModifiedById: actorId,
        lastModifiedByName: actorName,
      },
    });

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'BLOG',
        entityId: updated.id,
        blogPostId: updated.id,
        action: CmsRevisionAction.UNPUBLISHED,
        versionNumber: updated.publishedVersion,
        title: updated.draftTitle ?? updated.publishedTitle,
        snapshot: {},
        actorId,
        actorName,
      },
    });

    await this.invalidatePublicCache([
      `cms:blog:${updated.slug}`,
      'cms:sitemap',
    ]);

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.blog.unpublished',
      targetEntity: 'CmsBlogPost',
      targetRecordId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { slug: updated.slug },
    });

    return updated;
  }

  async deleteBlog(id: string, actorId: string, correlationId?: string) {
    const existing = await this.prisma.cmsBlogPost.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new AppException('Blog post not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const actorName = await this.getActorName(actorId);
    const deleted = await this.prisma.cmsBlogPost.update({
      where: { id },
      data: {
        isPublished: false,
        deletedAt: new Date(),
        lastModifiedById: actorId,
        lastModifiedByName: actorName,
      },
    });

    await this.prisma.cmsRevision.create({
      data: {
        entityType: 'BLOG',
        entityId: deleted.id,
        blogPostId: deleted.id,
        action: CmsRevisionAction.DELETED,
        versionNumber: deleted.publishedVersion,
        title: existing.draftTitle ?? existing.publishedTitle,
        snapshot: {},
        actorId,
        actorName,
      },
    });

    await this.invalidatePublicCache([
      `cms:blog:${deleted.slug}`,
      'cms:sitemap',
    ]);

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.blog.deleted',
      targetEntity: 'CmsBlogPost',
      targetRecordId: deleted.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { slug: deleted.slug },
    });

    return { deleted: true, id: deleted.id };
  }

  // =========================================================================
  // FAQ MANAGEMENT
  // =========================================================================

  async listAdminFaqs() {
    return this.prisma.cmsFaq.findMany({
      where: { deletedAt: null },
      orderBy: [{ draftDisplayOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async saveFaqDraft(
    dto: SaveFaqDraftDto,
    actorId: string,
    correlationId?: string,
  ) {
    const actorName = await this.getActorName(actorId);
    const cleanQuestion = sanitizePlainText(dto.question);
    const cleanAnswerHtml = sanitizeCmsHtml(dto.answerHtml);
    const cleanCategory = sanitizePlainText(dto.category);

    let saved;
    if (dto.id) {
      const existing = await this.prisma.cmsFaq.findFirst({
        where: { id: dto.id, deletedAt: null },
      });
      if (!existing) {
        throw new AppException('FAQ not found.', {
          statusCode: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
        });
      }
      saved = await this.prisma.cmsFaq.update({
        where: { id: existing.id },
        data: {
          hasDraft: true,
          draftQuestion: cleanQuestion,
          draftAnswerHtml: cleanAnswerHtml,
          draftCategory: cleanCategory,
          draftDisplayOrder:
            dto.displayOrder ?? existing.draftDisplayOrder ?? 0,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    } else {
      const maxOrder = await this.prisma.cmsFaq.aggregate({
        where: { deletedAt: null },
        _max: { draftDisplayOrder: true },
      });
      saved = await this.prisma.cmsFaq.create({
        data: {
          hasDraft: true,
          draftQuestion: cleanQuestion,
          draftAnswerHtml: cleanAnswerHtml,
          draftCategory: cleanCategory,
          draftDisplayOrder:
            dto.displayOrder ?? (maxOrder._max.draftDisplayOrder ?? 0) + 1,
          isPublished: false,
          lastModifiedById: actorId,
          lastModifiedByName: actorName,
        },
      });
    }

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.faq.draft_saved',
      targetEntity: 'CmsFaq',
      targetRecordId: saved.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { category: cleanCategory },
    });

    return saved;
  }

  async publishFaq(id: string, actorId: string, correlationId?: string) {
    const existing = await this.prisma.cmsFaq.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new AppException('FAQ not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const question = existing.draftQuestion ?? existing.publishedQuestion;
    const answerHtml = existing.draftAnswerHtml ?? existing.publishedAnswerHtml;
    const category =
      existing.draftCategory ?? existing.publishedCategory ?? 'General';
    if (!question?.trim() || !answerHtml?.trim()) {
      throw new AppException('Question and answer are required to publish.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const actorName = await this.getActorName(actorId);
    const updated = await this.prisma.cmsFaq.update({
      where: { id },
      data: {
        isPublished: true,
        hasDraft: false,
        publishedVersion: existing.publishedVersion + 1,
        publishedQuestion: question,
        publishedAnswerHtml: answerHtml,
        publishedCategory: category,
        publishedDisplayOrder: existing.draftDisplayOrder,
        publishedAt: existing.publishedAt ?? new Date(),
        publishedById: actorId,
        lastModifiedById: actorId,
        lastModifiedByName: actorName,
      },
    });

    await this.invalidatePublicCache(['cms:faqs', 'cms:sitemap']);

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.faq.published',
      targetEntity: 'CmsFaq',
      targetRecordId: updated.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return updated;
  }

  async reorderFaqs(
    orderedIds: string[],
    actorId: string,
    correlationId?: string,
  ) {
    await Promise.all(
      orderedIds.map((id, idx) =>
        this.prisma.cmsFaq.updateMany({
          where: { id, deletedAt: null },
          data: {
            draftDisplayOrder: idx + 1,
            publishedDisplayOrder: idx + 1,
          },
        }),
      ),
    );

    await this.invalidatePublicCache(['cms:faqs']);
    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.faq.reordered',
      targetEntity: 'CmsFaq',
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { count: orderedIds.length },
    });

    return { reordered: true };
  }

  async deleteFaq(id: string, actorId: string, correlationId?: string) {
    const existing = await this.prisma.cmsFaq.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new AppException('FAQ not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const actorName = await this.getActorName(actorId);
    await this.prisma.cmsFaq.update({
      where: { id },
      data: {
        isPublished: false,
        deletedAt: new Date(),
        lastModifiedById: actorId,
        lastModifiedByName: actorName,
      },
    });

    await this.invalidatePublicCache(['cms:faqs']);
    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.faq.deleted',
      targetEntity: 'CmsFaq',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
    });

    return { deleted: true, id };
  }

  // =========================================================================
  // CONTACT ENQUIRIES
  // =========================================================================

  async listAdminEnquiries(status?: CmsEnquiryStatus, search?: string) {
    const where: Prisma.CmsContactEnquiryWhereInput = {};
    if (status) where.status = status;
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { subject: { contains: q, mode: 'insensitive' } },
      ];
    }

    return this.prisma.cmsContactEnquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async updateEnquiryStatus(
    id: string,
    dto: UpdateEnquiryStatusDto,
    actorId: string,
    correlationId?: string,
  ) {
    const existing = await this.prisma.cmsContactEnquiry.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new AppException('Contact enquiry not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const updated = await this.prisma.cmsContactEnquiry.update({
      where: { id },
      data: {
        status: dto.status,
        adminNotes:
          dto.adminNotes !== undefined
            ? sanitizePlainText(dto.adminNotes)
            : existing.adminNotes,
        resolvedAt:
          dto.status === CmsEnquiryStatus.RESOLVED ? new Date() : null,
        resolvedById: dto.status === CmsEnquiryStatus.RESOLVED ? actorId : null,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.enquiry.updated',
      targetEntity: 'CmsContactEnquiry',
      targetRecordId: id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { status: dto.status },
    });

    return updated;
  }

  // =========================================================================
  // MEDIA UPLOAD & SERVING
  // =========================================================================

  async uploadMedia(
    file: {
      mimetype: string;
      size: number;
      buffer: Buffer;
      originalname: string;
    },
    actorId: string,
    correlationId?: string,
  ) {
    if (!file) {
      throw new AppException('Image file is required.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    const ext = ALLOWED_IMAGE_MIMES.get(file.mimetype.toLowerCase());
    if (!ext) {
      throw new AppException(
        'Only PNG, JPEG, WebP, and GIF images are allowed.',
        {
          statusCode: HttpStatus.BAD_REQUEST,
          code: ErrorCode.BAD_REQUEST,
        },
      );
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new AppException('Image must be 5 MB or smaller.', {
        statusCode: HttpStatus.BAD_REQUEST,
        code: ErrorCode.BAD_REQUEST,
      });
    }

    await fs.mkdir(this.uploadDir, { recursive: true });
    const id = randomUUID();
    const safeFilename = `${id}${ext}`;
    const storagePath = path.join(this.uploadDir, safeFilename);
    await fs.writeFile(storagePath, file.buffer);

    const publicUrl = `/api/v1/public/cms/media/${id}`;
    const asset = await this.prisma.cmsMediaAsset.create({
      data: {
        id,
        fileName:
          sanitizePlainText(file.originalname).slice(0, 255) || safeFilename,
        mimeType: file.mimetype.toLowerCase(),
        sizeBytes: file.size,
        storagePath,
        publicUrl,
        uploadedById: actorId,
      },
    });

    await this.auditLogsService.recordAudit({
      actorId,
      action: 'admin.cms.media.uploaded',
      targetEntity: 'CmsMediaAsset',
      targetRecordId: asset.id,
      outcome: AuditOutcome.SUCCESS,
      correlationId,
      metadata: { mimeType: asset.mimeType, sizeBytes: asset.sizeBytes },
    });

    return asset;
  }

  async serveMedia(id: string, res: Response) {
    const asset = await this.prisma.cmsMediaAsset.findUnique({ where: { id } });
    if (!asset) {
      throw new AppException('Media not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    const data = await fs.readFile(asset.storagePath);
    res.send(data);
  }

  // =========================================================================
  // PUBLIC READ-ONLY ENDPOINTS (PUBLISHED & NON-DELETED ONLY)
  // =========================================================================

  async getPublicPageBySlug(slug: string) {
    const category = CATEGORY_BY_SLUG[slug.toLowerCase()];
    if (!category) {
      throw new AppException('Content page not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    const page = await this.prisma.cmsPage.findFirst({
      where: {
        category,
        isPublished: true,
        deletedAt: null,
      },
      select: {
        id: true,
        category: true,
        slug: true,
        publishedVersion: true,
        publishedTitle: true,
        publishedHeading: true,
        publishedContentHtml: true,
        publishedStructuredData: true,
        publishedEffectiveDate: true,
        publishedSeoTitle: true,
        publishedSeoDescription: true,
        publishedAt: true,
        updatedAt: true,
      },
    });

    if (!page) {
      throw new AppException('This page has not been published yet.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      id: page.id,
      category: page.category,
      slug: page.slug,
      version: page.publishedVersion,
      title: page.publishedTitle,
      heading: page.publishedHeading,
      contentHtml: page.publishedContentHtml ?? '',
      structuredData: page.publishedStructuredData,
      effectiveDate: page.publishedEffectiveDate,
      seoTitle: page.publishedSeoTitle,
      seoDescription: page.publishedSeoDescription,
      publishedAt: page.publishedAt,
      updatedAt: page.updatedAt,
    };
  }

  async listPublicBlogs(categorySlug?: string, search?: string) {
    const where: Prisma.CmsBlogPostWhereInput = {
      isPublished: true,
      deletedAt: null,
    };
    if (categorySlug?.trim()) {
      where.publishedCategory = { slug: categorySlug.trim() };
    }
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { publishedTitle: { contains: q, mode: 'insensitive' } },
        { publishedShortDescription: { contains: q, mode: 'insensitive' } },
        { publishedTags: { has: q } },
      ];
    }

    const [posts, categories] = await Promise.all([
      this.prisma.cmsBlogPost.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        select: {
          id: true,
          slug: true,
          publishedTitle: true,
          publishedShortDescription: true,
          publishedFeaturedImageUrl: true,
          publishedImages: true,
          publishedAuthorName: true,
          publishedTags: true,
          publishedAt: true,
          publishedCategory: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.cmsBlogCategory.findMany({
        where: { isActive: true },
        orderBy: { name: 'asc' },
        select: { id: true, name: true, slug: true },
      }),
    ]);

    return {
      posts: posts.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.publishedTitle,
        shortDescription: p.publishedShortDescription,
        featuredImageUrl: p.publishedFeaturedImageUrl,
        images:
          p.publishedImages.length > 0
            ? p.publishedImages
            : p.publishedFeaturedImageUrl
              ? [p.publishedFeaturedImageUrl]
              : [],
        authorName: p.publishedAuthorName,
        tags: p.publishedTags,
        publishedAt: p.publishedAt,
        category: p.publishedCategory,
      })),
      categories,
    };
  }

  async getPublicBlogBySlug(slug: string) {
    const p = await this.prisma.cmsBlogPost.findFirst({
      where: {
        slug,
        isPublished: true,
        deletedAt: null,
      },
      select: {
        id: true,
        slug: true,
        publishedTitle: true,
        publishedShortDescription: true,
        publishedContentHtml: true,
        publishedFeaturedImageUrl: true,
        publishedImages: true,
        publishedAuthorName: true,
        publishedTags: true,
        publishedSeoTitle: true,
        publishedSeoDescription: true,
        publishedAt: true,
        updatedAt: true,
        publishedCategory: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!p) {
      throw new AppException('Blog post not found.', {
        statusCode: HttpStatus.NOT_FOUND,
        code: ErrorCode.NOT_FOUND,
      });
    }

    return {
      id: p.id,
      slug: p.slug,
      title: p.publishedTitle,
      shortDescription: p.publishedShortDescription,
      contentHtml: p.publishedContentHtml ?? '',
      featuredImageUrl: p.publishedFeaturedImageUrl,
      images:
        p.publishedImages.length > 0
          ? p.publishedImages
          : p.publishedFeaturedImageUrl
            ? [p.publishedFeaturedImageUrl]
            : [],
      authorName: p.publishedAuthorName,
      tags: p.publishedTags,
      seoTitle: p.publishedSeoTitle,
      seoDescription: p.publishedSeoDescription,
      publishedAt: p.publishedAt,
      updatedAt: p.updatedAt,
      category: p.publishedCategory,
    };
  }

  async listPublicFaqs(category?: string, search?: string) {
    const where: Prisma.CmsFaqWhereInput = {
      isPublished: true,
      deletedAt: null,
    };
    if (category?.trim()) {
      where.publishedCategory = category.trim();
    }
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { publishedQuestion: { contains: q, mode: 'insensitive' } },
        { publishedAnswerHtml: { contains: q, mode: 'insensitive' } },
      ];
    }

    const faqs = await this.prisma.cmsFaq.findMany({
      where,
      orderBy: [{ publishedDisplayOrder: 'asc' }, { createdAt: 'asc' }],
      select: {
        id: true,
        publishedQuestion: true,
        publishedAnswerHtml: true,
        publishedCategory: true,
        publishedDisplayOrder: true,
        publishedAt: true,
      },
    });

    return faqs.map((f) => ({
      id: f.id,
      question: f.publishedQuestion ?? '',
      answerHtml: f.publishedAnswerHtml ?? '',
      category: f.publishedCategory ?? 'General',
      displayOrder: f.publishedDisplayOrder,
      publishedAt: f.publishedAt,
    }));
  }

  async submitPublicEnquiry(
    dto: SubmitContactEnquiryDto,
    ipAddress?: string,
    userAgent?: string,
  ) {
    // Honeypot check: silently accept without storing if bot filled hidden field
    if (dto.website?.trim()) {
      return { submitted: true };
    }

    const cleanName = sanitizePlainText(dto.fullName);
    const cleanEmail = sanitizePlainText(dto.email).toLowerCase();
    const cleanMobile = sanitizePlainText(dto.mobileNumber);
    const cleanSubject = sanitizePlainText(dto.subject);
    const cleanMessage = sanitizePlainText(dto.message);

    const created = await this.prisma.cmsContactEnquiry.create({
      data: {
        fullName: cleanName,
        email: cleanEmail,
        mobileNumber: cleanMobile,
        subject: cleanSubject,
        message: cleanMessage,
        status: CmsEnquiryStatus.NEW,
        ipAddress: ipAddress?.slice(0, 64) ?? null,
        userAgent: userAgent?.slice(0, 512) ?? null,
      },
      select: {
        id: true,
        status: true,
        createdAt: true,
      },
    });

    await this.dispatchContactEnquiryEmails({
      enquiryId: created.id,
      fullName: cleanName,
      email: cleanEmail,
      mobileNumber: cleanMobile,
      subject: cleanSubject,
      message: cleanMessage,
    });

    return {
      submitted: true,
      enquiryId: created.id,
      status: created.status,
      createdAt: created.createdAt,
    };
  }

  private async dispatchContactEnquiryEmails(params: {
    enquiryId: string;
    fullName: string;
    email: string;
    mobileNumber: string;
    subject: string;
    message: string;
  }) {
    if (!this.mailService) return;

    const safeName = escapeHtml(params.fullName);
    const safeEmail = escapeHtml(params.email);
    const safeMobile = escapeHtml(params.mobileNumber);
    const safeSubject = escapeHtml(params.subject);
    const safeMessage = escapeHtml(params.message).replace(/\n/g, '<br />');

    try {
      // 1. Confirmation email to the user who submitted the form
      await this.mailService.enqueueEmail(
        {
          to: params.email,
          subject: `We received your enquiry: ${params.subject} — EducareUs`,
          template: 'CONTACT_ENQUIRY_USER',
          textBody: [
            `Hi ${params.fullName},`,
            '',
            'Thank you for contacting EducareUs. We have received your enquiry and our team will respond shortly.',
            '',
            `Reference ID: ${params.enquiryId}`,
            `Subject: ${params.subject}`,
            `Message: ${params.message}`,
            '',
            'Regards,',
            'EducareUs Support Team',
          ].join('\n'),
          htmlBody: `<p>Hi ${safeName},</p><p>Thank you for contacting <strong>EducareUs</strong>. We have received your enquiry and our team will respond shortly.</p><p><strong>Reference ID:</strong> ${params.enquiryId}<br/><strong>Subject:</strong> ${safeSubject}</p><p><strong>Your Message:</strong><br/>${safeMessage}</p><p>Regards,<br/>EducareUs Support Team</p>`,
        },
        `cms-enquiry-user-${params.enquiryId}`,
      );

      // 2. Notification email(s) to Admin / Support email(s)
      const [contactPage, adminUsers] = await Promise.all([
        this.prisma.cmsPage.findFirst({
          where: { category: CmsPageCategory.CONTACT_US, deletedAt: null },
          select: {
            publishedStructuredData: true,
            draftStructuredData: true,
          },
        }),
        this.prisma.user.findMany({
          where: {
            deletedAt: null,
            accountStatus: 'ACTIVE',
            email: { not: null },
            role: { code: 'ADMIN' },
          },
          select: { email: true },
          take: 10,
        }),
      ]);

      const adminEmails = new Set<string>();
      const sd = (contactPage?.publishedStructuredData ??
        contactPage?.draftStructuredData ??
        {}) as Record<string, unknown>;
      if (
        typeof sd.supportEmail === 'string' &&
        sd.supportEmail.includes('@')
      ) {
        adminEmails.add(sd.supportEmail.trim().toLowerCase());
      }
      for (const u of adminUsers) {
        if (u.email) adminEmails.add(u.email.trim().toLowerCase());
      }

      for (const adminEmail of adminEmails) {
        await this.mailService.enqueueEmail(
          {
            to: adminEmail,
            subject: `[EducareUs Contact] New Enquiry: ${params.subject}`,
            template: 'CONTACT_ENQUIRY_ADMIN',
            textBody: [
              'A new contact enquiry has been submitted on EducareUs.',
              '',
              `Reference ID: ${params.enquiryId}`,
              `Name: ${params.fullName}`,
              `Email: ${params.email}`,
              `Mobile: ${params.mobileNumber}`,
              `Subject: ${params.subject}`,
              `Message: ${params.message}`,
            ].join('\n'),
            htmlBody: `<h3>New Contact Enquiry</h3><p><strong>Reference ID:</strong> ${params.enquiryId}<br/><strong>Name:</strong> ${safeName}<br/><strong>Email:</strong> ${safeEmail}<br/><strong>Mobile:</strong> ${safeMobile}<br/><strong>Subject:</strong> ${safeSubject}</p><p><strong>Message:</strong><br/>${safeMessage}</p>`,
          },
          `cms-enquiry-admin-${params.enquiryId}-${adminEmail}`,
        );
      }
    } catch (err) {
      this.logger.warn(
        `Failed to enqueue contact enquiry emails for ${params.enquiryId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async getPublicSitemapData() {
    const [pages, blogs, faqCount] = await Promise.all([
      this.prisma.cmsPage.findMany({
        where: { isPublished: true, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      this.prisma.cmsBlogPost.findMany({
        where: { isPublished: true, deletedAt: null },
        select: { slug: true, updatedAt: true },
      }),
      this.prisma.cmsFaq.count({
        where: { isPublished: true, deletedAt: null },
      }),
    ]);

    return {
      pages,
      blogs,
      hasPublishedFaqs: faqCount > 0,
    };
  }
}
