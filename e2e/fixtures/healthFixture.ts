import { test as base, expect } from '@playwright/test';

const backendOrigin = (process.env.BACKEND_URL || 'http://127.0.0.1:8081').replace(/\/+$/, '');
export const TEST_API_BASE_URL = `${backendOrigin}/api/v1`;
export const TEST_HEALTH_URL = `${TEST_API_BASE_URL}/health`;

export interface BrowserDiagnostics {
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
}

export const test = base.extend<{ diagnostics: BrowserDiagnostics }>({
  diagnostics: async ({ page }, use) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedRequests: string[] = [];

    page.on('console', (message) => {
      if (message.type() === 'error') {
        consoleErrors.push(message.text());
      }
    });

    page.on('pageerror', (error) => {
      pageErrors.push(error.message);
    });

    page.on('response', (response) => {
      if (response.status() >= 400) {
        failedRequests.push(`${response.status()} ${response.url()}`);
      }
    });

    await use({ consoleErrors, pageErrors, failedRequests });
  },
});

export { expect };
