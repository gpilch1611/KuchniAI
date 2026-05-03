import { expect } from '@playwright/test';
import { isE2EConfigured } from './live-sync/helpers/auth.js';
import { test } from './fixtures/logged-in.js';

test.describe('app theme picker', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(({}, testInfo) => {
    if (!isE2EConfigured()) testInfo.skip();
  });

  test('opens app theme palette from profile tools', async ({ loggedInPage }) => {
    test.setTimeout(120_000);
    await loggedInPage.getByRole('navigation', { name: /Główna nawigacja|Main navigation/i }).getByRole('button', { name: /Profil|Profile/i }).click();
    await loggedInPage.getByTestId('app-theme-picker').click();
    await expect(loggedInPage.getByTestId('app-theme-section-content')).toBeVisible({
      timeout: 45_000,
    });
  });
});
