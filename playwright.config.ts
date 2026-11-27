import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4321' },
  webServer: {
    // Astro 7 preview daemonizes when it detects an AI agent (AI_AGENT / CLAUDECODE env),
    // which Playwright reads as "exited early". Strip those vars for the preview process only.
    command: 'npm run build && env -u AI_AGENT -u CLAUDECODE npm run preview',
    url: 'http://localhost:4321',
    reuseExistingServer: false,
    timeout: 180_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      testIgnore: /legacy\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
});
