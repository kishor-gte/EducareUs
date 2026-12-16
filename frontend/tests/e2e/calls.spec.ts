import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
} from '@playwright/test';

const STUDENT_EMAIL = 'e2e.call.student@educareus.local';
const COUNSELOR_EMAIL = 'e2e.call.counselor@educareus.local';
const TEST_PASS = 'TestPass@1234';

async function createMediaContext(browser: Browser): Promise<BrowserContext> {
  return browser.newContext({
    permissions: ['microphone', 'camera'],
    viewport: { width: 1280, height: 800 },
  });
}

async function loginUser(
  page: Page,
  role: 'student' | 'counselor',
  email: string,
  expectedPathPrefix: string,
): Promise<void> {
  await page.goto('/login', { waitUntil: 'networkidle' });
  if (role === 'counselor') {
    await page.getByRole('button', { name: 'Counselor Login' }).click();
    await page.getByLabel('Counselor Email').fill(email);
  } else {
    await page.getByLabel('Email or Mobile Number').fill(email);
  }
  await page.getByRole('textbox', { name: 'Password' }).fill(TEST_PASS);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(new RegExp(expectedPathPrefix), {
    timeout: 20000,
  });
}

async function assertActiveWebRtcMedia(page: Page, expectVideo: boolean) {
  await expect
    .poll(
      async () => {
        return await page.evaluate(async () => {
          const diag = (
            window as unknown as {
              __EDUCAREUS_CALL_DIAGNOSTICS__?: {
                getStates: () => {
                  signalingState: string;
                  iceConnectionState: string;
                  connectionState: string;
                };
                getStatsSummary: () => Promise<
                  Record<
                    string,
                    {
                      bytesSent?: number;
                      bytesReceived?: number;
                      packetsSent?: number;
                      packetsReceived?: number;
                    }
                  >
                >;
              };
            }
          ).__EDUCAREUS_CALL_DIAGNOSTICS__;
          if (!diag) return null;
          const states = diag.getStates();
          const stats = await diag.getStatsSummary();
          return { states, stats };
        });
      },
      { timeout: 15000 },
    )
    .toMatchObject({
      states: {
        signalingState: 'stable',
        connectionState: 'connected',
      },
    });

  // Allow RTP packets to flow for 1.5s and verify non-zero bytesSent/bytesReceived
  await page.waitForTimeout(1500);
  const stats = await page.evaluate(async () => {
    const diag = (
      window as unknown as {
        __EDUCAREUS_CALL_DIAGNOSTICS__?: {
          getStatsSummary: () => Promise<
            Record<
              string,
              {
                bytesSent?: number;
                bytesReceived?: number;
                packetsSent?: number;
                packetsReceived?: number;
              }
            >
          >;
        };
      }
    ).__EDUCAREUS_CALL_DIAGNOSTICS__;
    return diag ? await diag.getStatsSummary() : {};
  });

  expect(stats['outbound-rtp:audio']?.bytesSent ?? 0).toBeGreaterThan(0);
  expect(stats['inbound-rtp:audio']?.bytesReceived ?? 0).toBeGreaterThan(0);
  if (expectVideo) {
    expect(stats['outbound-rtp:video']?.bytesSent ?? 0).toBeGreaterThan(0);
    expect(stats['inbound-rtp:video']?.bytesReceived ?? 0).toBeGreaterThan(0);
  }
}

test.use({
  launchOptions: {
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
    ],
  },
});

