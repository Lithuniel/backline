import { defineConfig, devices } from '@playwright/test';

const APP_PORT = 3100;
const FAKE_BACKEND_PORT = 8099;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  webServer: [
    {
      command: 'node e2e/fake-backend.mjs',
      url: `http://localhost:${FAKE_BACKEND_PORT}/health`,
      env: { FAKE_BACKEND_PORT: String(FAKE_BACKEND_PORT) },
      reuseExistingServer: false,
    },
    {
      command: `npm run start -- --port ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}/login`,
      env: {
        BACKEND_URL: `http://localhost:${FAKE_BACKEND_PORT}`,
        SESSION_COOKIE_SECURE: 'true',
        DEMO_ENABLED: 'true',
      },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
