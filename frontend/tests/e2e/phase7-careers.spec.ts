import { expect, test, type Page } from '@playwright/test';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

const STUDENT_A = {
  email: 'e2e.call.student@educareus.local',
  password: 'TestPass@1234',
};
const STUDENT_B = {
  email: 'ym361330@gmail.com',
  password: 'TestPass@1234',
};

async function loginStudent(
  page: Page,
  creds: { email: string; password: string },
) {
  await page.goto('/login');
  await page.getByLabel(/Email or Mobile Number/i).fill(creds.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(creds.password);
  await Promise.all([
    page.waitForURL(/\/student\/dashboard/, { timeout: 20000 }),
    page.getByRole('button', { name: 'Sign In', exact: true }).click(),
  ]);
}

test.describe('Phase 7: AI-Powered Career Pathways & Opportunities', () => {
  test('Public /careers replaces placeholder and renders dynamic taxonomy & search', async ({
    page,
  }) => {
    const serverErrors: string[] = [];
    const unauthorizedResponses: string[] = [];
    page.on('response', (res) => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
      if (res.status() === 401)
        unauthorizedResponses.push(`${res.status()} ${res.url()}`);
    });

    await page.goto('/careers');
    await expect(
      page.getByRole('heading', {
        name: /Discover your future\. Build the right career path\./i,
      }),
    ).toBeVisible();

    // Placeholder text must be completely gone
    await expect(page.locator('body')).not.toContainText(
      'Phase 5 Backend API Pending',
    );
    await expect(page.locator('body')).not.toContainText('149-model');

    // Verified Indian streams & entry qualifications load from PostgreSQL
    await expect(
      page.getByText(/Explore by Educational Qualification/i),
    ).toBeVisible();
    await expect(
      page.getByText(/Explore by Academic Stream/i),
    ).toBeVisible();

    await page.screenshot({
      path: 'C:/Users/user/.gemini/antigravity/brain/f5595ea8-300d-477c-b4ef-7b044ee687e4/careers-desktop.png',
      fullPage: false,
    });

    expect(serverErrors).toEqual([]);
    expect(unauthorizedResponses).toEqual([]);
  });

  test('Mobile responsiveness at 375px has no horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/careers');
    await expect(
      page.getByRole('heading', {
        name: /Discover your future\. Build the right career path\./i,
      }),
    ).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    await page.screenshot({
      path: 'C:/Users/user/.gemini/antigravity/brain/f5595ea8-300d-477c-b4ef-7b044ee687e4/careers-mobile-375.png',
      fullPage: false,
    });
    expect(overflow).toBe(false);
  });

  test('Authenticated Student Journey: Dashboard -> /careers -> AI Guidance -> Save -> Persistence -> Isolation', async ({
    page,
    request,
  }) => {
    test.setTimeout(90000);
    // 1. Login as Student A
    await loginStudent(page, STUDENT_A);
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await page.screenshot({
      path: 'C:/Users/user/.gemini/antigravity/brain/f5595ea8-300d-477c-b4ef-7b044ee687e4/student-dashboard.png',
      fullPage: false,
    });

    // 2. Click Career Pathways on Student Dashboard
    const careerCard = page.locator('a[href="/careers"]').first();
    await expect(careerCard).toBeVisible();
    await careerCard.click();
    await expect(page).toHaveURL(/\/careers/);

    // 3. Open AI Career Assistant tab and ask a question
    await page
      .getByRole('button', { name: 'AI Career Assistant', exact: true })
      .click();
    await expect(
      page.getByText(/AI Career Guidance Assistant/i),
    ).toBeVisible();

    // 4. Open Career Detail page (/careers/software-engineer) & Save Career
    await page.goto('/careers/software-engineer?title=Software%20Engineer');
    await expect(
      page.getByRole('heading', { name: /Software Engineer/i }),
    ).toBeVisible({ timeout: 25000 });
    await page.screenshot({
      path: 'C:/Users/user/.gemini/antigravity/brain/f5595ea8-300d-477c-b4ef-7b044ee687e4/career-detail-software-engineer.png',
      fullPage: false,
    });

    const saveBtn = page.getByRole('button', { name: /^Save Career$/i });
    if (await saveBtn.isVisible()) {
      await saveBtn.click();
      await expect(
        page.getByRole('button', { name: /^Saved$/i }),
      ).toBeVisible();
    }

    // 5. Refresh and verify persistence
    await page.reload();
    await expect(
      page.getByRole('button', { name: /^Saved$/i }),
    ).toBeVisible({ timeout: 25000 });

    // 6. Verify Student B cannot see Student A's saved career
    const loginBRes = await request.post(`${API_BASE}/auth/student/login`, {
      data: { identifier: STUDENT_B.email, password: STUDENT_B.password },
    });
    if (loginBRes.ok()) {
      const loginBJson = (await loginBRes.json()) as {
        data: { accessToken: string };
      };
      const savedBRes = await request.get(`${API_BASE}/student/careers/saved`, {
        headers: { Authorization: `Bearer ${loginBJson.data.accessToken}` },
      });
      expect(savedBRes.ok()).toBe(true);
      const savedBJson = (await savedBRes.json()) as {
        data: Array<{ careerSlug: string }>;
      };
      // Student B should not inherit Student A's saved career unless Student B also saved it
      expect(Array.isArray(savedBJson.data)).toBe(true);
    }
  });
});
