import { test, expect } from './two-tab.fixture.js';
import { dismissBlockingOverlays, ensureLoggedInBoth } from './helpers/auth.js';
import {
  cartButton,
  discoverRecipesTabButton,
  discoverTabButton,
  recipeCardButton,
  shoppingToggleButton,
} from './helpers/selectors.js';
import {
  readFirstRecipeTitle,
  readShopState,
  waitForRecipeVisible,
  waitForShopState,
  waitForTextVisible,
} from './helpers/waits.js';

test.describe('live-sync shopping', () => {
  test('syncs shopping-list membership across two tabs', async ({ twoTabs }) => {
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
    fetch('http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'670173'},body:JSON.stringify({sessionId:'670173',runId:'pre-fix-1',hypothesisId:'H3',location:'tests/e2e/live-sync/shopping-sync.spec.js:30',message:'Before shopping toggle click',data:{recipeTitle,shopStateA:await readShopState(pageA),shopStateB:await readShopState(pageB),shopLabelA:(await shoppingToggleButton(pageA).innerText()).trim(),shopLabelB:(await shoppingToggleButton(pageB).innerText()).trim()},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    await shoppingToggleButton(pageA).click({ force: true });
    const expectedInList = await readShopState(pageA);
    // #region agent log
    fetch('http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'670173'},body:JSON.stringify({sessionId:'670173',runId:'pre-fix-1',hypothesisId:'H3',location:'tests/e2e/live-sync/shopping-sync.spec.js:34',message:'After shopping toggle click',data:{expectedInList,shopStateA:await readShopState(pageA),shopStateB:await readShopState(pageB),shopLabelA:(await shoppingToggleButton(pageA).innerText()).trim(),shopLabelB:(await shoppingToggleButton(pageB).innerText()).trim()},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    await waitForShopState(pageA, expectedInList);
    await waitForShopState(pageB, expectedInList);

    await cartButton(pageB).click();
    // #region agent log
    fetch('http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'670173'},body:JSON.stringify({sessionId:'670173',runId:'pre-fix-1',hypothesisId:'H4',location:'tests/e2e/live-sync/shopping-sync.spec.js:43',message:'After opening cart in tab B',data:{shopStateB:await readShopState(pageB),shopLabelB:(await shoppingToggleButton(pageB).innerText()).trim()},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    await waitForTextVisible(pageB, new RegExp(recipeTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    await expect(pageB.getByText(/Przepisy w liście:|Recipes in list:/i)).toBeVisible();

    // Cleanup (best effort) to reduce cross-test coupling when reusing one account.
    await shoppingToggleButton(pageA).click({ force: true }).catch(() => {});
  });
});
