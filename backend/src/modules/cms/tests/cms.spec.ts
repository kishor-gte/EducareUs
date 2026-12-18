import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../../common';
import { CmsPageCategory } from '../../../generated/prisma/client';
import { sanitizeCmsHtml, sanitizePlainText } from '../cms-sanitizer.util';
import { CmsService } from '../cms.service';

describe('CMS Sanitizer & Service', () => {
  describe('sanitizeCmsHtml', () => {
    it('strips script tags, event handlers, and javascript: URLs', () => {
      const dirty =
        '<h2>Hello</h2><script>alert("xss")</script><p onclick="steal()">Safe <a href="javascript:alert(1)">bad</a> <a href="https://educareus.in">good</a></p><img src="x" onerror="alert(1)" />';
      const clean = sanitizeCmsHtml(dirty);
      expect(clean).not.toContain('<script>');
      expect(clean).not.toContain('onclick');
      expect(clean).not.toContain('onerror');
      expect(clean).not.toContain('javascript:');
      expect(clean).toContain('<h2>Hello</h2>');
      expect(clean).toContain('rel="noopener noreferrer"');
    });

    it('preserves safe formatting tags, tables, lists, and text-align', () => {
      const html =
        '<p style="text-align:center"><strong>Bold</strong> <em>Italic</em> <u>Underline</u></p><ul><li>Item</li></ul><table><thead><tr><th>Col</th></tr></thead><tbody><tr><td>Val</td></tr></tbody></table>';
      const clean = sanitizeCmsHtml(html);
      expect(clean).toContain('<strong>Bold</strong>');
      expect(clean).toContain('<u>Underline</u>');
      expect(clean).toContain('<table>');
      expect(clean).toContain('text-align:center');
    });

    it('strips all tags in sanitizePlainText', () => {
      expect(sanitizePlainText('<b>Title</b><script>1</script>')).toBe('Title');
    });
  });

  describe('CmsService draft and publish lifecycle', () => {
    const createMockPrisma = () => ({
      user: {
        findUnique: jest.fn().mockResolvedValue({
          email: 'admin@educareus.in',
          adminProfile: { displayName: 'Super Admin' },
        }),
        findMany: jest
          .fn()
          .mockResolvedValue([{ email: 'admin@educareus.in' }]),
      },
      cmsPage: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        create: jest.fn(),
        update: jest.fn(),
      },
      cmsRevision: {
        create: jest.fn().mockResolvedValue({ id: 'rev-1' }),
      },
      cmsContactEnquiry: {
        create: jest.fn().mockResolvedValue({
          id: 'enq-1',
          status: 'NEW',
          createdAt: new Date(),
        }),
        count: jest.fn().mockResolvedValue(0),
      },
      cmsBlogPost: {
        findMany: jest.fn().mockResolvedValue([]),
      },
      cmsFaq: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    });

    const mockAudit = {
      recordAudit: jest.fn().mockResolvedValue(undefined),
    };

    const mockRedis = {
      del: jest.fn().mockResolvedValue(1),
    };

    it('saves draft without overwriting published fields', async () => {
      const prisma = createMockPrisma();
      prisma.cmsPage.findUnique.mockResolvedValue({
        id: 'page-1',
        category: CmsPageCategory.PRIVACY_POLICY,
        slug: 'privacy-policy',
        isPublished: true,
        publishedVersion: 1,
        publishedTitle: 'Live Privacy Policy v1',
        publishedContentHtml: '<p>Live v1</p>',
      });
      prisma.cmsPage.update.mockImplementation(
        ({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({
            id: 'page-1',
            publishedVersion: 1,
            ...data,
          }),
      );

      const service = new CmsService(
        prisma as never,
        mockAudit as never,
        mockRedis as never,
      );

      await service.savePageDraft(
        CmsPageCategory.PRIVACY_POLICY,
        {
          title: 'Draft Privacy Policy v2',
          contentHtml: '<p>Draft v2</p><script>alert(1)</script>',
        },
        'admin-1',
      );

      const updateCalls = prisma.cmsPage.update.mock.calls as Array<
        Array<{ data: Record<string, unknown> }>
      >;
      const updateArg = updateCalls[0][0].data;
      expect(updateArg.hasDraft).toBe(true);
      expect(updateArg.draftTitle).toBe('Draft Privacy Policy v2');
      expect(updateArg.draftContentHtml).toBe('<p>Draft v2</p>');
      expect(updateArg.publishedTitle).toBeUndefined();
      expect(updateArg.publishedContentHtml).toBeUndefined();
    });

    it('publishes draft, increments version, and invalidates Redis cache', async () => {
      const prisma = createMockPrisma();
      prisma.cmsPage.findUnique.mockResolvedValue({
        id: 'page-1',
        category: CmsPageCategory.PRIVACY_POLICY,
        slug: 'privacy-policy',
        isPublished: false,
        publishedVersion: 0,
        draftTitle: 'Privacy Policy',
        draftHeading: 'Privacy Policy',
        draftContentHtml: '<p>Published body</p>',
        draftStructuredData: null,
        draftEffectiveDate: null,
        draftSeoTitle: 'Privacy SEO',
        draftSeoDescription: 'Privacy Desc',
        deletedAt: null,
      });
      prisma.cmsPage.update.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'page-1',
          slug: 'privacy-policy',
          ...data,
        }),
      );

      const service = new CmsService(
        prisma as never,
        mockAudit as never,
        mockRedis as never,
      );

      const res = await service.publishPage(
        CmsPageCategory.PRIVACY_POLICY,
        'admin-1',
      );

      expect(res.isPublished).toBe(true);
      expect(res.hasDraft).toBe(false);
      expect(res.publishedVersion).toBe(1);
      expect(mockRedis.del).toHaveBeenCalledWith(
        'cms',
        'cms:page:privacy-policy',
      );
      expect(mockRedis.del).toHaveBeenCalledWith('cms', 'cms:sitemap');
    });

    it('throws 404 when public page is not published or deleted', async () => {
      const prisma = createMockPrisma();
      prisma.cmsPage.findFirst.mockResolvedValue(null);

      const service = new CmsService(
        prisma as never,
        mockAudit as never,
        mockRedis as never,
      );

      await expect(
        service.getPublicPageBySlug('privacy-policy'),
      ).rejects.toThrow(AppException);
      try {
        await service.getPublicPageBySlug('privacy-policy');
      } catch (err) {
        expect((err as AppException).getStatus()).toBe(HttpStatus.NOT_FOUND);
      }
    });

    it('silently drops honeypot spam submissions', async () => {
      const prisma = createMockPrisma();
      const service = new CmsService(
        prisma as never,
        mockAudit as never,
        mockRedis as never,
      );

      const res = await service.submitPublicEnquiry({
        fullName: 'Bot User',
        email: 'bot@example.com',
        mobileNumber: '9999999999',
        subject: 'Spam',
        message: 'This is automated spam message.',
        website: 'http://spam.example.com',
      });

      expect(res).toEqual({ submitted: true });
      expect(prisma.cmsContactEnquiry.create).not.toHaveBeenCalled();
    });

    it('sends confirmation email to user and notification email to admin on enquiry submission', async () => {
      const prisma = createMockPrisma();
      prisma.cmsPage.findFirst.mockResolvedValue({
        publishedStructuredData: { supportEmail: 'support@educareus.in' },
        draftStructuredData: null,
      });
      const mockMail = {
        enqueueEmail: jest.fn().mockResolvedValue({ jobId: 'job-1' }),
      };

      const service = new CmsService(
        prisma as never,
        mockAudit as never,
        mockRedis as never,
        mockMail as never,
      );

      const res = await service.submitPublicEnquiry({
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        mobileNumber: '9876543210',
        subject: 'Counselling Question',
        message: 'Need help with NEET counselling rounds.',
      });

      expect(res.submitted).toBe(true);
      expect(mockMail.enqueueEmail).toHaveBeenCalledTimes(3);
      expect(mockMail.enqueueEmail).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          to: 'aarav@example.com',
          template: 'CONTACT_ENQUIRY_USER',
        }),
        'cms-enquiry-user-enq-1',
      );
      expect(mockMail.enqueueEmail).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          to: 'support@educareus.in',
          template: 'CONTACT_ENQUIRY_ADMIN',
        }),
        'cms-enquiry-admin-enq-1-support@educareus.in',
      );
      expect(mockMail.enqueueEmail).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({
          to: 'admin@educareus.in',
          template: 'CONTACT_ENQUIRY_ADMIN',
        }),
        'cms-enquiry-admin-enq-1-admin@educareus.in',
      );
    });
  });
});
