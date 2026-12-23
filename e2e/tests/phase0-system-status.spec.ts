import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, TEST_HEALTH_URL } from '../fixtures/healthFixture';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultBackendScreenshots = path.resolve(currentDir, '../../../backend/docs/screenshots');
const screenshotsDir = process.env.SCREENSHOTS_DIR
  ? path.resolve(process.env.SCREENSHOTS_DIR)
  : fs.existsSync(path.resolve(currentDir, '../../../backend/docs'))
    ? defaultBackendScreenshots
    : path.resolve(currentDir, '../screenshots');

test.describe('Phase 0 Regression — System Setup & Status Page (/status)', () => {
  test('TC00-01: [LIVE] Frontend status page loads successfully', async ({ page }) => {
    const response = await page.goto('/status');
    expect(response).not.toBeNull();
    expect(response!.status()).toBeLessThan(400);
    await expect(page.locator('#root')).toBeVisible();
    await expect(page.getByTestId('status-frontend')).toBeVisible();
  });

  test('TC00-02: [LIVE] Project title and team identity are visible', async ({ page }) => {
    await page.goto('/status');
    await expect(
      page.getByRole('heading', { name: 'AI-Powered Prep & Deploy Portal' }),
    ).toBeVisible();
    await expect(page.getByText('Team Tech Titans').first()).toBeVisible();
  });

  test('TC00-03: [LIVE] Backend health API returns HTTP 200 with expected schema', async ({
    request,
  }) => {
    const response = await request.get(TEST_HEALTH_URL);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ status: 'UP', application: 'Prep & Deploy Portal' });
    expect(body).toHaveProperty('database');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
  });

  test('TC00-04: [LIVE] Actual database connectivity verified through health API', async ({
    request,
  }) => {
    const response = await request.get(TEST_HEALTH_URL);
    expect(response.status()).toBe(200);
    const rawText = await response.text();
    const body = JSON.parse(rawText);
    expect(body.status).toBe('UP');
    expect(body.database).toBe('CONNECTED');
    expect(rawText).not.toContain('jdbc:');
    expect(rawText.toLowerCase()).not.toContain('password');
  });

  test('TC00-05: [LIVE] UI displays connected status from live test backend', async ({ page }) => {
    await page.goto('/status');
    await expect(page.getByTestId('status-frontend')).toContainText('Active');
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
    await expect(page.getByTestId('status-database')).toContainText('Connected');
    await expect(page.getByTestId('health-error-alert')).toHaveCount(0);
  });

  test('TC00-06: [LIVE] Refresh button triggers another health API request', async ({ page }) => {
    let healthRequestCount = 0;
    page.on('request', (req) => {
      if (req.url() === TEST_HEALTH_URL && req.method() === 'GET') {
        healthRequestCount += 1;
      }
    });
    await page.goto('/status');
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
    const before = healthRequestCount;

    const resPromise = page.waitForResponse(
      (res) => res.url() === TEST_HEALTH_URL && res.request().method() === 'GET',
    );
    await page.getByRole('button', { name: 'Refresh Status' }).click();
    expect((await resPromise).status()).toBe(200);
    expect(healthRequestCount).toBeGreaterThan(before);
  });

  test('TC00-07: [SIMULATED FAILURE] Shows backend error state when API is unavailable', async ({
    page,
  }) => {
    await page.route(TEST_HEALTH_URL, async (route) => route.abort('connectionrefused'));
    await page.goto('/status');
    await expect(page.getByTestId('health-error-alert')).toContainText('Backend service unavailable');
    await expect(page.getByTestId('status-backend')).toContainText('Disconnected');
    await expect(page.getByTestId('status-database')).toContainText('Unavailable');
  });

  test('TC00-08: [SIMULATED FAILURE] Shows database error state on HTTP 503 payload', async ({
    page,
  }) => {
    await page.route(TEST_HEALTH_URL, async (route) =>
      route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'DOWN',
          application: 'Prep & Deploy Portal',
          database: 'DISCONNECTED',
          timestamp: new Date().toISOString(),
        }),
      }),
    );
    await page.goto('/status');
    await expect(page.getByTestId('health-error-alert')).toContainText('Database connectivity failure');
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
    await expect(page.getByTestId('status-database')).toContainText('Disconnected');
  });

  test('TC00-09: [SIMULATED DELAY] Displays loading state while health request is pending', async ({
    page,
  }) => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(TEST_HEALTH_URL, async (route) => {
      await gate;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'UP',
          application: 'Prep & Deploy Portal',
          database: 'CONNECTED',
          timestamp: new Date().toISOString(),
        }),
      });
    });
    await page.goto('/status');
    await expect(page.getByTestId('health-loading')).toBeVisible();
    await expect(page.getByTestId('refresh-status-btn')).toBeDisabled();
    release();
    await expect(page.getByTestId('health-loading')).toHaveCount(0);
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
  });

  test('TC00-10: [LIVE] Responsive layout at desktop and mobile viewports', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/status');
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
    ).toBe(false);
    if (process.env.CAPTURE_SCREENSHOTS === 'true') {
      await page.screenshot({ path: path.join(screenshotsDir, 'phase0-desktop.png'), fullPage: true });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
    ).toBe(false);
  });

  test('TC00-11: [LIVE] No unexpected console or network errors on status page', async ({
    page,
    diagnostics,
  }) => {
    await page.goto('/status');
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  });

  test('TC00-12: [SIMULATED FAILURE -> LIVE RECOVERY] Recovers cleanly after retry', async ({
    page,
  }) => {
    await page.route(TEST_HEALTH_URL, async (route) => route.abort('connectionrefused'));
    await page.goto('/status');
    await expect(page.getByTestId('status-backend')).toContainText('Disconnected');
    await page.unroute(TEST_HEALTH_URL);
    await page.getByRole('button', { name: 'Retry Check' }).click();
    await expect(page.getByTestId('status-backend')).toContainText('Connected');
    await expect(page.getByTestId('status-database')).toContainText('Connected');
  });
});
