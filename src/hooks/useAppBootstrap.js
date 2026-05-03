import { useEffect } from 'react';

import {

  getAiHistory,

  getCurrentUser,

  getFavorites,

  migrateLocalPlannerShopping,

  getMyRecipes,

  getNotifSeenAt,

  getPublicRecipes,

} from '../lib/api.js';

import { debugAgentLog } from '../lib/debugAgentLog.js';
import { patchOwnRecipesAuthorCardMeta } from '../lib/patchPubAuthorCardMeta.js';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

import { refreshMyCommentsCount } from './useNotificationsState.js';

const BOOT_TIMEOUT_MS = {
  publicFeed: 8000,
  session: 6000,
  profileSync: 8000,
  migration: 10000,
  userData: 10000,
};

function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`BOOT_TIMEOUT:${label}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function getBootErrorMessage(error) {
  const msg = String(error?.message || '');
  if (msg.includes('BOOT_TIMEOUT:publicFeed')) return 'Przekroczono czas ładowania feedu publicznego.';
  if (msg.includes('BOOT_TIMEOUT:session')) return 'Przekroczono czas sprawdzania sesji.';
  if (msg.includes('BOOT_TIMEOUT:profileSync')) return 'Przekroczono czas synchronizacji profilu.';
  if (msg.includes('BOOT_TIMEOUT:migration')) return 'Przekroczono czas migracji danych lokalnych.';
  if (msg.includes('BOOT_TIMEOUT:userData')) return 'Przekroczono czas ładowania danych użytkownika.';
  return 'Brak konfiguracji Supabase (.env) albo błąd połączenia.';
}



export function useAppBootstrap(config) {
  useEffect(() => {

    let alive = true;



    (async () => {

      try {
        config.setBootStatus?.({
          publicFeed: 'loading',
          session: 'loading',
          userData: 'idle',
        });

        config.archiveDayNut();

        /** Restore JWT into the Supabase client before the first public feed (authorCardMeta + RLS depend on role). */
        let prePubSess = null;
        if (isSupabaseConfigured) {
          try {
            const { data } = await supabase.auth.getSession();
            prePubSess = data?.session ?? null;
          } catch {
            /* ignore */
          }
        }
        // #region agent log
        debugAgentLog({
          location: 'useAppBootstrap.js',
          message: 'pre_pub_session',
          data: {
            hasJwt: !!prePubSess?.access_token,
            uid: prePubSess?.user?.id ? String(prePubSess.user.id).slice(0, 8) : '',
          },
          hypothesisId: 'H_boot_order',
        });
        // #endregion

        const sessionUser = await withTimeout(
          getCurrentUser(),
          BOOT_TIMEOUT_MS.session,
          'session'
        );

        if (!alive) return;

        if (sessionUser) {
          config.setSess(sessionUser);
          config.setBootStatus?.((prev) => ({ ...(prev || {}), session: 'ok', userData: 'loading' }));
        } else {
          config.setSess(false);
          config.setBootStatus?.((prev) => ({ ...(prev || {}), session: 'guest', userData: 'idle' }));
        }

        config.setBootStatus?.((prev) => ({ ...(prev || {}), publicFeed: 'loading' }));

        const pubR = await withTimeout(
          getPublicRecipes(),
          BOOT_TIMEOUT_MS.publicFeed,
          'publicFeed'
        );

        if (!alive) return;

        config.setPub(pubR);
        // #region agent log
        if (pubR?.length) {
          const s0 = pubR[0];
          debugAgentLog({ location: 'useAppBootstrap.js', message: 'pub_loaded', data: { pubN: pubR.length, t0: s0?.authorCardMeta?.profileTheme, aid0: s0?.authorId }, hypothesisId: 'H5' });
        }
        // #endregion
        config.setBootStatus?.((prev) => ({ ...(prev || {}), publicFeed: 'ok' }));

        if (sessionUser) {

          const mergedProf = await withTimeout(
            config.syncProfileMetaToLocal(sessionUser.id),
            BOOT_TIMEOUT_MS.profileSync,
            'profileSync'
          );

          if (!alive) return;

          patchOwnRecipesAuthorCardMeta(config.setPub, sessionUser.id, mergedProf || {});



          const localSnapshot = {

            planner: {

              plan: config.getPlanLocal(),

              done: config.getPlanDoneLocal(),

              hist: config.getPlanHistLocal(),

            },

            shopping: config.getShoppingStateLocal(),

          };

          const migration = await withTimeout(
            migrateLocalPlannerShopping(localSnapshot),
            BOOT_TIMEOUT_MS.migration,
            'migration'
          );

          if (!alive) return;

          if (migration?.planner?.available) {

            config.savePlanLocal(migration.planner.plan || {});

            config.savePlanDoneLocal(migration.planner.done || {});

            config.savePlanHistLocal(migration.planner.hist || []);

          }

          if (migration?.shopping?.available) {

            const remoteRecipes = migration.shopping.recipes || [];

            const remoteChecked = migration.shopping.checked || {};

            config.saveShoppingStateLocal({ recipes: remoteRecipes, checked: remoteChecked });

            config.setShopList(remoteRecipes);

            config.setShopChecked(remoteChecked);

          }

          config.setView('my');



          const [myRecipes, favorites, notifSeenAt, aiHistory] = await withTimeout(
            Promise.all([
              getMyRecipes(),
              getFavorites(),
              getNotifSeenAt(sessionUser.id),
              getAiHistory(sessionUser.id),
            ]),
            BOOT_TIMEOUT_MS.userData,
            'userData'
          );

          if (!alive) return;



          config.setPriv(myRecipes);

          config.setFavs(favorites);

          config.setNs(notifSeenAt);

          config.setAiHist(aiHistory);



          const notificationsCount = refreshMyCommentsCount(pubR, sessionUser, notifSeenAt);

          config.setNc(notificationsCount);
          config.setBootStatus?.((prev) => ({ ...(prev || {}), userData: 'ok' }));

        }



        config.setBootErr('');

      } catch (error) {

        if (!alive) return;

        config.setPub([]);

        config.setSess(false);

        config.setBootErr(getBootErrorMessage(error));
        config.setBootStatus?.({
          publicFeed: 'error',
          session: 'error',
          userData: 'error',
        });

        console.error('App bootstrap failed', error);

      } finally {

        if (alive) {
          config.setAppReady(true);
        }

      }

    })();



    return () => {

      alive = false;

    };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: list config.* handlers; full `config` would re-bootstrap every parent render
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

    config.setBootStatus,

    config.setAppReady,

    config.syncProfileMetaToLocal,

    config.getPlanLocal,

    config.getPlanDoneLocal,

    config.getPlanHistLocal,

    config.getShoppingStateLocal,

    config.savePlanLocal,

    config.savePlanDoneLocal,

    config.savePlanHistLocal,

    config.saveShoppingStateLocal,

    config.setShopList,

    config.setShopChecked,

  ]);

  useEffect(() => {

    if (!isSupabaseConfigured) return;



    let cancelled = false;

    const clearSessionLikeLogout = () => {

      config.setSess(false);

      config.setPriv([]);

      config.setFavs([]);

      config.setAiHist([]);

      config.setView('dis');

      config.setNc(0);

      if (typeof config.setSelId === 'function') config.setSelId(null);

      if (typeof config.setSelT === 'function') config.setSelT(null);

    };



    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {

      if (cancelled) return;

      if (event === 'INITIAL_SESSION') return;



      if (event === 'SIGNED_OUT' || !session) {

        clearSessionLikeLogout();

        return;

      }



      if (event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {

        try {

          const u = await getCurrentUser();

          if (cancelled) return;

          if (!u) {

            clearSessionLikeLogout();

          } else {

            config.setSess(u);

          }

        } catch {
          /* ignore */
        }

      }

    });



    return () => {

      cancelled = true;

      subscription.unsubscribe();

    };

  // eslint-disable-next-line react-hooks/exhaustive-deps -- auth onAuthStateChange: stable setter refs from App
  }, [
    config.setSess,
    config.setPriv,
    config.setFavs,
    config.setAiHist,
    config.setView,
    config.setNc,
    config.setSelId,
    config.setSelT,
  ]);

}

