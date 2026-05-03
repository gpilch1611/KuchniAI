import { useEffect, useRef } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import { normalizeProfileMeta } from "../utils/coreHelpers.js";
import { saveScopedProfApp } from "../lib/profileAppScopedStorage.js";
import { patchOwnRecipesAuthorCardMeta } from "../lib/patchPubAuthorCardMeta.js";

/** Same-tab listeners (e.g. ProfileView hero) after remote `profile_meta` from Supabase. */
export const KAI_PROFILE_META_REMOTE_EVENT = "kai_profile_meta_remote";

export function emitProfileMetaRemote(userId, meta) {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.dispatchEvent(
      new CustomEvent(KAI_PROFILE_META_REMOTE_EVENT, {
        detail: { userId: String(userId), meta: normalizeProfileMeta(meta || {}) },
      }),
    );
  } catch {
    /* ignore */
  }
}

/**
 * Subscribes to UPDATE on own `profiles` row so `profile_meta` changes propagate like recipe likes.
 */
export function useProfileMetaLiveSync({ appReady, userId, setPub }) {
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!appReady || !isSupabaseConfigured || !userId) return undefined;

    let cancelled = false;
    const uid = String(userId);

    const applyRow = (row) => {
      if (cancelled || !row) return;
      const raw = row.profile_meta;
      const meta = raw && typeof raw === "object" ? normalizeProfileMeta(raw) : normalizeProfileMeta({});
      // #region agent log
      fetch("http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "3fbb47" },
        body: JSON.stringify({
          sessionId: "3fbb47",
          location: "useProfileMetaLiveSync.js:applyRow",
          message: "profile_meta applied from realtime",
          data: { uid, profileTheme: meta.profileTheme, frameStyle: meta.frameStyle },
          timestamp: Date.now(),
          hypothesisId: "H_realtime",
        }),
      }).catch(() => {});
      // #endregion
      saveScopedProfApp(meta, uid);
      patchOwnRecipesAuthorCardMeta(setPub, uid, meta);
      emitProfileMetaRemote(uid, meta);
    };

    const schedule = (row) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        applyRow(row);
      }, 120);
    };

    const channel = supabase
      .channel(`profiles_meta_${uid}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${uid}` },
        (payload) => {
          schedule(payload?.new);
        },
      )
      .subscribe((status) => {
        // #region agent log
        fetch("http://127.0.0.1:7463/ingest/98e21332-d79c-497b-b860-b32fbdc26d08", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "3fbb47" },
          body: JSON.stringify({
            sessionId: "3fbb47",
            location: "useProfileMetaLiveSync.js:subscribe",
            message: "profiles realtime channel status",
            data: { status, uid },
            timestamp: Date.now(),
            hypothesisId: "H_sub",
          }),
        }).catch(() => {});
        // #endregion
      });

    return () => {
      cancelled = true;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      supabase.removeChannel(channel);
    };
  }, [appReady, userId, setPub]);
}
