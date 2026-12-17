import { expect, test } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3010';

const VIEWPORTS = [
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
];

test.describe('AI College Predictor (/predictors)', () => {
  test.beforeEach(async ({ page }) => {
    if (BASE_URL.includes(':3010')) {
      await page.route('**/api/v1/**', async (route) => {
        if (route.request().method() === 'OPTIONS') {
          await route.fulfill({
            status: 204,
            headers: {
              'access-control-allow-origin': 'http://localhost:3010',
              'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
              'access-control-allow-headers': 'Content-Type,Authorization',
              'access-control-allow-credentials': 'true',
            },
          });
          return;
        }
        const reqUrl = route.request().url();
        const targetUrl = reqUrl.includes('localhost:4000')
          ? reqUrl.replace('http://localhost:4000', 'http://127.0.0.1:4010')
          : reqUrl.replace('http://localhost:3010', 'http://127.0.0.1:4010');
        const fwdHeaders: Record<string, string> = {};
        const reqHeaders = route.request().headers();
        if (reqHeaders['content-type']) {
          fwdHeaders['content-type'] = reqHeaders['content-type'];
        }
        if (reqHeaders['authorization']) {
          fwdHeaders['authorization'] = reqHeaders['authorization'];
        }
        const response = await page.request.fetch(targetUrl, {
          method: route.request().method(),
          headers: fwdHeaders,
          data: route.request().postDataBuffer() ?? undefined,
        });
        const headers = {
          'content-type':
            response.headers()['content-type'] || 'application/json',
          'access-control-allow-origin': 'http://localhost:3010',
          'access-control-allow-credentials': 'true',
        };
        await route.fulfill({
          status: response.status(),
          headers,
          body: await response.body(),
        });
      });
    }
  });

  for (const vp of VIEWPORTS) {
    test(`renders cleanly with zero overflow and console errors at ${vp.name}`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      const http500s: string[] = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('response', (res) => {
        if (res.status() >= 500) {
          http500s.push(`${res.status()} ${res.url()}`);
        }
      });

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`${BASE_URL}/predictors`, { waitUntil: 'networkidle' });

      await expect(page.locator('h1')).toContainText('AI College Predictor');
      await expect(
        page.getByText(
          'Discover colleges that match your scores, eligibility and admission preferences using the latest available admission data.',
        ),
      ).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasOverflow).toBe(false);

      // Verify all 16 supported programmes are selectable
      await expect(page.locator('select').first().locator('option')).toHaveCount(
        16,
      );

      expect(consoleErrors).toEqual([]);
      expect(http500s).toEqual([]);
    });
  }

  test('switches dynamic course filters and runs a live prediction job', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const http500s: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 500) http500s.push(`${res.status()} ${res.url()}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/predictors`, { waitUntil: 'networkidle' });

    const progSelect = page.locator('select').first();

    // Switch to BE / B.Tech -> verify JEE Main appears
    await progSelect.selectOption('BE_BTECH');
    await expect(page.locator('select').nth(2)).toContainText('JEE Main');

    // Switch to MCA -> verify Mathematics eligibility checkbox appears
    await progSelect.selectOption('MCA');
    await expect(
      page.getByText(/Studied Mathematics at 10\+2 or Graduation/i),
    ).toBeVisible();

    // Switch to MBA -> verify CAT & Work Experience appear
    await progSelect.selectOption('MBA');
    await expect(page.locator('select').nth(2)).toContainText('CAT');
    await expect(page.getByText(/Work Experience \(Months\)/i)).toBeVisible();

    // Switch to MBBS, enter NEET UG rank, and click Predict Colleges
    await progSelect.selectOption('MBBS');
    await page.getByPlaceholder('e.g. 14500').fill('1200');
    await page.getByRole('button', { name: /Predict Colleges/i }).click();

    await expect(page.getByText(/Prediction Summary/i)).toBeVisible({
      timeout: 25000,
    });

    expect(consoleErrors).toEqual([]);
    expect(http500s).toEqual([]);
  });
});
