import { test, expect } from '@playwright/test';

test('loads app shell and shows brand', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/KuchniAI/i);
  await expect(page.getByText('KuchniAI').first()).toBeVisible();
});
