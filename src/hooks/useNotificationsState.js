import { useCallback, useState } from 'react';
import { setNotifSeenAt } from '../lib/api.js';

export function refreshMyCommentsCount(pub, sess, nsv) {
  const myPublished = (pub || []).filter(r => r.authorId === sess?.id);
  return myPublished.flatMap(r =>
    (r.comments || []).filter(
      c => c.userId !== sess?.id && new Date(c.createdAt).getTime() > nsv,
    ),
  ).length;
}

export function useNotificationsState({ sess, setShowNotif }) {
  const [ns, setNs] = useState(0);
  const [nc, setNc] = useState(0);

  const clrNotif = useCallback(async () => {
    const now = Date.now();
    setNs(now);
    setNc(0);
    await setNotifSeenAt(sess.id, now);
    setShowNotif(false);
  }, [sess, setShowNotif]);

  return {
    ns,
    nc,
    setNs,
    setNc,
    clrNotif,
  };
}
