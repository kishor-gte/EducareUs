import { expect, test, type Page } from '@playwright/test';

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

const STUDENT_A = { email: 'qa.student.p6a@educareus.in', password: 'Student@Phase6A!' };
const STUDENT_B = { email: 'qa.student.p6b@educareus.in', password: 'Student@Phase6B!' };
const ADMIN_QA = { email: 'qa.admin.p6@educareus.in', password: 'Admin@Phase6QA!' };

interface ResolvedIds {
  inst: {
    alpha: string;
    beta: string;
    gamma: string;
    delta: string;
    draft: string;
  };
  uni: {
    alpha: string;
    beta: string;
    gamma: string;
    delta: string;
  };
  prog: {
    btech: string;
    llb: string;
    mba: string;
    mbbs: string;
  };
  off: {
    alpha: string;
    beta: string;
    gamma: string;
  };
}

let IDS: ResolvedIds;

function trackErrors(page: Page) {
  const consoleErrors: string[] = [];
  const serverErrors: string[] = [];
  const unauthenticatedProbes: string[] = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    // A guest page load always probes the session via POST /auth/refresh and
    // correctly receives 401. This is expected (not an app defect).
    if (res.status() === 401 && res.url().includes('/auth/refresh')) {
      unauthenticatedProbes.push(res.url());
    }
  });
  return { consoleErrors, serverErrors, unauthenticatedProbes };
}

async function loginStudent(page: Page, creds: { email: string; password: string }) {
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.getByLabel(/Email or Mobile Number/i).fill(creds.email);
  await page.getByLabel(/^Password$/i).fill(creds.password);
  await page.getByRole('button', { name: /Sign In/i }).click();
  await page.waitForURL(/\/student\/dashboard/);
}

async function loginAdmin(page: Page, creds: { email: string; password: string }) {
  await page.goto('/admin/login', { waitUntil: 'networkidle' });
  await page.getByLabel(/Administrator Email/i).fill(creds.email);
  await page.getByLabel(/^Password$/i).fill(creds.password);
  await page.getByRole('button', { name: /Sign In to Admin Console/i }).click();
  await page.waitForURL(/\/admin\/dashboard/);
}

async function deleteAllSaved(page: Page) {
  await page.goto('/compare', { waitUntil: 'networkidle' });
  const deleteButtons = page.getByRole('button', { name: /^Delete /i });
  let guard = 0;
  while ((await deleteButtons.count()) > 0 && guard < 12) {
    await deleteButtons.first().click();
    await page.getByRole('button', { name: /Confirm Delete/i }).click();
    await expect(deleteButtons).toHaveCount(0, { timeout: 10000 }).catch(() => undefined);
    guard += 1;
  }
}

const tray = (page: Page) => page.locator('[aria-label="Comparison selection tray"]');

test.describe.configure({ mode: 'serial' });

