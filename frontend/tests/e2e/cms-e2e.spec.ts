import { expect, test } from '@playwright/test';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000/api/v1';
const ARTIFACT_DIR =
  'C:/Users/user/.gemini/antigravity/brain/9316b521-ea48-4c70-8357-4d120f38b46c';

test.describe('Dynamic CMS End-to-End Verification', () => {
  test('Information dropdown, all 7 public routes, contact form, sitemap, and mobile responsiveness', async ({
    page,
    request,
  }) => {
    const serverErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Unauthorized admin API check
    const unauthRes = await request.get(`${API_BASE}/admin/cms/overview`);
    expect(unauthRes.status()).toBe(401);

    // 2. Homepage & Information dropdown (Desktop)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const infoBtn = page.getByRole('button', { name: 'Information', exact: true });
    await expect(infoBtn).toBeVisible();
    await infoBtn.click();

    const expectedLinks = [
      'About Us',
      'Blogs',
      'FAQs',
      'Contact Us',
      'Terms & Conditions',
      'Privacy Policy',
      'Refund & Cancellation Policy',
    ];
    for (const label of expectedLinks) {
      await expect(page.getByRole('menuitem', { name: label })).toBeVisible();
    }
    await page.screenshot({
      path: `${ARTIFACT_DIR}/cms-homepage-dropdown.png`,
    });

    // 3. Navigate to all 7 public routes
    const routes = [
      '/about-us',
      '/blogs',
      '/faqs',
      '/contact-us',
      '/terms-and-conditions',
      '/privacy-policy',
      '/refund-cancellation-policy',
    ];
    for (const r of routes) {
      await page.goto(r, { waitUntil: 'networkidle' });
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    // 4. Submit Contact Enquiry on /contact-us
    await page.goto('/contact-us', { waitUntil: 'networkidle' });
    await page.getByLabel(/Full Name/i).fill('Playwright QA Student');
    await page.getByLabel(/Email Address/i).fill('qa.cms@educareus.in');
    await page.getByLabel(/Mobile Number/i).fill('9876543210');
    await page.getByLabel(/Subject/i).fill('Admission Enquiry');
    await page
      .locator('textarea')
      .fill('Testing the public contact enquiry form submission.');
    await page.getByRole('button', { name: /Submit Enquiry/i }).click();
    await expect(
      page.getByText(/Thank you for contacting us/i),
    ).toBeVisible({ timeout: 10000 });
    await page.screenshot({ path: `${ARTIFACT_DIR}/cms-contact-submitted.png` });

    // 5. Mobile viewport (390x844) Information dropdown & responsiveness
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'Information', exact: true }).click();
    await expect(
      page.getByRole('link', { name: 'Refund & Cancellation Policy' }).first(),
    ).toBeVisible();
    const mobileOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBe(false);
    await page.screenshot({ path: `${ARTIFACT_DIR}/cms-mobile-menu.png` });

    // 6. Dynamic Sitemap check
    const sitemapRes = await request.get('http://127.0.0.1:3000/sitemap.xml');
    expect(sitemapRes.status()).toBe(200);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain('<urlset');

    expect(serverErrors).toEqual([]);
  });
});
