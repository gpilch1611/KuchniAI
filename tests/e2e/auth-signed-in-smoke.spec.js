import { expect } from '@playwright/test';
import { isE2EConfigured } from './live-sync/helpers/auth.js';
import { test } from './fixtures/logged-in.js';

test.describe('auth signed-in smoke', () => {
  test.beforeEach(({ }, testInfo) => {
    if (!isE2EConfigured()) testInfo.skip();
  });

  test('desktop nav shows My tab, landmark nav, and header logout', async ({ loggedInPage }) => {
    const nav = loggedInPage.getByRole('navigation', {
      name: /Główna nawigacja|Main navigation/,
    });
    await expect(nav).toBeVisible({ timeout: 45_000 });
    await expect(nav.getByTestId('e2e-nav-my')).toBeVisible();
    await expect(nav.getByRole('button', { name: /Odkryj|Discover/i })).toBeVisible();
    await expect(
      loggedInPage.getByTestId('e2e-header-logout').or(loggedInPage.getByRole('button', { name: /Wyloguj|Log out/i })),
    ).toBeVisible();
  });
});
