import { test as base } from '@playwright/test';
import { dismissBlockingOverlays, ensureLoggedIn } from '../live-sync/helpers/auth.js';
import { waitForAppReady } from '../live-sync/helpers/waits.js';

/**
 * Extends default test with:
 * - `context`: skips onboarding modal via localStorage
 * - `loggedInPage`: desktop viewport, navigated to `/`, signed in with E2E_* creds
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      try {
        localStorage.setItem('kai_onboard', '1');
      } catch {}
    });
    await use(context);
  },
  loggedInPage: async ({ page }, use) => {
    await page.setViewportSize({ width: 1100, height: 720 });
    await page.goto('/');
    await waitForAppReady(page);
    await dismissBlockingOverlays(page);
    await ensureLoggedIn(page, { verifyUi: true });
    await use(page);
  },
});