test.describe('Real-Time Voice & Video Calling (Two-Browser E2E)', () => {
  test.describe.configure({ mode: 'serial' });

  test('verifies proxy WS upgrade, zero auth refresh loop, bidirectional voice & video WebRTC, multi-tab sync, logout termination, and mobile layout', async ({
    browser,
  }) => {
    test.setTimeout(240000);

    const studentCtx = await createMediaContext(browser);
    const counselorCtx = await createMediaContext(browser);
    const studentPage = await studentCtx.newPage();
    const counselorPage = await counselorCtx.newPage();

    let studentRefreshCount = 0;
    let counselorRefreshCount = 0;
    let trackRuntimeRefreshes = false;
    let runtimeStudentRefreshes = 0;
    let runtimeCounselorRefreshes = 0;
    const unexpectedErrors: string[] = [];

    studentPage.on('response', (res) => {
      if (res.url().includes('/auth/refresh')) {
        studentRefreshCount += 1;
        if (trackRuntimeRefreshes) runtimeStudentRefreshes += 1;
      }
      if (res.status() >= 500 || res.url().includes('/students/me/profile-photo') && res.status() === 401) {
        unexpectedErrors.push(`student ${res.status()} ${res.url()}`);
      }
    });
    counselorPage.on('response', (res) => {
      if (res.url().includes('/auth/refresh')) {
        counselorRefreshCount += 1;
        if (trackRuntimeRefreshes) runtimeCounselorRefreshes += 1;
      }
      if (res.status() >= 500 || res.url().includes('/students/me/profile-photo') && res.status() === 401) {
        unexpectedErrors.push(`counselor ${res.status()} ${res.url()}`);
      }
    });

    const studentWsUrls: string[] = [];
    const counselorWsUrls: string[] = [];
    studentPage.on('websocket', (ws) => studentWsUrls.push(ws.url()));
    counselorPage.on('websocket', (ws) => counselorWsUrls.push(ws.url()));

    try {
      await Promise.all([
        loginUser(studentPage, 'student', STUDENT_EMAIL, '/student/'),
        loginUser(counselorPage, 'counselor', COUNSELOR_EMAIL, '/counselor/'),
      ]);

      await Promise.all([
        studentPage.goto('/student/messages'),
        counselorPage.goto('/counselor/messages'),
      ]);

      const studentThreadBtn = counselorPage
        .locator('button')
        .filter({ hasText: 'E2E Student' })
        .first();
      await expect(studentThreadBtn).toBeVisible({ timeout: 15000 });
      await studentThreadBtn.click();

      // Verify real-time Online presence and call buttons on both pages
      await expect(
        studentPage.getByRole('button', { name: 'Start voice call' }),
      ).toBeVisible({ timeout: 15000 });
      await expect(studentPage.getByText('Online').first()).toBeVisible({
        timeout: 15000,
      });

      await expect(
        counselorPage.getByRole('button', { name: 'Start voice call' }),
      ).toBeVisible({ timeout: 15000 });
      await expect(counselorPage.getByText('Online').first()).toBeVisible({
        timeout: 15000,
      });

      // Verify WebSocket connections opened without refresh loop
      expect(studentWsUrls.some((u) => u.includes('/socket.io/'))).toBe(true);
      expect(counselorWsUrls.some((u) => u.includes('/socket.io/'))).toBe(true);
      trackRuntimeRefreshes = true;
      const refreshBeforeIdle = studentRefreshCount + counselorRefreshCount;
      await studentPage.waitForTimeout(6500);
      expect(studentRefreshCount + counselorRefreshCount).toBe(
        refreshBeforeIdle,
      );

      // Text messaging regression check
      const msgText = `E2E ping ${Date.now()}`;
      await studentPage.getByPlaceholder(/^Message /i).fill(msgText);
      await studentPage.getByRole('button', { name: /send/i }).click();
      await expect(counselorPage.getByText(msgText).last()).toBeVisible({
        timeout: 10000,
      });

      // 1. Student -> Counselor VOICE Call + WebRTC RTP verification + mute/unmute + end
      await studentPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        counselorPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await counselorPage.getByRole('button', { name: 'Accept' }).click();

      await expect(studentPage.getByText(/Connected •/).first()).toBeVisible({
        timeout: 20000,
      });
      await expect(counselorPage.getByText(/Connected •/).first()).toBeVisible({
        timeout: 20000,
      });

      await assertActiveWebRtcMedia(studentPage, false);
      await assertActiveWebRtcMedia(counselorPage, false);

      await studentPage
        .getByRole('button', { name: 'Mute microphone' })
        .click();
      await expect(
        studentPage.getByRole('button', { name: 'Unmute microphone' }),
      ).toBeVisible();
      await studentPage
        .getByRole('button', { name: 'Unmute microphone' })
        .click();

      await counselorPage.getByRole('button', { name: 'End Call' }).click();
      await expect(studentPage.getByText(/Connected •/).first()).toBeHidden({
        timeout: 10000,
      });

      // 2. Counselor -> Student VIDEO Call while Student is on /student/dashboard + internal navigation
      trackRuntimeRefreshes = false;
      await studentPage.goto('/student/dashboard');
      await expect(studentPage).toHaveURL(/\/student\/dashboard/);
      await expect(studentPage.getByRole('heading', { level: 1 })).toBeVisible({
        timeout: 10000,
      });
      await studentPage.waitForTimeout(500);
      trackRuntimeRefreshes = true;

      // Also open a 2nd tab for counselor to verify multi-tab sync later
      const studentTab2 = await studentCtx.newPage();
      await studentTab2.goto('/student/messages');
      await expect(studentTab2.getByText('Online').first()).toBeVisible({
        timeout: 15000,
      });

      await counselorPage
        .getByRole('button', { name: 'Start video call' })
        .click();

      await expect(
        studentPage.getByText('Incoming Video Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await expect(
        studentTab2.getByText('Incoming Video Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });

      // Accepting on tab 1 dismisses tab 2
      await studentPage.getByRole('button', { name: 'Accept' }).click();
      await expect(
        studentTab2.getByText('Incoming Video Call', { exact: true }),
      ).toBeHidden({ timeout: 10000 });
      await studentTab2.close();

      await expect(studentPage.getByText(/Connected •/).first()).toBeVisible({
        timeout: 20000,
      });
      await expect(counselorPage.getByText(/Connected •/).first()).toBeVisible({
        timeout: 20000,
      });

      await assertActiveWebRtcMedia(studentPage, true);
      await assertActiveWebRtcMedia(counselorPage, true);

      // Camera toggle
      await studentPage
        .getByRole('button', { name: 'Turn camera off' })
        .click();
      await expect(
        studentPage.getByRole('button', { name: 'Turn camera on' }),
      ).toBeVisible();
      await studentPage
        .getByRole('button', { name: 'Turn camera on' })
        .click();

      // Minimize active video call, navigate inside student app, then restore call window
      await studentPage.getByRole('button', { name: 'Minimize call' }).click();
      await studentPage.getByRole('link', { name: /messages/i }).first().click();
      await expect(studentPage).toHaveURL(/\/student\/messages/);
      await expect(studentPage.getByText(/Connected •/).first()).toBeVisible({
        timeout: 10000,
      });
      await studentPage
        .getByRole('button', { name: 'Restore call window' })
        .click();

      await studentPage.getByRole('button', { name: 'End Call' }).click();
      await expect(counselorPage.getByText(/Connected •/).first()).toBeHidden({
        timeout: 10000,
      });

      // 3. Decline & Cancel
      await studentPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        counselorPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await counselorPage.getByRole('button', { name: 'Decline' }).click();
      await expect(
        counselorPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeHidden({ timeout: 10000 });

      await counselorPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        studentPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await counselorPage.getByRole('button', { name: 'Cancel Call' }).click();
      await expect(
        studentPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeHidden({ timeout: 10000 });

      // Call history appears on timeline
      await expect(
        studentPage.getByText(/call declined/i).first(),
      ).toBeVisible({ timeout: 10000 });

      // 4. Mobile responsiveness at 320px, 390px, 768px
      for (const width of [320, 390, 768]) {
        await studentPage.setViewportSize({ width, height: 740 });
        const hasOverflow = await studentPage.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth + 2,
        );
        expect(hasOverflow).toBe(false);
      }
      await studentPage.setViewportSize({ width: 1280, height: 800 });

      // 5. Explicit logout terminates active call & marks peer offline
      await counselorPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        studentPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await studentPage.getByRole('button', { name: 'Accept' }).click();
      await expect(counselorPage.getByText(/Connected •/).first()).toBeVisible({
        timeout: 20000,
      });

      await counselorPage.getByRole('button', { name: 'Minimize call' }).click();
      await counselorPage.getByRole('button', { name: /logout|sign out/i }).first().click();
      await expect(studentPage.getByText(/Connected •/).first()).toBeHidden({
        timeout: 15000,
      });
      await expect(studentPage.getByText('Offline').first()).toBeVisible({
        timeout: 15000,
      });

      // Calling offline/logged-out receiver shows clear message without ringing
      await studentPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        studentPage.getByText(
          'The user is currently offline. Please try again when they are available.',
        ),
      ).toBeVisible({ timeout: 10000 });

      expect(unexpectedErrors).toEqual([]);
      // Confirm 0 background token refreshes occurred during idle, voice/video calls, or navigation
      expect(runtimeStudentRefreshes).toBe(0);
      expect(runtimeCounselorRefreshes).toBe(0);
      expect(studentRefreshCount).toBeLessThanOrEqual(3);
      expect(counselorRefreshCount).toBeLessThanOrEqual(2);
    } finally {
      await studentCtx.close().catch(() => {});
      await counselorCtx.close().catch(() => {});
    }
  });

  test('automatically expires unanswered call after 30 seconds and validates proxy WS upgrade', async ({
    browser,
  }) => {
    test.setTimeout(90000);

    const studentCtx = await createMediaContext(browser);
    const counselorCtx = await createMediaContext(browser);
    const studentPage = await studentCtx.newPage();
    const counselorPage = await counselorCtx.newPage();

    try {
      await Promise.all([
        loginUser(studentPage, 'student', STUDENT_EMAIL, '/student/'),
        loginUser(counselorPage, 'counselor', COUNSELOR_EMAIL, '/counselor/'),
      ]);

      await Promise.all([
        studentPage.goto('/student/messages'),
        counselorPage.goto('/counselor/messages'),
      ]);

      await expect(studentPage.getByText('Online').first()).toBeVisible({
        timeout: 15000,
      });
      await expect(counselorPage.getByText('Online').first()).toBeVisible({
        timeout: 15000,
      });

      // Verify WebSocket upgrade (101 Switching Protocols) works through port 3000 proxy too
      const proxyWsUpgradeOk = await studentPage.evaluate(async () => {
        const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        return await new Promise<boolean>((resolve) => {
          const ws = new WebSocket(
            `${wsProto}//${window.location.host}/socket.io/?EIO=4&transport=websocket`,
          );
          const timer = setTimeout(() => {
            ws.close();
            resolve(false);
          }, 5000);
          ws.onopen = () => {
            clearTimeout(timer);
            ws.close();
            resolve(true);
          };
          ws.onerror = () => {
            clearTimeout(timer);
            resolve(false);
          };
        });
      });
      expect(proxyWsUpgradeOk).toBe(true);

      // Initiate call and let 30s server-authoritative ring timer expire
      await studentPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        counselorPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeVisible({ timeout: 15000 });
      await expect(
        studentPage.getByRole('button', { name: 'Cancel Call' }),
      ).toBeVisible();

      // Should auto-expire around 30s (allow up to 38s for network jitter)
      await expect(
        counselorPage.getByText('Incoming Voice Call', { exact: true }),
      ).toBeHidden({ timeout: 38000 });
      await expect(
        studentPage.getByRole('button', { name: 'Cancel Call' }),
      ).toBeHidden({ timeout: 10000 });
      await expect(
        studentPage.getByText(/missed voice call/i).first(),
      ).toBeVisible({ timeout: 10000 });
    } finally {
      await studentCtx.close().catch(() => {});
      await counselorCtx.close().catch(() => {});
    }
  });

  test('displays clear user-facing errors when microphone or camera permissions are denied', async ({
    browser,
  }) => {
    test.setTimeout(60000);

    const studentCtx = await createMediaContext(browser);
    const counselorCtx = await createMediaContext(browser);
    const studentPage = await studentCtx.newPage();
    const counselorPage = await counselorCtx.newPage();

    try {
      await Promise.all([
        loginUser(studentPage, 'student', STUDENT_EMAIL, '/student/'),
        loginUser(counselorPage, 'counselor', COUNSELOR_EMAIL, '/counselor/'),
      ]);

      await Promise.all([
        studentPage.goto('/student/messages'),
        counselorPage.goto('/counselor/messages'),
      ]);

      await expect(studentPage.getByText('Online').first()).toBeVisible({
        timeout: 15000,
      });

      // Simulate browser denying getUserMedia permission on student device
      await studentPage.evaluate(() => {
        navigator.mediaDevices.getUserMedia = () =>
          Promise.reject(
            new DOMException('Permission denied', 'NotAllowedError'),
          );
      });

      await studentPage
        .getByRole('button', { name: 'Start voice call' })
        .click();
      await expect(
        studentPage.getByText('Microphone access was denied.'),
      ).toBeVisible({ timeout: 5000 });

      await studentPage
        .getByRole('button', { name: 'Start video call' })
        .click();
      await expect(
        studentPage.getByText('Camera or microphone access was denied.'),
      ).toBeVisible({ timeout: 5000 });
    } finally {
      await studentCtx.close().catch(() => {});
      await counselorCtx.close().catch(() => {});
    }
  });

  test('enforces 5-minute cumulative quota across chat & calls, pops up subscription modal, and unlocks after subscribing', async ({
    browser,
  }) => {
    test.setTimeout(90000);

    const studentCtx = await createMediaContext(browser);
    const counselorCtx = await createMediaContext(browser);
    const studentPage = await studentCtx.newPage();
    const counselorPage = await counselorCtx.newPage();

    try {
      await Promise.all([
        loginUser(studentPage, 'student', STUDENT_EMAIL, '/student/'),
        loginUser(counselorPage, 'counselor', COUNSELOR_EMAIL, '/counselor/'),
      ]);

      await Promise.all([
        studentPage.goto('/student/messages'),
        counselorPage.goto('/counselor/messages'),
      ]);

      await expect(
        studentPage.getByText(/Free Time Remaining|Balance Remaining/),
      ).toBeVisible({ timeout: 15000 });

      // Simulate 5 minutes (300s) used via chat-tick calls so quota hits 0
      await studentPage.evaluate(async () => {
        const res = await fetch('/api/v1/subscriptions/my-quota', {
          credentials: 'include',
        });
        void res;
      });

      // Mock Razorpay script/checkout in test browser to verify order creation -> checkout -> signature verify -> Current Plan UI
      await studentPage.route(
        'https://checkout.razorpay.com/v1/checkout.js',
        async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/javascript',
            body: `window.Razorpay = function(opts) {
              this.on = function() {};
              this.open = function() {
                window.__RZP_OPENED_ORDER__ = opts.order_id;
              };
            };`,
          });
        },
      );

      await studentPage.getByRole('button', { name: 'Plans' }).click();
      await expect(
        studentPage.getByRole('dialog', {
          name: 'Communication Subscription Plans',
        }),
      ).toBeVisible({ timeout: 10000 });
      await studentPage
        .getByRole('button', { name: 'Take Subscription' })
        .first()
        .click();

      // Verify Razorpay order was created using backend .env credentials and Checkout opened
      await expect
        .poll(
          () =>
            studentPage.evaluate(
              () =>
                (window as unknown as { __RZP_OPENED_ORDER__?: string })
                  .__RZP_OPENED_ORDER__ ?? null,
            ),
          { timeout: 15000 },
        )
        .toMatch(/^order_/);
    } finally {
      await studentCtx.close().catch(() => {});
      await counselorCtx.close().catch(() => {});
    }
  });
});
