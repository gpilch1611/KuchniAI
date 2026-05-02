import { useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { createObservabilityLogger, safeObsError } from '../lib/observability.js';

const log = createObservabilityLogger('live.notifications');

/**
 * Lightweight live notifications for new comments on current user's recipes.
 * Keeps badge responsive even before full recipes list refresh settles.
 */
export function useLiveNotifications({ appReady, sess, ns, setNc }) {
  useEffect(() => {
    if (!appReady || !isSupabaseConfigured || !sess?.id) return undefined;

    let cancelled = false;
    let seenCommentIds = new Set();
    let lastChannelStatus = '';

    const channel = supabase
      .channel(`live_notifications_${sess.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'recipe_comments' },
        async (payload) => {
          if (cancelled) return;
          const c = payload?.new;
          if (!c || c.user_id === sess.id) return;
          if (seenCommentIds.has(c.id)) return;
          const createdAt = c.created_at ? new Date(c.created_at).getTime() : 0;
          if (createdAt && createdAt <= ns) return;
          // Check ownership cheaply against recipes table (RLS applies).
          const { data: recipe, error } = await supabase
            .from('recipes')
            .select('author_id')
            .eq('id', c.recipe_id)
            .maybeSingle();
          if (cancelled) return;
          if (error) {
            log.warn('ownership_check_failed', { error: safeObsError(error) });
            return;
          }
          if (recipe?.author_id !== sess.id) return;
          seenCommentIds.add(c.id);
          setNc((prev) => prev + 1);
        },
      )
      .subscribe((status, err) => {
        const safeStatus = String(status || 'unknown');
        if (safeStatus === lastChannelStatus) return;
        lastChannelStatus = safeStatus;
        if (safeStatus === 'CHANNEL_ERROR' || safeStatus === 'TIMED_OUT') {
          log.warn('channel_state', {
            status: safeStatus,
            channelType: 'live_notifications',
            hasUser: Boolean(sess?.id),
            error: safeObsError(err),
          });
          return;
        }
        if (safeStatus === 'SUBSCRIBED' || safeStatus === 'CLOSED') {
          log.info('channel_state', {
            status: safeStatus,
            channelType: 'live_notifications',
            hasUser: Boolean(sess?.id),
          });
        } else {
          log.debug('channel_state', {
            status: safeStatus,
            channelType: 'live_notifications',
            hasUser: Boolean(sess?.id),
          });
        }
      });

    return () => {
      cancelled = true;
      seenCommentIds = new Set();
      supabase.removeChannel(channel);
    };
  }, [appReady, sess?.id, ns, setNc]);
}