test.describe('Phase 6 Comparison Intelligence Full-Stack Flows', () => {
  test.beforeAll(async ({ request }) => {
    // 1. Dynamically resolve current QA entity IDs so tests survive QA cleanup/re-seed
    const [instRes, uniRes, progRes, offRes, adminLoginRes] = await Promise.all([
      request.get(`${API_BASE}/public/institutions?search=QA%20Phase%206&limit=20`),
      request.get(`${API_BASE}/public/universities?search=QA%20Phase%206`),
      request.get(`${API_BASE}/public/programmes?search=QA%20Phase%206`),
      request.get(`${API_BASE}/public/compare/offerings?search=QA%20Phase%206&limit=20`),
      request.post(`${API_BASE}/auth/admin/login`, {
        data: { email: ADMIN_QA.email, password: ADMIN_QA.password },
      }),
    ]);

    expect(instRes.ok()).toBe(true);
    expect(uniRes.ok()).toBe(true);
    expect(progRes.ok()).toBe(true);
    expect(offRes.ok()).toBe(true);
    expect(adminLoginRes.ok()).toBe(true);

    const instJson = (await instRes.json()) as {
      data: { items: Array<{ id: string; slug: string }> };
    };
    const uniJson = (await uniRes.json()) as {
      data: Array<{ id: string; slug: string }>;
    };
    const progJson = (await progRes.json()) as {
      data: Array<{ id: string; code: string }>;
    };
    const offJson = (await offRes.json()) as {
      data: Array<{ id: string; institution: { slug: string }; programme: { name: string } }> | { data: Array<{ id: string; institution: { slug: string }; programme: { name: string } }> };
    };
    const offList = Array.isArray(offJson.data) ? offJson.data : offJson.data.data;
    const adminLoginJson = (await adminLoginRes.json()) as {
      data: { accessToken?: string };
    };
    const adminToken = adminLoginJson.data.accessToken;
    expect(adminToken).toBeTruthy();

    const draftSearchRes = await request.get(
      `${API_BASE}/admin/institutions?search=QA%20Phase%206%20Hidden%20Draft&limit=10`,
      { headers: { Authorization: `Bearer ${adminToken}` } },
    );
    expect(draftSearchRes.ok()).toBe(true);
    const draftJson = (await draftSearchRes.json()) as {
      data: Array<{ id: string; slug: string }> | { data: Array<{ id: string; slug: string }> };
    };
    const draftList = Array.isArray(draftJson.data) ? draftJson.data : draftJson.data.data;

    const bySlug = (list: Array<{ id: string; slug: string }>, slug: string) => {
      const found = list.find((x) => x.slug === slug);
      if (!found) throw new Error(`Missing seeded QA entity with slug ${slug}`);
      return found.id;
    };
    const byCode = (list: Array<{ id: string; code: string }>, code: string) => {
      const found = list.find((x) => x.code === code);
      if (!found) throw new Error(`Missing seeded QA programme with code ${code}`);
      return found.id;
    };
    const offBySlug = (slug: string) => {
      const found = offList.find((x) => x.institution.slug === slug);
      if (!found) throw new Error(`Missing seeded QA offering for ${slug}`);
      return found.id;
    };

    IDS = {
      inst: {
        alpha: bySlug(instJson.data.items, 'qa-p6-inst-alpha'),
        beta: bySlug(instJson.data.items, 'qa-p6-inst-beta'),
        gamma: bySlug(instJson.data.items, 'qa-p6-inst-gamma'),
        delta: bySlug(instJson.data.items, 'qa-p6-inst-delta'),
        draft: bySlug(draftList, 'qa-p6-inst-draft'),
      },
      uni: {
        alpha: bySlug(uniJson.data, 'qa-p6-uni-alpha'),
        beta: bySlug(uniJson.data, 'qa-p6-uni-beta'),
        gamma: bySlug(uniJson.data, 'qa-p6-uni-gamma'),
        delta: bySlug(uniJson.data, 'qa-p6-uni-delta'),
      },
      prog: {
        btech: byCode(progJson.data, 'QAP6-BTECH-CSE'),
        llb: byCode(progJson.data, 'QAP6-LAW-LLB'),
        mba: byCode(progJson.data, 'QAP6-MBA-PG'),
        mbbs: byCode(progJson.data, 'QAP6-MBBS-UG'),
      },
      off: {
        alpha: offBySlug('qa-p6-inst-alpha'),
        beta: offBySlug('qa-p6-inst-beta'),
        gamma: offBySlug('qa-p6-inst-gamma'),
      },
    };

    // 2. Clean saved comparisons for Student A & B via API (avoids extra browser refresh probes)
    for (const creds of [STUDENT_A, STUDENT_B]) {
      const loginRes = await request.post(`${API_BASE}/auth/student/login`, {
        data: { email: creds.email, password: creds.password },
      });
      if (loginRes.ok()) {
        const loginJson = (await loginRes.json()) as {
          data: { accessToken?: string };
        };
        const token = loginJson.data.accessToken;
        if (token) {
          const listRes = await request.get(`${API_BASE}/students/me/comparisons`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (listRes.ok()) {
            const listJson = (await listRes.json()) as { data: Array<{ id: string }> };
            for (const set of listJson.data) {
              await request.delete(`${API_BASE}/students/me/comparisons/${set.id}`, {
                headers: { Authorization: `Bearer ${token}` },
              });
            }
          }
        }
      }
    }
  });

  test('P6-A guest compare from directory: tray, 2/3/4 entities, max & duplicate prevention, remove, clear, matrix, differences & API caps', async ({
    page,
    request,
  }) => {
    const { serverErrors } = trackErrors(page);

    // Verify backend API rejects invalid 5th entity and invalid mode
    const fifthEntityRes = await request.post(`${API_BASE}/public/compare`, {
      data: {
        mode: 'INSTITUTION',
        entityIds: [
          IDS.inst.alpha,
          IDS.inst.beta,
          IDS.inst.gamma,
          IDS.inst.delta,
          IDS.inst.draft,
        ],
      },
    });
    expect(fifthEntityRes.status()).toBe(400);

    const invalidModeRes = await request.post(`${API_BASE}/public/compare`, {
      data: {
        mode: 'EXAMINATION',
        entityIds: [IDS.inst.alpha, IDS.inst.beta],
      },
    });
    expect(invalidModeRes.status()).toBe(400);

    await page.goto('/colleges', { waitUntil: 'networkidle' });
    await page.getByLabel('Search institutions').fill('QA Phase 6');
    await expect(
      page.getByRole('button', { name: 'Add QAP6 Alpha Inst to comparison' }),
    ).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: 'Add QAP6 Alpha Inst to comparison' }).click();
    await page.getByRole('button', { name: 'Add QAP6 Beta Inst to comparison' }).click();

    await expect(tray(page)).toBeVisible();
    await expect(tray(page).getByText('Colleges & Institutions (2/4)')).toBeVisible();

    await page.getByRole('link', { name: /Compare Now \(2\)/ }).click();
    await expect(page).toHaveURL(/\/compare\?mode=INSTITUTION&ids=/);
    await expect(
      page.getByRole('heading', { name: 'Side-by-Side Comparison Workspace' }),
    ).toBeVisible();

    const table = page.locator('table');
    await expect(table).toBeVisible({ timeout: 15000 });
    await expect(table.getByText('QAP6 Alpha Inst', { exact: true })).toBeVisible();
    await expect(table.getByText('QAP6 Beta Inst', { exact: true })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Comparison Parameter' })).toBeVisible();

    // Duplicate prevention inside the dynamic selector
    await page.getByRole('button', { name: /^Add Colleges/ }).click();
    const dialog = page.getByRole('dialog', { name: /Add Colleges & Institutions to comparison/ });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel(/Search Colleges & Institutions/i).fill('QAP6 Alpha Inst');
    const selectedBtn = dialog.getByRole('button', { name: /^Selected$/ }).first();
    await expect(selectedBtn).toBeVisible({ timeout: 10000 });
    await expect(selectedBtn).toBeDisabled();
    await dialog.getByRole('button', { name: 'Close selector modal' }).click();

    // Add 3rd and 4th entities
    await page.getByRole('button', { name: /^Add Colleges/ }).click();
    await page.getByRole('dialog').getByLabel(/Search Colleges & Institutions/i).fill('QAP6 Gamma Inst');
    await expect(page.getByRole('dialog').getByRole('button', { name: /^Add$/ })).toHaveCount(1, {
      timeout: 10000,
    });
    await page.getByRole('dialog').getByRole('button', { name: /^Add$/ }).click();
    await expect(table.getByText('QAP6 Gamma Inst', { exact: true })).toBeVisible({ timeout: 15000 });

    await page.getByRole('button', { name: /^Add Colleges/ }).click();
    await page.getByRole('dialog').getByLabel(/Search Colleges & Institutions/i).fill('QAP6 Delta Inst');
    await expect(page.getByRole('dialog').getByRole('button', { name: /^Add$/ })).toHaveCount(1, {
      timeout: 10000,
    });
    await page.getByRole('dialog').getByRole('button', { name: /^Add$/ }).click();
    await expect(table.getByText('QAP6 Delta Inst', { exact: true })).toBeVisible({ timeout: 15000 });

    // Max reached -> Add slot removed
    await expect(page.getByRole('button', { name: /^Add Colleges/ })).toHaveCount(0);

    // Show Differences Only: verify genuinely identical rows (e.g. Study Modes / Institution Type) hide while differing rows stay
    const diffToggle = page.getByRole('button', { name: /Show Differences Only/i });
    await expect(table.getByRole('rowheader', { name: 'Establishment Year' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Study Modes' })).toBeVisible();
    await expect(table.getByText('1982', { exact: true })).toBeVisible();
    const rowsBefore = await page.locator('table tbody tr').count();
    await diffToggle.click();
    await expect(diffToggle).toHaveAttribute('aria-pressed', 'true');
    await expect(table.getByRole('rowheader', { name: 'Study Modes' })).toHaveCount(0);
    await expect(table.getByRole('rowheader', { name: 'Establishment Year' })).toBeVisible();
    await expect(table.getByText('1982', { exact: true })).toBeVisible();
    const rowsAfter = await page.locator('table tbody tr').count();
    expect(rowsAfter).toBeLessThan(rowsBefore);
    await diffToggle.click();
    await expect(diffToggle).toHaveAttribute('aria-pressed', 'false');
    await expect(table.getByRole('rowheader', { name: 'Study Modes' })).toBeVisible();

    // Remove one entity via slot control
    await page.getByRole('button', { name: 'Remove QAP6 Delta Inst' }).click();
    await expect(page.getByRole('button', { name: /^Add Colleges/ })).toBeVisible();

    // Clear All
    await page.getByRole('button', { name: /Clear All/i }).first().click();
    await expect(
      page.getByRole('heading', { name: /Start a Colleges & Institutions Comparison/ }),
    ).toBeVisible();

    expect(serverErrors, `500 responses: ${serverErrors.join(', ')}`).toEqual([]);
  });

  test('P6-B incompatible entity-type (mixed mode) prevention via floating tray', async ({ page }) => {
    await page.goto('/colleges', { waitUntil: 'networkidle' });
    await page.getByLabel('Search institutions').fill('QA Phase 6');
    await page.getByRole('button', { name: 'Add QAP6 Alpha Inst to comparison' }).click();
    await expect(tray(page).getByText('Colleges & Institutions (1/4)')).toBeVisible();

    await page.goto('/universities', { waitUntil: 'networkidle' });
    await page.getByPlaceholder('Search university name...').fill('QA Phase 6');
    await page.getByRole('button', { name: 'Add QAP6 Alpha U to comparison' }).click();

    const conflict = tray(page).getByRole('alert');
    await expect(conflict).toContainText(/Cannot mix Universities with Colleges & Institutions/i);

    await tray(page).getByRole('button', { name: /Keep Current/i }).click();
    await expect(tray(page).getByText('Colleges & Institutions (1/4)')).toBeVisible();

    await page.getByRole('button', { name: 'Add QAP6 Alpha U to comparison' }).click();
    await expect(tray(page).getByRole('alert')).toBeVisible();
    await tray(page).getByRole('button', { name: /Switch Mode/i }).click();
    await expect(tray(page).getByText('Universities (1/4)')).toBeVisible();
  });

  test('P6-C guest-to-student login integration preserves comparison and opens save dialog', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const { serverErrors } = trackErrors(page);

    await page.goto(
      `/compare?mode=INSTITUTION&ids=${IDS.inst.alpha},${IDS.inst.beta}`,
      { waitUntil: 'networkidle' },
    );
    await expect(page.getByRole('heading', { name: 'Side-by-Side Comparison Workspace' })).toBeVisible();
    await page.getByRole('button', { name: /Sign in to Save/i }).click();

    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.getByLabel(/Email or Mobile Number/i).fill(STUDENT_A.email);
    await page.getByLabel(/^Password$/i).fill(STUDENT_A.password);
    await page.getByRole('button', { name: /Sign In/i }).click();

    await page.waitForURL(/\/compare\?mode=INSTITUTION/);
    const saveDialogHeading = page.getByRole('heading', {
      name: /Save This Colleges & Institutions Comparison/i,
    });
    await expect(saveDialogHeading).toBeVisible({ timeout: 15000 });

    await page.getByLabel('Comparison name').fill('QA Guest Converted Set');
    await page.getByRole('button', { name: /Save Set/i }).click();
    await expect(page.getByRole('heading', { name: /My Saved Comparisons \(1\)/ })).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('QA Guest Converted Set', { exact: true })).toBeVisible();

    expect(serverErrors).toEqual([]);
    await page.getByRole('button', { name: 'Delete QA Guest Converted Set' }).click();
    await page.getByRole('button', { name: /Confirm Delete/i }).click();
    await expect(page.getByRole('heading', { name: /My Saved Comparisons \(0\)/ })).toBeVisible({
      timeout: 10000,
    });
    await context.close();
  });

  test('P6-D student save, reopen, rename, delete, persist across reload, A/B isolation', async ({
    browser,
  }) => {
    const contextA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageA = await contextA.newPage();
    const { serverErrors } = trackErrors(pageA);

    await loginStudent(pageA, STUDENT_A);

    await pageA.goto(`/compare?mode=UNIVERSITY&ids=${IDS.uni.alpha},${IDS.uni.beta}`, {
      waitUntil: 'networkidle',
    });
    await expect(pageA.getByRole('heading', { name: 'Side-by-Side Comparison Workspace' })).toBeVisible();

    await pageA.getByRole('button', { name: /Save Comparison/i }).click();
    await pageA.getByLabel('Comparison name').fill('QA University Set A');
    await pageA.getByRole('button', { name: /Save Set/i }).click();
    await expect(pageA.getByText('QA University Set A', { exact: true })).toBeVisible({
      timeout: 15000,
    });

    // Rename
    await pageA.getByRole('button', { name: 'Rename QA University Set A' }).click();
    const renameInput = pageA.getByLabel('New comparison name');
    await renameInput.fill('QA University Set A Renamed');
    await pageA.locator('form', { has: renameInput }).getByRole('button').first().click();
    await expect(pageA.getByText('QA University Set A Renamed', { exact: true })).toBeVisible({
      timeout: 15000,
    });

    // Persist across reload
    await pageA.reload({ waitUntil: 'networkidle' });
    await expect(pageA.getByText('QA University Set A Renamed', { exact: true })).toBeVisible({
      timeout: 15000,
    });

    // Open the saved comparison
    await pageA.getByRole('button', { name: /^Open$/ }).first().click();
    await expect(pageA.locator('table').getByText('QAP6 Alpha U', { exact: true })).toBeVisible({
      timeout: 15000,
    });

    // Student B isolation
    const contextB = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageB = await contextB.newPage();
    await loginStudent(pageB, STUDENT_B);
    await pageB.goto('/compare', { waitUntil: 'networkidle' });
    await expect(pageB.getByRole('heading', { name: /My Saved Comparisons \(0\)/ })).toBeVisible({
      timeout: 15000,
    });
    await expect(pageB.getByText('QA University Set A Renamed', { exact: true })).toHaveCount(0);

    // Delete on A
    await pageA.getByRole('button', { name: 'Delete QA University Set A Renamed' }).click();
    await pageA.getByRole('button', { name: /Confirm Delete/i }).click();
    await expect(pageA.getByRole('heading', { name: /My Saved Comparisons \(0\)/ })).toBeVisible({
      timeout: 15000,
    });

    expect(serverErrors).toEqual([]);
    await contextA.close();
    await contextB.close();
  });

  test('P6-E programme & programme-offering modes verify exact DB-backed fees, sessions, missing fees, non-comparable periods & cutoffs', async ({
    page,
  }) => {
    const { serverErrors } = trackErrors(page);

    // PROGRAMME comparison (4 programmes)
    await page.goto(
      `/compare?mode=PROGRAMME&ids=${IDS.prog.btech},${IDS.prog.llb},${IDS.prog.mba},${IDS.prog.mbbs}`,
      { waitUntil: 'networkidle' },
    );
    const progTable = page.locator('table');
    await expect(progTable).toBeVisible({ timeout: 15000 });
    await expect(progTable.getByText('QAP6 B.Tech CSE', { exact: true })).toBeVisible();
    await expect(progTable.getByText('QAP6 LLB', { exact: true })).toBeVisible();

    // PROGRAMME_OFFERING comparison (3 offerings) unfiltered -> mixed sessions (2026-27 vs 2025-26) & mixed cutoff types (RANK vs PERCENTILE)
    await page.goto(
      `/compare?mode=PROGRAMME_OFFERING&ids=${IDS.off.alpha},${IDS.off.beta},${IDS.off.gamma}`,
      { waitUntil: 'networkidle' },
    );
    const offTable = page.locator('table');
    await expect(offTable).toBeVisible({ timeout: 15000 });

    // Exact unfiltered fee cells (non-comparable because Gamma is 2025-26 while Alpha/Beta are 2026-27)
    await expect(offTable.getByText('₹1,80,000/yr (2026-27 QA Session)')).toBeVisible();
    await expect(offTable.getByText('₹2,40,000/yr (2026-27 QA Session)')).toBeVisible();
    await expect(offTable.getByText('₹1,50,000/yr (2025-26 QA Session)')).toBeVisible();
    await expect(offTable.getByText('₹7,20,000 total (2026-27 QA Session)')).toBeVisible();
    await expect(offTable.getByText('₹9,60,000 total (2026-27 QA Session)')).toBeVisible();
    await expect(offTable.getByText('92.25 (PERCENTILE · 2026-27 QA Session)')).toBeVisible();

    // Academic session filter -> 2026-27 QA Session makes Alpha & Beta comparable and shows Not Available for Gamma's missing 2026-27 fee
    const sessionSelect = page.locator('#ctx-session');
    await expect(sessionSelect).toBeVisible();
    await sessionSelect.selectOption({ label: '2026-27 QA Session' });
    await expect(offTable.getByText('₹1,80,000/yr', { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(offTable.getByText('₹2,40,000/yr', { exact: true })).toBeVisible();
    await expect(offTable.getByText('₹7,20,000', { exact: true })).toBeVisible();
    await expect(offTable.getByText('₹9,60,000', { exact: true })).toBeVisible();
    await expect(offTable.locator('tr', { hasText: 'Annual Tuition Fee' }).getByText('Not Available')).toBeVisible();

    // Fee period filter -> TOTAL hides Annual Tuition Fee row while retaining Total Programme Fee
    const feeSelect = page.locator('#ctx-fee-period');
    await expect(feeSelect).toBeVisible();
    await feeSelect.selectOption('TOTAL');
    await expect(offTable.locator('tr', { hasText: 'Annual Tuition Fee' })).toHaveCount(0, {
      timeout: 15000,
    });
    await expect(offTable.locator('tr', { hasText: 'Total Programme Fee' })).toBeVisible();
    await expect(offTable.getByText('₹7,20,000', { exact: true })).toBeVisible();
    await expect(offTable.getByText('₹9,60,000', { exact: true })).toBeVisible();

    // Reset context restores Annual Tuition Fee row
    await page.getByRole('button', { name: /Reset Context/i }).click();
    await expect(offTable.locator('tr', { hasText: 'Annual Tuition Fee' })).toBeVisible({
      timeout: 15000,
    });

    // Comparable 2-offering cutoff median check (Alpha median of 1250 & 1350 = 1300 vs Beta 2400)
    await page.goto(
      `/compare?mode=PROGRAMME_OFFERING&ids=${IDS.off.alpha},${IDS.off.beta}`,
      { waitUntil: 'networkidle' },
    );
    const pairTable = page.locator('table');
    await expect(pairTable).toBeVisible({ timeout: 15000 });
    await expect(pairTable.getByText(/Opening 200 \/ Closing 1300/)).toBeVisible();
    await expect(pairTable.getByText(/Opening 800 \/ Closing 2400/)).toBeVisible();

    expect(serverErrors).toEqual([]);
  });

  test('P6-F unpublished (draft) entity is protected from selector and public compare', async ({
    page,
  }) => {
    await page.goto('/colleges', { waitUntil: 'networkidle' });
    await page.getByLabel('Search institutions').fill('QA Phase 6 Hidden Draft');
    await page.waitForTimeout(800);
    await expect(
      page.getByRole('button', { name: 'Add QAP6 Draft Inst to comparison' }),
    ).toHaveCount(0);
    await expect(page.getByText('QAP6 Draft Inst', { exact: true })).toHaveCount(0);

    await page.goto(
      `/compare?mode=INSTITUTION&ids=${IDS.inst.alpha},${IDS.inst.draft}`,
      { waitUntil: 'networkidle' },
    );
    await expect(page.getByText('Unable to load comparison matrix.')).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('QAP6 Draft Inst', { exact: true })).toHaveCount(0);
  });

  test('P6-G responsive viewports on /compare have no page-level overflow', async ({ page }) => {
    const { consoleErrors, serverErrors, unauthenticatedProbes } = trackErrors(page);

    await page.goto(
      `/compare?mode=INSTITUTION&ids=${IDS.inst.alpha},${IDS.inst.beta},${IDS.inst.gamma}`,
      { waitUntil: 'networkidle' },
    );
    await expect(page.locator('table')).toBeVisible({ timeout: 15000 });

    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1366, 768],
      [1024, 768],
      [768, 1024],
      [390, 844],
      [360, 800],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `horizontal overflow at ${width}x${height}`).toBe(false);
    }

    expect(serverErrors, `500 responses: ${serverErrors.join(', ')}`).toEqual([]);
    const fatal = consoleErrors.filter((e) => {
      if (/hydrat|act\(|Warning:/i.test(e)) return false;
      if (/Failed to load resource/i.test(e) && unauthenticatedProbes.length > 0) {
        return false;
      }
      return true;
    });
    expect(fatal, `console errors: ${fatal.join(' | ')}`).toEqual([]);
  });

  test('P6-H shortlist-to-comparison integration preserves shortlist records when removing from comparison', async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const { serverErrors } = trackErrors(page);

    await loginStudent(page, STUDENT_A);
    await page.goto('/student/shortlist', { waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'My Shortlist' })).toBeVisible();
    await expect(page.getByText('QA Phase 6 Alpha Institute of Technology').first()).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText('QA Phase 6 Beta College of Engineering & Management').first()).toBeVisible();

    // Add both shortlisted entities to comparison directly from My Shortlist
    const alphaCompareBtn = page.getByRole('button', {
      name: 'Add QA Phase 6 Alpha Institute of Technology to comparison',
    });
    const betaCompareBtn = page.getByRole('button', {
      name: 'Add QA Phase 6 Beta College of Engineering & Management to comparison',
    });
    await alphaCompareBtn.click();
    await betaCompareBtn.click();

    await expect(page.getByRole('link', { name: /Compare Selected \(2\)/ })).toBeVisible({
      timeout: 10000,
    });
    await page.getByRole('link', { name: /Compare Selected \(2\)/ }).click();

    await expect(page).toHaveURL(/\/compare\?mode=INSTITUTION&ids=/);
    const table = page.locator('table');
    await expect(table.getByText('QAP6 Alpha Inst', { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(table.getByText('QAP6 Beta Inst', { exact: true })).toBeVisible();

    // Remove Beta from comparison and verify Shortlist still retains both items
    await page.getByRole('button', { name: 'Remove QAP6 Beta Inst' }).click();
    await page.goto('/student/shortlist', { waitUntil: 'networkidle' });
    await expect(page.getByText('2 saved').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('QA Phase 6 Alpha Institute of Technology').first()).toBeVisible();
    await expect(page.getByText('QA Phase 6 Beta College of Engineering & Management').first()).toBeVisible();

    expect(serverErrors).toEqual([]);
    await context.close();
  });

  test('P6-I & P6-J admin-to-comparison sync (fee, seats, unpublish/republish) & admin comparisonAnalytics privacy', async ({
    browser,
    request,
  }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const { serverErrors } = trackErrors(page);

    // Seed 1 temporary saved comparison via Student A API so comparisonAnalytics > 0 can be verified
    const stuLoginRes = await request.post(`${API_BASE}/auth/student/login`, {
      data: { email: STUDENT_A.email, password: STUDENT_A.password },
    });
    expect(stuLoginRes.ok()).toBe(true);
    const stuToken = ((await stuLoginRes.json()) as { data: { accessToken: string } })
      .data.accessToken;
    const savedSetRes = await request.post(`${API_BASE}/students/me/comparisons`, {
      headers: { Authorization: `Bearer ${stuToken}` },
      data: {
        name: 'QA Private Admin Analytics Check',
        mode: 'INSTITUTION',
        entityIds: [IDS.inst.alpha, IDS.inst.beta],
      },
    });
    expect(savedSetRes.status()).toBe(201);
    const savedSetId = ((await savedSetRes.json()) as { data: { id: string } }).data.id;

    // 1. Admin login + verify comparisonAnalytics on /admin/dashboard against API response
    const statsPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/admin/dashboard/statistics') && res.status() === 200,
    );
    await loginAdmin(page, ADMIN_QA);
    const statsRes = await statsPromise;
    const statsJson = (await statsRes.json()) as {
      data: {
        comparisonAnalytics: {
          totalSavedComparisons: number;
          totalStudentsUsingComparisons: number;
          countsByMode: Record<string, number>;
        };
      };
    };
    const analytics = statsJson.data.comparisonAnalytics;
    expect(analytics.totalSavedComparisons).toBeGreaterThanOrEqual(1);
    expect(analytics.totalStudentsUsingComparisons).toBeGreaterThanOrEqual(1);
    expect(analytics.countsByMode.INSTITUTION).toBeGreaterThanOrEqual(1);

    const analyticsCard = page.locator('div', {
      has: page.getByRole('heading', { name: /Student Comparison Engagement/ }),
    }).first();
    await expect(analyticsCard).toBeVisible({ timeout: 15000 });
    await expect(analyticsCard).toContainText(
      `Saved Comparisons: ${analytics.totalSavedComparisons}`,
    );
    await expect(analyticsCard).toContainText(
      `Students Using Comparisons: ${analytics.totalStudentsUsingComparisons}`,
    );
    await expect(analyticsCard).toContainText(
      `Colleges${analytics.countsByMode.INSTITUTION}`,
    );
    // Ensure private saved comparison titles & student emails/notes are NEVER exposed on admin dashboard
    await expect(page.getByText('QA Private Admin Analytics Check')).toHaveCount(0);
    await expect(page.getByText(STUDENT_A.email)).toHaveCount(0);

    // 2. Admin updates Alpha fee & seat matrix via /admin/admissions UI
    await page.goto('/admin/admissions', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Fee Structures' }).click();
    await page.getByPlaceholder('Search fee-structures...').fill('QA Phase 6 Alpha');
    const alphaFeeRow = page.locator('tbody tr', { hasText: 'QA Phase 6 Alpha Institute' }).first();
    await expect(alphaFeeRow).toBeVisible({ timeout: 15000 });
    await alphaFeeRow.getByRole('button', { name: 'Edit' }).click();
    await page.getByPlaceholder('Annual Amount (INR) *').fill('195000');
    await page.getByPlaceholder('Total Programme (INR)').fill('780000');
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(page.getByText('₹1,95,000/yr')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'Seat Matrices' }).click();
    await page.getByPlaceholder('Search seat-matrices...').fill('QA Phase 6 Alpha');
    const alphaSeatRow = page.locator('tbody tr', { hasText: 'QA Phase 6 Alpha Institute' }).first();
    await expect(alphaSeatRow).toBeVisible({ timeout: 15000 });
    await alphaSeatRow.getByRole('button', { name: 'Edit' }).click();
    await page.getByPlaceholder('Total Approved Seats *').fill('195');
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(alphaSeatRow.getByText('195', { exact: true })).toBeVisible({ timeout: 10000 });

    // Verify exact updated values in /compare workspace
    await page.goto(
      `/compare?mode=PROGRAMME_OFFERING&ids=${IDS.off.alpha},${IDS.off.beta}`,
      { waitUntil: 'networkidle' },
    );
    const compareTable = page.locator('table');
    await expect(compareTable.getByText('₹1,95,000/yr', { exact: true })).toBeVisible({ timeout: 15000 });
    await expect(compareTable.getByText('₹7,80,000', { exact: true })).toBeVisible();
    await expect(compareTable.getByText('195 seats', { exact: true })).toBeVisible();

    // Restore original QA fee (180000 / 720000) & seats (180)
    await page.goto('/admin/admissions', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Fee Structures' }).click();
    await page.getByPlaceholder('Search fee-structures...').fill('QA Phase 6 Alpha');
    await page.locator('tbody tr', { hasText: 'QA Phase 6 Alpha Institute' }).first().getByRole('button', { name: 'Edit' }).click();
    await page.getByPlaceholder('Annual Amount (INR) *').fill('180000');
    await page.getByPlaceholder('Total Programme (INR)').fill('720000');
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(page.getByText('₹1,80,000/yr')).toBeVisible({ timeout: 10000 });

    await page.getByRole('button', { name: 'Seat Matrices' }).click();
    await page.getByPlaceholder('Search seat-matrices...').fill('QA Phase 6 Alpha');
    await page.locator('tbody tr', { hasText: 'QA Phase 6 Alpha Institute' }).first().getByRole('button', { name: 'Edit' }).click();
    await page.getByPlaceholder('Total Approved Seats *').fill('180');
    await page.getByRole('button', { name: 'Update' }).click();
    await expect(page.locator('tbody tr', { hasText: 'QA Phase 6 Alpha Institute' }).first().getByText('180', { exact: true })).toBeVisible({ timeout: 10000 });

    // 3. Unpublish & Republish visibility check via /admin/institutions/[id]
    await page.goto(`/admin/institutions/${IDS.inst.alpha}`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Unpublish' }).click();
    await expect(page.getByRole('button', { name: 'Publish' })).toBeVisible({ timeout: 10000 });

    await page.goto(
      `/compare?mode=INSTITUTION&ids=${IDS.inst.alpha},${IDS.inst.beta}`,
      { waitUntil: 'networkidle' },
    );
    await expect(page.getByText('Unable to load comparison matrix.')).toBeVisible({ timeout: 15000 });

    await page.goto(`/admin/institutions/${IDS.inst.alpha}`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Publish' }).click();
    await expect(page.getByRole('button', { name: 'Unpublish' })).toBeVisible({ timeout: 10000 });

    await page.goto(
      `/compare?mode=INSTITUTION&ids=${IDS.inst.alpha},${IDS.inst.beta}`,
      { waitUntil: 'networkidle' },
    );
    await expect(page.locator('table').getByText('QAP6 Alpha Inst', { exact: true })).toBeVisible({
      timeout: 15000,
    });

    // Clean up temporary saved comparison set
    await request.delete(`${API_BASE}/students/me/comparisons/${savedSetId}`, {
      headers: { Authorization: `Bearer ${stuToken}` },
    });

    expect(serverErrors).toEqual([]);
    await context.close();
  });
});
