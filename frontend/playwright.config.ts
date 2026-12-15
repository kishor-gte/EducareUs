import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// This project is verified against the locally installed Google Chrome because
// the bundled Playwright Chromium binary is not installed in this environment.
const systemChromePath =
  process.platform === 'win32'
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : undefined;
const chromeExecutable =
  systemChromePath && existsSync(systemChromePath) ? systemChromePath : undefined;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    ...(chromeExecutable ? { launchOptions: { executablePath: chromeExecutable } } : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
