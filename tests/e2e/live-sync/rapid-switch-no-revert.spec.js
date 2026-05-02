import { test, expect } from './two-tab.fixture.js';
import { dismissBlockingOverlays, ensureLoggedInBoth } from './helpers/auth.js';
import {
  discoverRecipesTabButton,
  discoverTabButton,
  recipeCardButton,
  shoppingToggleButton,
} from './helpers/selectors.js';
import { readFirstRecipeTitle, readShopState, waitForRecipeVisible, waitForShopState } from './helpers/waits.js';

test.describe('live-sync rapid switching', () => {
  test('rapid shopping toggles do not revert final state', async ({ twoTabs }) => {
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

    // #region agent log
    fetch('http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'670173'},body:JSON.stringify({sessionId:'670173',runId:'pre-fix-1',hypothesisId:'H5',location:'tests/e2e/live-sync/rapid-switch-no-revert.spec.js:27',message:'Before rapid shopping toggles',data:{recipeTitle,initialA:await readShopState(pageA),initialB:await readShopState(pageB),labelA:(await shoppingToggleButton(pageA).innerText()).trim(),labelB:(await shoppingToggleButton(pageB).innerText()).trim()},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    for (let i = 0; i < 5; i += 1) {
      await shoppingToggleButton(pageA).click({ force: true });
    }

    const expectedFinalState = await readShopState(pageA);
    // #region agent log
    fetch('http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'670173'},body:JSON.stringify({sessionId:'670173',runId:'pre-fix-1',hypothesisId:'H5',location:'tests/e2e/live-sync/rapid-switch-no-revert.spec.js:34',message:'After rapid shopping toggles',data:{expectedFinalState,stateA:await readShopState(pageA),stateB:await readShopState(pageB),labelA:(await shoppingToggleButton(pageA).innerText()).trim(),labelB:(await shoppingToggleButton(pageB).innerText()).trim()},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    await waitForShopState(pageA, expectedFinalState);
    await waitForShopState(pageB, expectedFinalState);

    await pageA.waitForTimeout(1800);
    await expect(await readShopState(pageA)).toBe(expectedFinalState);
    await expect(await readShopState(pageB)).toBe(expectedFinalState);

    // Cleanup (best effort) to keep test retries/reruns isolated.
    await shoppingToggleButton(pageA).click({ force: true }).catch(() => {});
  });
});
