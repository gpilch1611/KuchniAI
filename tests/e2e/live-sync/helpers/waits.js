import { expect } from "../../live-sync/two-tab.fixture.js";
import { anyRecipeCardButtons, recipeCardButton, shoppingToggleButton } from "./selectors.js";

export async function waitForAppReady(page) {
  await expect(page.getByText("KuchniAI").first()).toBeVisible();
}

export async function waitForRecipesLoaded(page) {
  await expect
    .poll(async () => anyRecipeCardButtons(page).count(), {
      message: "Expected at least one recipe card",
      timeout: 20_000,
    })
    .toBeGreaterThan(0);
}

export async function readFirstRecipeTitle(page) {
  await waitForRecipesLoaded(page);
  const name = (await anyRecipeCardButtons(page).first().getAttribute("aria-label")) || "";
  return name.replace(/^Open recipe\s+/i, "").trim();
}

export async function waitForRecipeVisible(page, recipeTitle) {
  await expect
    .poll(async () => recipeCardButton(page, recipeTitle).count(), {
      message: `Waiting for recipe "${recipeTitle}"`,
      timeout: 25_000,
    })
    .toBeGreaterThan(0);
}

export async function waitForRecipeMissing(page, recipeTitle) {
  await expect
    .poll(async () => recipeCardButton(page, recipeTitle).count(), {
      message: `Waiting for recipe "${recipeTitle}" to disappear`,
      timeout: 20_000,
    })
    .toBe(0);
}

export async function waitForShopState(page, shouldBeInList) {
  await expect
    .poll(
      async () => {
        const btn = shoppingToggleButton(page);
        const inList = await btn.evaluate((el) => {
          const text = (el.textContent || "").trim();
          const ariaPressed = (el.getAttribute("aria-pressed") || "").toLowerCase() === "true";
          const dataState = (el.getAttribute("data-state") || "").toLowerCase();
          const semanticText = /w liście|in list/i.test(text);
          const semanticState = ariaPressed || dataState === "on" || dataState === "active";
          return semanticText || semanticState;
        });
        return inList;
      },
      {
        message: `Waiting for shopping state to become ${shouldBeInList ? "in-list" : "not-in-list"}`,
        timeout: 20_000,
      }
    )
    .toBe(shouldBeInList);
}

export async function readShopState(page) {
  const btn = shoppingToggleButton(page);
  return btn.evaluate((el) => {
    const text = (el.textContent || "").trim();
    const ariaPressed = (el.getAttribute("aria-pressed") || "").toLowerCase() === "true";
    const dataState = (el.getAttribute("data-state") || "").toLowerCase();
    const semanticText = /w liście|in list/i.test(text);
    const semanticState = ariaPressed || dataState === "on" || dataState === "active";
    return semanticText || semanticState;
  });
}

export async function waitForTextVisible(page, textOrRegex) {
  await expect(page.getByText(textOrRegex).first()).toBeVisible({ timeout: 20_000 });
}
