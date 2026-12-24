import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:3101'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL,
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    timezoneId: 'UTC',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH },
  },
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3101',
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
    // Browser tests must never initialize a developer's actual league database or paid live feed.
    env: { DATABASE_URL: '', PREDICTION_LOCAL_DB: 'false', OPENF1_LIVE_ENABLED: 'false', OPENF1_USERNAME: '', OPENF1_PASSWORD: '' },
  },
})
