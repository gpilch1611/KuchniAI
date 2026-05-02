import { test, expect } from "./two-tab.fixture.js";
import { dismissBlockingOverlays, ensureLoggedInBoth } from "./helpers/auth.js";
import {
  cartButton,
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
  waitForTextVisible,
} from "./helpers/waits.js";

test.describe("live-sync shopping", () => {
  test("syncs shopping-list membership across two tabs", async ({ twoTabs }) => {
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

    await shoppingToggleButton(pageA).click({ force: true });
    const expectedInList = await readShopState(pageA);
    await waitForShopState(pageA, expectedInList);
    await waitForShopState(pageB, expectedInList);

    await cartButton(pageB).click();
    await waitForTextVisible(
      pageB,
      new RegExp(recipeTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
    );
    await expect(pageB.getByText(/Przepisy w liście:|Recipes in list:/i)).toBeVisible();

    // Cleanup (best effort) to reduce cross-test coupling when reusing one account.
    await shoppingToggleButton(pageA)
      .click({ force: true })
      .catch(() => {});
  });
});
