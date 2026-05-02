import { test, expect } from "./two-tab.fixture.js";
import { dismissBlockingOverlays, ensureLoggedInBoth } from "./helpers/auth.js";
import {
  discoverRecipesTabButton,
  discoverTabButton,
  recipeCardButton,
  shoppingToggleButton,
} from "./helpers/selectors.js";
import {
  readFirstRecipeTitle,
  readShopState,
  waitForRecipeVisible,
  waitForShopState,
} from "./helpers/waits.js";

test.describe("live-sync rapid switching", () => {
  test("rapid shopping toggles do not revert final state", async ({ twoTabs }) => {
    const { pageA, pageB } = twoTabs;
    await ensureLoggedInBoth(pageA, pageB);
    await dismissBlockingOverlays(pageA);
    await dismissBlockingOverlays(pageB);

    await discoverTabButton(pageA).click({ force: true });
    await discoverTabButton(pageB).click({ force: true });
    await discoverRecipesTabButton(pageA).click({ force: true });
    await discoverRecipesTabButton(pageB).click({ force: true });

    const recipeTitle = await readFirstRecipeTitle(pageA);
    await waitForRecipeVisible(pageB, recipeTitle);
    await recipeCardButton(pageA, recipeTitle).click();
    await recipeCardButton(pageB, recipeTitle).click();

    for (let i = 0; i < 5; i += 1) {
      await shoppingToggleButton(pageA).click({ force: true });
    }

    const expectedFinalState = await readShopState(pageA);
    await waitForShopState(pageA, expectedFinalState);
    await waitForShopState(pageB, expectedFinalState);

    await pageA.waitForTimeout(1800);
    await expect(await readShopState(pageA)).toBe(expectedFinalState);
    await expect(await readShopState(pageB)).toBe(expectedFinalState);

    // Cleanup (best effort) to keep test retries/reruns isolated.
    await shoppingToggleButton(pageA)
      .click({ force: true })
      .catch(() => {});
  });
});
