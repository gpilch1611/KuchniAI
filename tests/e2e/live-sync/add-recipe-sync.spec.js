import { test } from './two-tab.fixture.js';
import { dismissBlockingOverlays, ensureLoggedInBoth } from './helpers/auth.js';
import {
  addManualButton,
  addRecipeButton,
  manualFirstStepInput,
  manualIngredientAmountInput,
  manualIngredientNameInput,
  manualTitleInput,
  myTabButton,
  recipeCardButton,
  saveRecipeButton,
} from './helpers/selectors.js';
import { waitForRecipeVisible } from './helpers/waits.js';

test.describe('live-sync add recipe', () => {
  test('new manual recipe appears in the second tab', async ({ twoTabs }) => {
    const { pageA, pageB } = twoTabs;
    await ensureLoggedInBoth(pageA, pageB);
    await dismissBlockingOverlays(pageA);
    await dismissBlockingOverlays(pageB);

    await myTabButton(pageA).click({ force: true });
    await myTabButton(pageB).click({ force: true });

    const title = `Live Sync ${Date.now()}`;
    // #region agent log
    fetch('http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'670173'},body:JSON.stringify({sessionId:'670173',runId:'pre-fix-1',hypothesisId:'H1',location:'tests/e2e/live-sync/add-recipe-sync.spec.js:27',message:'Before add recipe click',data:{urlA:pageA.url(),urlB:pageB.url(),addBtnCountA:await pageA.locator('button:has-text("Dodaj"), button:has-text("Add"), button:has-text("+"), [role="button"]:has-text("+"), [aria-label*="Dodaj" i], [aria-label*="Add" i]').count()},timestamp:Date.now()})}).catch(()=>{});
    // #endregion
    await addRecipeButton(pageA).click();
    await addManualButton(pageA).click();

    await manualTitleInput(pageA).fill(title);
    await manualIngredientNameInput(pageA).first().fill('Test ingredient');
    await manualIngredientAmountInput(pageA).first().fill('120');
    await manualFirstStepInput(pageA).fill('Mix and cook for e2e sync test.');
    await saveRecipeButton(pageA).click();

    await waitForRecipeVisible(pageA, title);
    await waitForRecipeVisible(pageB, title);

    // Cleanup: remove created recipe to keep reruns stable.
    await recipeCardButton(pageA, title).click();
    pageA.once('dialog', (dialog) => dialog.accept());
    await pageA.getByRole('button', { name: /Usuń|Delete/i }).first().click();
  });
});
