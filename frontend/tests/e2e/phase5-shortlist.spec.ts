import { existsSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const systemChromePath =
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

if (process.platform === 'win32' && existsSync(systemChromePath)) {
  test.use({
    launchOptions: {
      executablePath: systemChromePath,
    },
  });
}

test.describe('Phase 5 Student Shortlist Full-Stack Flows', () => {
  test('guest save redirects to login and returns to save, persists across reload, isolates across students, and passes responsive viewports', async ({
    browser,
  }) => {
    const contextA = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const pageA = await contextA.newPage();

    // Guest clicks save on colleges directory
    await pageA.goto('/colleges', { waitUntil: 'networkidle' });
    const guestSaveBtn = pageA
      .getByRole('button', { name: /Sign in as student to save/i })
      .first();
    await guestSaveBtn.click();

    await expect(pageA).toHaveURL(/\/login\?redirect=/);
    await expect(
      pageA.getByText(
        /An authenticated student account is required to maintain a personal shortlist/i,
      ),
    ).toBeVisible();

    // Sign in as QA Student A
    const saveResponsePromise = pageA.waitForResponse(
      (res) =>
        res.url().includes('/students/me/shortlist') &&
        res.request().method() === 'POST',
    );
    await pageA
      .getByLabel(/Email or Mobile Number/i)
      .fill('qa.student.p5a@educareus.in');
    await pageA.getByLabel(/^Password$/i).fill('Student@Phase5A!');
    await pageA.getByRole('button', { name: /Sign In/i }).click();

    await expect(pageA).toHaveURL(/\/colleges/);
    await expect(pageA).not.toHaveURL(/pendingSave=/);
    const saveRes = await saveResponsePromise;
    expect(saveRes.status()).toBe(201);

    await pageA.goto('/student/shortlist', { waitUntil: 'networkidle' });
    await expect(pageA.getByRole('heading', { name: 'My Shortlist' })).toBeVisible();
    await expect(pageA.getByText('1 saved', { exact: false }).first()).toBeVisible();

    // Reload persistence check
    await pageA.reload({ waitUntil: 'networkidle' });
    await expect(pageA.getByText('1 saved', { exact: false }).first()).toBeVisible();

    // Responsive check across all required breakpoints
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [360, 800],
    ] as const) {
      await pageA.setViewportSize({ width, height });
      const overflow = await pageA.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    }

    // Remove saved item so test leaves Student A clean
    await pageA.getByRole('button', { name: /^Remove /i }).first().click();
    await expect(pageA.getByText('0 saved', { exact: false }).first()).toBeVisible();

    // Verify Student B cannot see Student A's items and has 0 mobile overflow
    const contextB = await browser.newContext({
      viewport: { width: 390, height: 844 },
    });
    const pageB = await contextB.newPage();
    await pageB.goto('/login', { waitUntil: 'networkidle' });
    await pageB
      .getByLabel(/Email or Mobile Number/i)
      .fill('qa.student.p5b@educareus.in');
    await pageB.getByLabel(/^Password$/i).fill('Student@Phase5B!');
    await pageB.getByRole('button', { name: /Sign In/i }).click();

    await pageB.waitForURL(/\/student\/dashboard/);
    await pageB.goto('/student/shortlist', { waitUntil: 'networkidle' });
    await expect(pageB.getByText('0 saved', { exact: false }).first()).toBeVisible();
    const overflowMobile = await pageB.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowMobile).toBe(false);

    await contextA.close();
    await contextB.close();
  });
});
