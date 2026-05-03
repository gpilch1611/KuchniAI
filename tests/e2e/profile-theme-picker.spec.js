import { expect } from '@playwright/test';
import { isE2EConfigured } from './live-sync/helpers/auth.js';
import { test } from './fixtures/logged-in.js';

test.describe('app theme picker', () => {
  test.describe.configure({ mode: 'serial' });

  test.beforeEach(({}, testInfo) => {
    if (!isE2EConfigured()) testInfo.skip();
  });

  test('shows app theme section on profile', async ({ loggedInPage }) => {
    test.setTimeout(120_000);
    await loggedInPage.getByRole('button', { name: /Profil|Profile/i }).click();
    await expect(loggedInPage.getByTestId('app-theme-section')).toBeVisible({
      timeout: 45_000,
    });
    await expect(
      loggedInPage.getByText(/Motyw aplikacji|App theme/).first(),
    ).toBeVisible();
    await loggedInPage.getByTestId('app-theme-profile-toggle').click();
    await expect(loggedInPage.getByTestId('app-theme-section-content')).toBeVisible();
  });
});
