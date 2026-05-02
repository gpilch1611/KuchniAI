import { test, expect } from "./two-tab.fixture.js";
import { dismissBlockingOverlays, ensureLoggedInBoth } from "./helpers/auth.js";
import {
  commentInput,
  discoverRecipesTabButton,
  discoverTabButton,
  favoriteToggleButton,
  recipeCardButton,
  sendCommentButton,
} from "./helpers/selectors.js";
import { readFirstRecipeTitle, waitForRecipeVisible, waitForTextVisible } from "./helpers/waits.js";

test.describe("live-sync interactions", () => {
  test("comment and favorite state sync between tabs", async ({ twoTabs }) => {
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

    const commentText = `live-sync-${Date.now()}`;
    await commentInput(pageA).fill(commentText);
    await sendCommentButton(pageA).click();
    await waitForTextVisible(pageB, commentText);

    const initialFavoriteLabelA = (await favoriteToggleButton(pageA).innerText()).trim();
    const initialFavoriteLabelB = (await favoriteToggleButton(pageB).innerText()).trim();
    await favoriteToggleButton(pageA).click({ force: true });
    const targetFavoriteLabel = (await favoriteToggleButton(pageA).innerText()).trim();
    await expect
      .poll(async () => (await favoriteToggleButton(pageB).innerText()).trim(), {
        message: "Waiting for favorite state to match first tab",
        timeout: 30_000,
      })
      .toBe(targetFavoriteLabel);

    // Cleanup: keep favorite baseline stable for subsequent runs.
    await favoriteToggleButton(pageA).click({ force: true });
    const restoredFavoriteLabel = (await favoriteToggleButton(pageA).innerText()).trim();
    await expect
      .poll(async () => (await favoriteToggleButton(pageB).innerText()).trim(), {
        message: "Waiting for favorite state cleanup sync",
        timeout: 30_000,
      })
      .toBe(restoredFavoriteLabel || initialFavoriteLabelA);
  });
});
