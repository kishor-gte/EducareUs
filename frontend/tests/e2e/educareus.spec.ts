import { expect, test } from '@playwright/test';

test.describe('EducareUs Frontend E2E & Responsive Verification', () => {
  test('renders homepage without console errors, hydration issues, or horizontal overflow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (
        msg.type() === 'error' &&
        !msg.text().includes('status of 401 (Unauthorized)')
      ) {
        consoleErrors.push(msg.text());
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(
      page.getByRole('heading', {
        name: /Find the right education path for your future/i,
      }),
    ).toBeVisible();

    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(overflowDesktop).toBe(false);

    // Explore mega menu opens and closes on Escape
    await page.getByRole('button', { name: /Explore/i }).click();
    await expect(page.getByText('After Class 10').first()).toBeVisible();
    await page.keyboard.press('Escape');

    // Tablet 768px & Mobile 375px & 320px overflow check
    for (const width of [768, 375, 320]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(overflow).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
  });

  test('navigates public discovery templates with honest upcoming banners', async ({
    page,
  }) => {
    await page.goto('/colleges');
    await expect(
      page.getByRole('heading', {
        name: 'Colleges & Institutions',
        exact: true,
      }),
    ).toBeVisible();
    // Phase 1 directory is live: the legacy "backend pending" placeholder must be gone.
    await expect(page.getByLabel('Search institutions')).toBeVisible();
    await expect(page.getByText('Phase 5 Backend API Pending')).toHaveCount(0);

    await page.goto('/pathways/after-10th');
    await expect(
      page.getByRole('heading', { name: 'Pathways After Class 10', exact: true }),
    ).toBeVisible();
  });

  test('enforces unauthenticated route redirects and keeps browser storage clean', async ({
    page,
  }) => {
    await page.goto('/student/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/admin/dashboard');
    await expect(page).toHaveURL(/\/admin\/login/);

    const storageKeys = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    }));
    expect(storageKeys.local).toEqual([]);
    expect(storageKeys.session).toEqual([]);
  });

  test('validates student registration form inline without submitting invalid data', async ({
    page,
  }) => {
    await page.goto('/register');
    await page
      .getByRole('button', { name: /Create Account & Send OTP/i })
      .click();
    await expect(
      page.getByText('Full name must be at least 2 characters'),
    ).toBeVisible();
    await expect(
      page.getByText('Enter a valid 10-digit Indian mobile number'),
    ).toBeVisible();
  });
});
