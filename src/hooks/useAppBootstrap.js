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

import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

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



          const localSnapshot = {

            planner: {

              plan: config.getPlanLocal(),

              done: config.getPlanDoneLocal(),

              hist: config.getPlanHistLocal(),

            },

            shopping: config.getShoppingStateLocal(),

          };

          const migration = await migrateLocalPlannerShopping(localSnapshot);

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

        } catch (_) {

          /* ignore */

        }

      }

    });



    return () => {

      cancelled = true;

      subscription.unsubscribe();

    };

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

