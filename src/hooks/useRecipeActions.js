import {
  addRecipe,
  deleteRecipe,
  getPublicRecipes,
  shareRecipe,
  unshareRecipe,
  updateRecipe,
} from "../lib/api.js";

const RECIPES_SYNC_KEY = "kai_recipes_sync_ping";

export function useRecipeActions(config) {
  const emitRecipesChanged = (recipeId = null) => {
    const payload = {
      at: Date.now(),
      userId: config.sess?.id || null,
      source: "recipe-actions",
      recipeId,
    };
    try {
      if (typeof BroadcastChannel !== "undefined") {
        const bc = new BroadcastChannel("kai_recipes_sync");
        bc.postMessage(payload);
        bc.close();
      }
    } catch {
      /* ignore */
    }
    try {
      localStorage.setItem(RECIPES_SYNC_KEY, JSON.stringify(payload));
    } catch {
      /* ignore */
    }
  };

  const refPub = async () => {
    const r = await getPublicRecipes();
    config.setPub(r);
  };

  const addPr = async (r) => {
    const added = await addRecipe({ ...r, authorName: config.sess.username });
    config.setPriv((p) => [added, ...p]);
    config.setSelId(added.id);
    config.setSelT("pr");
    config.setView("my");
    void config.prewarmEnglishRecipeTranslation(added);
    emitRecipesChanged(added?.id || null);
  };

  const updPr = async (id, p) => {
    const updated = await updateRecipe(id, p);
    config.setPriv((pp) => pp.map((r) => (r.id === id ? updated : r)));
    void config.prewarmEnglishRecipeTranslation(updated);
    emitRecipesChanged(updated?.id || id);
  };

  const delPr = async (id) => {
    await deleteRecipe(id);
    config.setPriv((pp) => pp.filter((r) => r.id !== id));
    config.setSelId(null);
    config.setSelT(null);
    emitRecipesChanged(id);
  };

  const doShr = async (r) => {
    await shareRecipe(r.id, config.sess.username);
    await updPr(r.id, { isPublished: true });
    await refPub();
    emitRecipesChanged(r.id);
  };

  const doUns = async (r) => {
    await unshareRecipe(r.id);
    await updPr(r.id, { isPublished: false });
    await refPub();
    emitRecipesChanged(r.id);
  };

  return {
    refPub,
    addPr,
    updPr,
    delPr,
    doShr,
    doUns,
  };
}
