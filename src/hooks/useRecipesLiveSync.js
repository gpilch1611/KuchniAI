import { useEffect, useRef } from 'react';
import { getMyRecipes, getPublicRecipe, getPublicRecipes } from '../lib/api.js';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { createObservabilityLogger, safeObsError } from '../lib/observability.js';

const RECIPES_SYNC_KEY = 'kai_recipes_sync_ping';
const log = createObservabilityLogger('live.recipes');

/**
 * Live refresh for recipes + interactions.
 * V1 strategy: debounce and refetch affected lists.
 */
export function useRecipesLiveSync({ appReady, userId, setPriv, setPub }) {
  const timerRef = useRef(null);
  const inFlightRef = useRef(false);
  /** If refresh() was skipped while another run held the lock, run again after it finishes (Strict Mode / rapid userId change). */
  const pendingRefreshRef = useRef(false);
  const lastSignalAtRef = useRef(0);
  const lastChannelStatusRef = useRef('');

  useEffect(() => {
    if (!appReady || !isSupabaseConfigured) return undefined;

    let cancelled = false;

    const refresh = async () => {
      if (inFlightRef.current) {
        pendingRefreshRef.current = true;
        return;
      }
      inFlightRef.current = true;
      try {
        const [pub, priv] = await Promise.all([
          getPublicRecipes(),
          userId ? getMyRecipes() : Promise.resolve(null),
        ]);
        if (cancelled) return;
        setPub(pub || []);
        if (userId && Array.isArray(priv)) setPriv(priv);
      } catch {
        log.warn('refresh_failed', { hasUser: Boolean(userId) });
        /* keep existing UI state on transient network failures */
      } finally {
        inFlightRef.current = false;
        if (pendingRefreshRef.current) {
          pendingRefreshRef.current = false;
          void refresh();
        }
      }
    };

    const scheduleRefresh = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(refresh, 180);
    };

    const patchPublicRecipe = async (recipeId) => {
      if (!recipeId) return;
      try {
        const row = await getPublicRecipe(recipeId);
        if (cancelled) return;
        setPub((prev) => {
          const list = Array.isArray(prev) ? prev : [];
          const idx = list.findIndex((r) => String(r.id) === String(recipeId));
          if (!row) {
            if (idx < 0) return list;
            const next = [...list];
            next.splice(idx, 1);
            return next;
          }
          if (idx < 0) return [row, ...list];
          const next = [...list];
          next[idx] = row;
          return next;
        });
      } catch {
        log.debug('patch_single_recipe_failed', { hasRecipeId: Boolean(recipeId) });
        scheduleRefresh();
      }
    };

    const onExternalSignal = (payload) => {
      const at = Number(payload?.at || 0);
      if (!Number.isFinite(at) || at <= lastSignalAtRef.current) return;
      lastSignalAtRef.current = at;
      if (payload?.recipeId) {
        void patchPublicRecipe(payload.recipeId);
      } else {
        scheduleRefresh();
      }
    };

    const channel = supabase
      .channel(`recipes_live_${userId || 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipes' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_likes' }, (payload) => {
        const recipeId = payload?.new?.recipe_id || payload?.old?.recipe_id;
        if (recipeId) void patchPublicRecipe(recipeId);
        else scheduleRefresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_ratings' }, (payload) => {
        const recipeId = payload?.new?.recipe_id || payload?.old?.recipe_id;
        if (recipeId) void patchPublicRecipe(recipeId);
        else scheduleRefresh();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_comments' }, (payload) => {
        const recipeId = payload?.new?.recipe_id || payload?.old?.recipe_id;
        if (recipeId) void patchPublicRecipe(recipeId);
        else scheduleRefresh();
      })
      .subscribe((status, err) => {
        const safeStatus = String(status || 'unknown');
        if (safeStatus === lastChannelStatusRef.current) return;
        lastChannelStatusRef.current = safeStatus;
        if (safeStatus === 'CHANNEL_ERROR' || safeStatus === 'TIMED_OUT') {
          log.warn('channel_state', {
            status: safeStatus,
            channelType: 'recipes_live',
            hasUser: Boolean(userId),
            error: safeObsError(err),
          });
          return;
        }
        if (safeStatus === 'SUBSCRIBED' || safeStatus === 'CLOSED') {
          log.info('channel_state', {
            status: safeStatus,
            channelType: 'recipes_live',
            hasUser: Boolean(userId),
          });
        } else {
          log.debug('channel_state', {
            status: safeStatus,
            channelType: 'recipes_live',
            hasUser: Boolean(userId),
          });
        }
      });

    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('kai_recipes_sync');
        bc.onmessage = (ev) => onExternalSignal(ev?.data);
      }
    } catch {
      /* ignore */
    }

    const onStorage = (ev) => {
      if (ev.key !== RECIPES_SYNC_KEY || !ev.newValue) return;
      try {
        onExternalSignal(JSON.parse(ev.newValue));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener('storage', onStorage);

    // Refetch when session changes (login/logout/switch): in-memory `pub` must match anon vs auth + DB themes.
    void refresh();

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      window.removeEventListener('storage', onStorage);
      if (bc) bc.close();
      supabase.removeChannel(channel);
    };
  }, [appReady, userId, setPriv, setPub]);
}

