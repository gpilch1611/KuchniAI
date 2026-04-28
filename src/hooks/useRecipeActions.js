import {
  addRecipe,
  deleteRecipe,
  getPublicRecipes,
  shareRecipe,
  unshareRecipe,
  updateRecipe,
} from '../lib/api.js';

export function useRecipeActions(config) {
  const refPub = async () => {
    const r = await getPublicRecipes();
    config.setPub(r);
  };

  const addPr = async r => {
    const added = await addRecipe({ ...r, authorName: config.sess.username });
    config.setPriv(p => [added, ...p]);
    config.setSelId(added.id);
    config.setSelT('pr');
    config.setView('my');
    void config.prewarmEnglishRecipeTranslation(added);
  };

  const updPr = async (id, p) => {
    const updated = await updateRecipe(id, p);
    config.setPriv(pp => pp.map(r => (r.id === id ? updated : r)));
    void config.prewarmEnglishRecipeTranslation(updated);
  };

  const delPr = async id => {
    await deleteRecipe(id);
    config.setPriv(pp => pp.filter(r => r.id !== id));
    config.setSelId(null);
    config.setSelT(null);
  };

  const doShr = async r => {
    await shareRecipe(r.id, config.sess.username);
    await updPr(r.id, { isPublished: true });
    await refPub();
  };

  const doUns = async r => {
    await unshareRecipe(r.id);
    await updPr(r.id, { isPublished: false });
    await refPub();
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
