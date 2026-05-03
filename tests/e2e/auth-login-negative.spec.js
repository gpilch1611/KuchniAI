import { test as base, expect } from '@playwright/test';
import {
  dismissBlockingOverlays,
  fillAndSubmitLogin,
  getNegativeLoginCreds,
  hasSessionToken,
  LOGIN_ERROR_TEXT_RX,
} from './live-sync/helpers/auth.js';
import { waitForAppReady } from './live-sync/helpers/waits.js';

const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      try {
        localStorage.setItem('kai_onboard', '1');
      } catch {}
    });
    await use(context);
  },
});

test.describe('auth login negative', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(({}, testInfo) => {
    if (!getNegativeLoginCreds()) testInfo.skip();
  });

  test('shows error for wrong password and does not create session', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 720 });
    await page.goto('/');
    await waitForAppReady(page);
    await dismissBlockingOverlays(page);
    const creds = getNegativeLoginCreds();
    await fillAndSubmitLogin(page, creds.username, creds.wrongPassword);
    await expect(page.getByText(LOGIN_ERROR_TEXT_RX)).toBeVisible({ timeout: 15_000 });
    expect(await hasSessionToken(page)).toBe(false);
  });
});
