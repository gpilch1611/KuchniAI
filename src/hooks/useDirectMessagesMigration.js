import { useEffect } from "react";
import { getPublicProfilesByUsernames, importDirectMessages } from "../lib/api.js";

const DM_KEY = "kai_dms";
const DM_MIGRATED_KEY = "kai_dms_migrated_v1";

const getDMStore = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(DM_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
};

const hasMigratedDMs = (userId) => {
  if (!userId) return false;
  return localStorage.getItem(`${DM_MIGRATED_KEY}:${userId}`) === "1";
};

const markMigratedDMs = (userId) => {
  if (!userId) return;
  localStorage.setItem(`${DM_MIGRATED_KEY}:${userId}`, "1");
};

const getLegacyDMsForUser = (username) => {
  const key = String(username || "");
  if (!key) return {};
  const store = getDMStore();
  if (store.byUser && typeof store.byUser === "object") {
    return store.byUser[key] && typeof store.byUser[key] === "object" ? store.byUser[key] : {};
  }
  return store && typeof store === "object" ? store : {};
};

export function useDirectMessagesMigration(sess) {
  useEffect(() => {
    if (!sess?.id || !sess?.username || hasMigratedDMs(sess.id)) return;

    let alive = true;

    (async () => {
      try {
        const legacy = getLegacyDMsForUser(sess.username);
        const peerNames = Object.keys(legacy || {});
        if (peerNames.length === 0) {
          markMigratedDMs(sess.id);
          return;
        }

        const users = await getPublicProfilesByUsernames(peerNames);
        if (!alive) return;
        const byName = new Map(
          (users || []).map((u) => [String(u.username || "").toLowerCase(), u])
        );
        const payload = [];
        for (const peerName of peerNames) {
          const peer = byName.get(String(peerName || "").toLowerCase());
          if (!peer?.id) continue;
          const thread = Array.isArray(legacy[peerName]) ? legacy[peerName] : [];
          for (const m of thread) {
            const txt = String(m?.text || "").trim();
            if (!txt) continue;
            const isFromMe = m?.from === "me" || m?.from === sess.username || !m?.from;
            const ts = new Date(m?.createdAt || m?.ts || Date.now()).toISOString();
            payload.push({
              senderId: isFromMe ? sess.id : peer.id,
              senderName: isFromMe ? sess.username : peer.username,
              recipientId: isFromMe ? peer.id : sess.id,
              recipientName: isFromMe ? peer.username : sess.username,
              text: txt,
              createdAt: ts,
              ts: m?.ts || Date.now(),
              sourceKey: `legacy:${sess.id}:${peer.id}:${m?.ts || ts}:${txt.slice(0, 60)}`,
            });
          }
        }
        if (payload.length > 0) {
          await importDirectMessages(payload);
        }
        markMigratedDMs(sess.id);
      } catch {
        void 0;
      }
    })();

    return () => {
      alive = false;
    };
  }, [sess?.id, sess?.username]);
}
