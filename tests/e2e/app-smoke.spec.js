import { test, expect } from '@playwright/test';

test('loads app shell and shows brand', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/KuchniAI/i);
  await expect(page.getByText('KuchniAI').first()).toBeVisible();
});

test('desktop nav exposes landmark for screen readers', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 720 });
  await page.goto('/');
  await expect(page.getByRole('navigation', { name: /Główna nawigacja|Main navigation/ })).toBeVisible();
});

test('checkout return query params do not break shell', async ({ page }) => {
  await page.goto('/?upgrade=success');
  await expect(page).toHaveTitle(/KuchniAI/i);
  await page.goto('/?upgrade=cancelled');
  await expect(page.getByText('KuchniAI').first()).toBeVisible();
});
