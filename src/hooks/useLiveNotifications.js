import { useEffect } from 'react';
import { getPublicRecipes } from '../lib/api.js';
import { supabase } from '../lib/supabase.js';
import { refreshMyCommentsCount } from './useNotificationsState.js';

export function useLiveNotifications({ appReady, sess, ns, setNc }) {
  useEffect(() => {
    if (!appReady || !sess?.id) return undefined;
    let alive = true;

    const refresh = async () => {
      try {
        const pub = await getPublicRecipes();
        if (alive) setNc(refreshMyCommentsCount(pub, sess, ns || 0));
      } catch {}
    };

    refresh();
    const sub = supabase
      .channel(`live_notifications_${sess.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'recipe_comments',
      }, refresh)
      .subscribe();

    return () => {
      alive = false;
      try { supabase.removeChannel(sub); } catch {}
    };
  }, [appReady, sess?.id, ns, setNc]);
}
