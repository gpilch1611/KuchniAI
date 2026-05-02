import { useEffect, useRef } from 'react';
import { getMyRecipes, getPublicRecipes } from '../lib/api.js';
import { supabase } from '../lib/supabase.js';

const REFRESH_DELAY_MS = 350;

export function useRecipesLiveSync({ appReady, userId, setPriv, setPub }) {
  const refreshTimerRef = useRef(null);

  useEffect(() => () => {
    if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
  }, []);

  useEffect(() => {
    if (!appReady) return undefined;

    const refresh = () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = setTimeout(async () => {
        try {
          const [privateRecipes, publicRecipes] = await Promise.all([
            userId ? getMyRecipes() : Promise.resolve([]),
            getPublicRecipes(),
          ]);
          if (userId) setPriv(privateRecipes);
          setPub(publicRecipes);
        } catch {
          // Polling/bootstrap paths still surface fetch errors; realtime refresh is best effort.
        }
      }, REFRESH_DELAY_MS);
    };

    const channel = supabase
      .channel(userId ? `recipes_live_${userId}` : 'recipes_live_public')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipes' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_likes' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_ratings' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'recipe_comments' }, refresh)
      .subscribe();

    return () => {
      if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [appReady, userId, setPriv, setPub]);
}
