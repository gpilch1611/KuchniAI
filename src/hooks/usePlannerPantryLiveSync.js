import { useEffect, useRef } from 'react';
import { getPlannerState } from '../lib/api.js';
import { supabase } from '../lib/supabase.js';

export function usePlannerPantryLiveSync({
  appReady,
  userId,
  savePlanLocal,
  savePlanDoneLocal,
  savePlanHistLocal,
}) {
  const timerRef = useRef(null);

  useEffect(() => {
    if (!appReady || !userId) return undefined;
    let alive = true;

    const refreshPlanner = () => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(async () => {
        try {
          const state = await getPlannerState();
          if (!alive || !state?.available) return;
          savePlanLocal?.(state.plan || {});
          savePlanDoneLocal?.(state.done || {});
          savePlanHistLocal?.(state.hist || []);
        } catch {}
      }, 250);
    };

    const channel = supabase
      .channel(`planner_live_${userId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'meal_plan_entries',
        filter: `user_id=eq.${userId}`,
      }, refreshPlanner)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'meal_plan_history',
        filter: `user_id=eq.${userId}`,
      }, refreshPlanner)
      .subscribe();

    return () => {
      alive = false;
      clearTimeout(timerRef.current);
      try { supabase.removeChannel(channel); } catch {}
    };
  }, [appReady, userId, savePlanLocal, savePlanDoneLocal, savePlanHistLocal]);
}
