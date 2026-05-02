import { addComment, deleteComment, getPublicRecipe, rateRecipe, toggleLike } from "../lib/api.js";

export function usePublicRecipeInteractions(config) {
  const updPub = async (id, patch) => {
    const current = (config.pub || []).find((r) => r.id === id);
    if (!current) return;

    let updated = null;
    if (patch.likes !== undefined) {
      updated = await toggleLike(id);
    } else if (patch.ratings !== undefined && config.sess) {
      const val = patch.ratings[config.sess.id];
      if (val != null) updated = await rateRecipe(id, val);
    } else if (patch.comments !== undefined && config.sess) {
      const prev = current.comments || [];
      const next = patch.comments || [];
      if (next.length > prev.length) {
        const newC = next.find((c) => !prev.some((pc) => pc.id === c.id));
        if (newC) updated = await addComment(id, newC.text, config.sess.username);
      } else if (next.length < prev.length) {
        const removed = prev.find((c) => !next.some((nc) => nc.id === c.id));
        if (removed) updated = await deleteComment(removed.id, id);
      }
    }

    if (!updated) updated = await getPublicRecipe(id);
    if (!updated) return;
    config.setPub((ps) => ps.map((r) => (r.id === id ? updated : r)));
  };

  return { updPub };
}
