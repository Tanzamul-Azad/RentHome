import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;
const port = Number(process.env.PW_PORT ?? 3000);
// Locally the installed Chrome is used, so no browser download is needed; CI installs Chromium.
// PW_CHANNEL=chrome runs the CI setup (production build) on a machine without that Chromium.
const channel = process.env.PW_CHANNEL ?? (ci ? undefined : 'chrome');

/** Browser flows and accessibility checks (axe) at phone and desktop sizes. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 2 : 0,
  reporter: ci ? 'github' : 'list',
  use: { baseURL: `http://localhost:${port}`, trace: 'on-first-retry' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel },
    },
    { name: 'phone', use: { ...devices['Pixel 7'], channel } },
  ],
  webServer: {
    command: ci ? `pnpm exec next start -p ${port}` : `pnpm exec next dev -p ${port}`,
    port,
    reuseExistingServer: !ci,
    timeout: 180_000,
  },
});
