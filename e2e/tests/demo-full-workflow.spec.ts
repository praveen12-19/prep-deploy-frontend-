import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../fixtures/healthFixture';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const defaultBackendScreenshots = path.resolve(currentDir, '../../../backend/docs/screenshots');
const screenshotsDir = process.env.SCREENSHOTS_DIR
  ? path.resolve(process.env.SCREENSHOTS_DIR)
  : fs.existsSync(path.resolve(currentDir, '../../../backend/docs'))
    ? defaultBackendScreenshots
    : path.resolve(currentDir, '../screenshots');
const capture = () => process.env.CAPTURE_SCREENSHOTS === 'true';

async function loginAs(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByTestId('login-submit').click();
}

test.describe.serial('Prep & Deploy Complete Demo Workflow (E2E)', () => {
  test('01-05: Authentication, invalid login, RBAC, logout, and session restore', async ({
    page,
    diagnostics,
  }) => {
    // Root redirects unauthenticated user to /login
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Sign in to Portal' })).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-01-login.png'), fullPage: true });
    }

    // Invalid login shows clear error
    await page.getByLabel('Email address').fill('admin@techtitans.demo');
    await page.getByLabel('Password', { exact: true }).fill('WrongPassword!');
    await page.getByTestId('login-submit').click();
    await expect(page.getByTestId('login-error')).toBeVisible();

    // Admin login succeeds
    await loginAs(page, 'admin@techtitans.demo', 'Admin@123');
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByTestId('kpi-total-associates')).toContainText('2');
    await expect(page.getByTestId('kpi-client-accounts')).toContainText('1');

    // Session persists after page reload
    await page.reload();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByTestId('kpi-total-associates')).toBeVisible();

    // Admin cannot accidentally stay on /associate (redirected back to /admin)
    await page.goto('/associate');
    await expect(page).toHaveURL(/\/admin$/);

    // Logout works
    await page.getByTestId('logout-btn').click();
    await expect(page).toHaveURL(/\/login$/);

    // Expect 1 intentional 401 from invalid login above; zero console errors/page errors
    expect(diagnostics.pageErrors).toEqual([]);
  });

  test('06-10: Admin dashboard, account config validation, edit, and assign associate', async ({
    page,
    diagnostics,
  }) => {
    await loginAs(page, 'admin@techtitans.demo', 'Admin@123');
    await expect(page).toHaveURL(/\/admin$/);
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-02-admin-dashboard.png'), fullPage: true });
    }

    // Client Accounts page
    await page.getByRole('link', { name: 'Client Accounts', exact: true }).click();
    await expect(page.getByText('ABC Banking Solutions').first()).toBeVisible();

    // Validate weightages != 100%
    await page.getByTestId('new-account-btn').click();
    await page.getByLabel('Client Account Name').fill('QA Test Bank');
    await page.getByLabel('Description').fill('Testing account weightage validation.');
    await page.getByLabel('Technology 1 weightage').fill('10');
    await page.getByTestId('save-account-btn').click();
    await expect(page.getByTestId('account-form-error')).toContainText('100%');

    // Fix weightage to 100% and save
    await page.getByLabel('Technology 1 weightage').fill('30');
    await page.getByTestId('save-account-btn').click();
    await expect(page.getByText('QA Test Bank').first()).toBeVisible();

    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-03-client-accounts.png'), fullPage: true });
    }

    // Assign Arjun (TT-EMP-101) to ABC Banking Solutions
    await page.getByRole('link', { name: 'Associates', exact: true }).click();
    const row = page.getByTestId('associate-row-TT-EMP-101');
    await expect(row).toBeVisible();
    await row.getByLabel('Select client account for Arjun').selectOption({ label: 'ABC Banking Solutions' });
    await page.getByTestId('assign-btn-TT-EMP-101').click();
    await expect(row).toContainText('ABC Banking Solutions');

    // Logout
    await page.getByTestId('logout-btn').click();
    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  });

  test('11-37: Complete Associate journey, agent collaboration, improvement loop, and escalation', async ({
    page,
    diagnostics,
  }) => {
    await loginAs(page, 'arjun@techtitans.demo', 'Associate@123');
    await expect(page).toHaveURL(/\/associate$/);
    await expect(page.getByText('ABC Banking Solutions').first()).toBeVisible();
    await expect(page.getByTestId('assoc-readiness-score')).toContainText('Not Evaluated');

    // Role-based protection: associate redirected off /admin
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/associate$/);
    await expect(page.getByTestId('continue-preparation-btn')).toBeVisible();

    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-04-associate-dashboard.png'), fullPage: true });
    }

    // 1. Skill Analysis diagnostic (deliberately select last option to trigger weak topics)
    await page.getByRole('link', { name: 'Skill Analysis', exact: true }).click();
    await page.getByTestId('start-diagnostic-btn').click();
    await expect(page.getByTestId('diag-q-1')).toBeVisible();
    for (let i = 1; i <= 8; i++) {
      await page.getByTestId(`diag-q-${i}`).locator('input[type="radio"]').last().check();
    }
    await page.getByTestId('submit-diagnostic-btn').click();
    await expect(page.getByTestId('diagnostic-results')).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-05-skill-analysis.png'), fullPage: true });
    }

    // 2. Quick Learn (verify auto-generated weak-topic content from Skill Profiling Agent!)
    await page.getByRole('link', { name: 'Quick Learn', exact: true }).click();
    await expect(page.getByTestId('mark-learning-complete-btn')).toBeVisible();
    await page.getByRole('button', { name: 'Flashcards' }).click();
    await page.getByRole('button', { name: 'Interview Preparation' }).click();
    await page.getByRole('button', { name: 'Notes' }).click();
    await page.getByTestId('mark-learning-complete-btn').click();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-06-quick-learn.png'), fullPage: true });
    }

    // 3. AI Mock Interview (4 turns)
    await page.getByRole('link', { name: 'Mock Interview', exact: true }).click();
    await page.getByTestId('start-interview-btn').click();
    await expect(page.getByTestId('interview-messages')).toBeVisible();
    for (let turn = 1; turn <= 4; turn++) {
      await expect(page.getByText(`Question ${turn} of 4`)).toBeVisible();
      await page.getByLabel('Your interview answer').fill(
        'In banking apps we use constructor injection, transactions, and clear error handling.',
      );
      await page.getByTestId('submit-interview-answer-btn').click();
    }
    await expect(page.getByTestId('interview-results')).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-07-mock-interview.png'), fullPage: true });
    }

    // 4. Adaptive MCQ Assessment (initial 8Q — pick last option for deterministic below-cutoff result)
    await page.getByRole('link', { name: 'Assessment', exact: true }).click();
    await page.getByTestId('start-assessment-btn').click();
    await expect(page.getByTestId('assessment-active-card')).toBeVisible();
    for (let step = 0; step < 8; step++) {
      await expect(page.getByText(`Question ${step + 1} of 8`)).toBeVisible();
      const card = page.getByTestId('assessment-active-card');
      await card.locator('input[type="radio"]').last().check();
      await page.getByTestId('next-question-btn').click();
    }
    await expect(page.getByTestId('assessment-results')).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-08-assessment-results.png'), fullPage: true });
    }

    // Before presentation, Readiness must show In Progress (incomplete mandatory evaluation)
    await page.getByRole('link', { name: 'My Readiness', exact: true }).click();
    await expect(page.getByTestId('final-readiness-value')).toContainText('In Progress');

    // 5. Presentation Evaluation (transcript-based)
    await page.getByRole('link', { name: 'Presentation', exact: true }).click();
    await page.getByLabel('Presentation Topic').fill('Digital Banking Backend Overview');
    await page.getByLabel('Transcript / Explanation').fill(
      'This short presentation outlines how a basic banking service accepts requests and saves records safely in a database.',
    );
    await page.getByTestId('submit-presentation-btn').click();
    await expect(page.getByTestId('presentation-results')).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-09-presentation.png'), fullPage: true });
    }

    // 6. Readiness now shows final score below cutoff & Cycle 1 active!
    await page.getByRole('link', { name: 'My Readiness', exact: true }).click();
    await expect(page.getByTestId('final-readiness-value')).toContainText('%');
    await expect(page.getByText('Needs Improvement').first()).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-10-readiness.png'), fullPage: true });
    }

    // 7. Complete Cycle 1 Quick Learn -> unlock & complete Targeted Reassessment
    // Complete Cycle 1 Quick Learn (wait for Completed state after each click)
    await page.getByRole('link', { name: 'Quick Learn', exact: true }).click();
    const learningButtons = page.locator('[data-testid^="learning-item-"]');
    await expect(learningButtons.first()).toBeVisible();
    const count = await learningButtons.count();
    for (let i = 0; i < count; i++) {
      await learningButtons.nth(i).click();
      const btn = page.getByTestId('mark-learning-complete-btn');
      if (await btn.isEnabled()) {
        await btn.click();
        await expect(btn).toBeDisabled();
      }
    }

    await page.getByRole('link', { name: 'Assessment', exact: true }).click();
    await expect(page.getByTestId('start-reassessment-btn')).toBeVisible();
    await page.getByTestId('start-reassessment-btn').click();
    await expect(page.getByTestId('assessment-active-card')).toBeVisible();
    // Answer targeted reassessment questions (read exact total and use web-first assertions)
    const activeCard = page.getByTestId('assessment-active-card');
    const cardText = await activeCard.innerText();
    const totalMatch = cardText.match(/Question\s+\d+\s+of\s+(\d+)/);
    const totalReassess = totalMatch ? Number(totalMatch[1]) : 4;
    for (let step = 0; step < totalReassess; step++) {
      await expect(activeCard).toContainText(`Question ${step + 1} of ${totalReassess}`);
      await activeCard.locator('input[type="radio"]').first().check();
      await page.getByTestId('next-question-btn').click();
    }
    await expect(page.getByTestId('assessment-results')).toBeVisible();

    // 8. Verify Associate navigation hides Agent Activity & report renders charts
    await expect(page.getByRole('link', { name: 'Agent Activity', exact: true })).toHaveCount(0);
    await page.goto('/associate/reports');
    await expect(page.getByTestId('readiness-report')).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-12-readiness-report.png'), fullPage: true });
    }

    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  });

  test('39-47: Admin monitors Agent Activity, views associate report, responsive layout, and unassigned isolation', async ({
    page,
    diagnostics,
  }) => {
    await loginAs(page, 'admin@techtitans.demo', 'Admin@123');
    await page.getByRole('link', { name: 'Agent Activity', exact: true }).click();
    await expect(page.getByTestId('agent-activity-list')).toBeVisible();
    await expect(page.getByText('Quick Learn Agent').first()).toBeVisible();
    await expect(page.getByText('Readiness Agent').first()).toBeVisible();
    if (capture()) {
      await page.screenshot({ path: path.join(screenshotsDir, 'demo-11-agent-activity.png'), fullPage: true });
    }

    await page.getByRole('link', { name: 'Readiness Reports', exact: true }).click();
    await expect(page.getByTestId('readiness-report')).toBeVisible();

    // Mobile responsive check on admin dashboard
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/admin');
    await expect(page.getByTestId('kpi-total-associates')).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    // Unassigned isolation check: Ananya (TT-EMP-102) sees Dashboard only + unassigned message
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByTestId('logout-btn').click();
    await loginAs(page, 'ananya@techtitans.demo', 'Associate@123');
    await expect(page.getByTestId('unassigned-associate-view')).toBeVisible();
    await expect(page.getByText('No Project Assigned Yet')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Skill Analysis', exact: true })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Agent Activity', exact: true })).toHaveCount(0);
    await page.goto('/associate/skill-analysis');
    await expect(page).toHaveURL(/\/associate$/);

    expect(diagnostics.consoleErrors).toEqual([]);
    expect(diagnostics.pageErrors).toEqual([]);
    expect(diagnostics.failedRequests).toEqual([]);
  });
});
