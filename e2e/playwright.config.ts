import { defineConfig, devices } from '@playwright/test';

const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://127.0.0.1:5174').replace(/\/+$/, '');
const BACKEND_URL = (process.env.BACKEND_URL || 'http://127.0.0.1:8081').replace(/\/+$/, '');
const BACKEND_HEALTH_URL = `${BACKEND_URL}/api/v1/health`;
const useExternalBackend = process.env.PW_EXTERNAL_BACKEND === 'true';

const frontendParsed = new URL(FRONTEND_URL);
const frontendPort = frontendParsed.port || '5174';
const frontendHost = frontendParsed.hostname || '127.0.0.1';

const webServers = [];
if (!useExternalBackend) {
  webServers.push({
    command: 'node ./scripts/start-test-backend.mjs',
    url: BACKEND_HEALTH_URL,
    reuseExistingServer: process.env.PW_REUSE_SERVER === 'true',
    timeout: 120_000,
    env: {
      ...process.env,
      FRONTEND_URL,
      BACKEND_URL,
    },
    stdout: 'pipe' as const,
    stderr: 'pipe' as const,
  });
}

webServers.push({
  command: `npx vite --port ${frontendPort} --strictPort --host ${frontendHost}`,
  cwd: '..',
  url: FRONTEND_URL,
  reuseExistingServer: process.env.PW_REUSE_SERVER === 'true',
  timeout: 30_000,
  env: {
    ...process.env,
    VITE_API_BASE_URL: `${BACKEND_URL}/api/v1`,
  },
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  use: {
    baseURL: FRONTEND_URL,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    actionTimeout: 10_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: webServers,
});
