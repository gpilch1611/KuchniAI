import { test, expect } from "@playwright/test";

test("loads app shell and shows brand", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/KuchniAI/i);
  await expect(page.getByText("KuchniAI").first()).toBeVisible();
});

test("desktop nav exposes landmark for screen readers", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 720 });
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: /Główna nawigacja|Main navigation/ })
  ).toBeVisible();
});

test("checkout return query params do not break shell", async ({ page }) => {
  await page.goto("/?upgrade=success");
  await expect(page).toHaveTitle(/KuchniAI/i);
  await page.goto("/?upgrade=cancelled");
  await expect(page.getByText("KuchniAI").first()).toBeVisible();
});

/**
 * B-03 (audyt): gość vs zalogowany — widoczność zakładek zgodna z navModel (sess).
 * Desktop top nav celowo nie renderuje przycisku „Zaloguj” (tylko Odkryj + Rankingi).
 */
test("guest desktop nav shows Discover + Rankings but not My recipes tab", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 720 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: /Główna nawigacja|Main navigation/ });
  await expect(nav).toBeVisible({ timeout: 45_000 });
  await expect(nav.getByRole("button", { name: /Odkryj|Discover/i })).toBeVisible();
  await expect(nav.getByRole("button", { name: /Rankingi|Rankings/i })).toBeVisible();
  await expect(nav.getByRole("button", { name: /^(?:📖\s*)?(Moje|My)$/ })).toHaveCount(0);
});

test("guest mobile nav includes Login tab", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Odkryj|Discover/i })).toBeVisible({
    timeout: 45_000,
  });
  const nav = page
    .locator("nav")
    .filter({ has: page.getByRole("button", { name: /Odkryj|Discover/i }) })
    .first();
  await expect(nav.getByRole("button", { name: /Zaloguj|Login/i })).toBeVisible();
  await expect(nav.getByRole("button", { name: /^(?:📖\s*)?(Moje|My)$/ })).toHaveCount(0);
});
