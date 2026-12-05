import { defineConfig } from '@playwright/test';

// Test preview port. Dev uses 4321. Other sessions on this laptop use their own ports.
const PORT = 4322;

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  // modest laptop (4-core i3) shared with other sessions
  workers: 2,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: 'chromium',
    colorScheme: 'light',
    screenshot: 'only-on-failure',
    trace: 'off',
    // cloud sessions: Playwright's own Chromium build does not match the machine, so point at the
    // installed Chrome. Without CHROME_PATH (the laptop) nothing changes.
    ...(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {}),
  },
  projects: [
    {
      name: 'mobile-390',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
    },
    {
      name: 'desktop-1440',
      use: { viewport: { width: 1440, height: 900 } },
      // the url-map report does not need a browser; run it once, in mobile-390
      testIgnore: '**/url-map.spec.ts',
    },
  ],
  webServer: {
    // --ignore-lock: Astro 7 auto-backgrounds `preview` when it detects an AI agent, which makes
    // Playwright think the server died. --ignore-lock forces a one-off foreground server that
    // Playwright owns and stops after the run.
    command: `npm run build && npx astro preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}/`,
    // never attach to something already on 4322 — fail instead
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
