import { useEffect } from 'react';
import {
  getAiHistory,
  getCurrentUser,
  getFavorites,
  getMyRecipes,
  getNotifSeenAt,
  getPublicRecipes,
} from '../lib/api.js';
import { refreshMyCommentsCount } from './useNotificationsState.js';

export function useAppBootstrap(config) {
  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        config.archiveDayNut();
        const pubR = await getPublicRecipes();
        if (!alive) return;
        config.setPub(pubR);

        const sessionUser = await getCurrentUser();
        if (!alive) return;

        if (sessionUser) {
          await config.syncProfileMetaToLocal(sessionUser.id);
          if (!alive) return;

          config.setSess(sessionUser);
          config.setView('my');

          const [myRecipes, favorites, notifSeenAt, aiHistory] = await Promise.all([
            getMyRecipes(),
            getFavorites(),
            getNotifSeenAt(sessionUser.id),
            getAiHistory(sessionUser.id),
          ]);
          if (!alive) return;

          config.setPriv(myRecipes);
          config.setFavs(favorites);
          config.setNs(notifSeenAt);
          config.setAiHist(aiHistory);

          const notificationsCount = refreshMyCommentsCount(pubR, sessionUser, notifSeenAt);
          config.setNc(notificationsCount);
        } else {
          config.setSess(false);
        }

        config.setBootErr('');
      } catch (error) {
        if (!alive) return;
        config.setPub([]);
        config.setSess(false);
        config.setBootErr('Brak konfiguracji Supabase (.env) albo błąd połączenia.');
        console.error('App bootstrap failed', error);
      } finally {
        if (!alive) return;
        config.setAppReady(true);
      }
    })();

    return () => {
      alive = false;
    };
  }, [
    config.archiveDayNut,
    config.setPub,
    config.setSess,
    config.setView,
    config.setPriv,
    config.setFavs,
    config.setNs,
    config.setAiHist,
    config.setNc,
    config.setBootErr,
    config.setAppReady,
    config.syncProfileMetaToLocal,
  ]);
}
