import {
  signOut,
  getMyRecipes,
  getFavorites,
  getNotifSeenAt,
  getAiHistory,
} from '../lib/api.js';

export function useAppSessionActions(config) {
  const doLg = async u => {
    await config.syncProfileMetaToLocal(u.id);
    config.setSess(u);
    config.setView('my');
    config.setShowAuth(null);
    config.setPriv(await getMyRecipes());
    config.setFavs(await getFavorites());
    const nsv = await getNotifSeenAt(u.id);
    config.setNs(nsv);
    config.setAiHist(await getAiHistory(u.id));
    if (!config.getOnboarded()) {
      setTimeout(() => config.setShowOnboard(true), 500);
    }
  };

  const doOut = async () => {
    await signOut();
    config.setSess(false);
    config.setPriv([]);
    config.setFavs([]);
    config.setView('dis');
    config.setSelId(null);
    config.setSelT(null);
    config.setNc(0);
    config.setAiHist([]);
  };

  const onUpgraded = async newSess => {
    config.setSess(newSess);
    config.setShowSub(false);
  };

  return { doLg, doOut, onUpgraded };
}
