import { signOut, getMyRecipes, getFavorites, getNotifSeenAt, getAiHistory } from "../lib/api.js";

const LOGOUT_ON_RELOAD_KEY = "kai_logout_on_reload";

export function useAppSessionActions(config) {
  const doLg = async (u, options = {}) => {
    const remember = options?.remember !== false;
    try {
      if (remember) localStorage.removeItem(LOGOUT_ON_RELOAD_KEY);
      else localStorage.setItem(LOGOUT_ON_RELOAD_KEY, "1");
    } catch {
      void 0;
    }
    try {
      await config.syncProfileMetaToLocal(u.id);
      config.setSess(u);
      config.setView("my");
      config.setShowAuth(null);
      const [priv, favs, nsv, aiHist] = await Promise.all([
        getMyRecipes(),
        getFavorites(),
        getNotifSeenAt(u.id),
        getAiHistory(u.id),
      ]);
      config.setPriv(priv);
      config.setFavs(favs);
      config.setNs(nsv);
      config.setAiHist(aiHist);
    } catch (e) {
      if (typeof console !== "undefined" && console.error) console.error("[doLg]", e);
      config.setSess(u);
      config.setView("my");
      config.setShowAuth(null);
      config.setPriv([]);
      config.setFavs([]);
      config.setNs(0);
      config.setAiHist([]);
    }
    if (!config.getOnboarded()) {
      setTimeout(() => config.setShowOnboard(true), 500);
    }
  };

  const doOut = async () => {
    await signOut();
    config.setSess(false);
    config.setPriv([]);
    config.setFavs([]);
    config.setView("dis");
    config.setSelId(null);
    config.setSelT(null);
    config.setNc(0);
    config.setAiHist([]);
  };

  const onUpgraded = async (newSess) => {
    config.setSess(newSess);
    config.setShowSub(false);
  };

  return { doLg, doOut, onUpgraded };
}
