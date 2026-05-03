import { useEffect, useRef } from "react";
import { getPublicRecipes } from "../lib/api.js";
import { patchOwnRecipesAuthorCardMeta } from "../lib/patchPubAuthorCardMeta.js";
import { debugAgentLog } from "../lib/debugAgentLog.js";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";

/**
 * Mobile / multi-device: auth from storage often hydrates after the first API calls.
 * Re-sync profile_meta + public feed after INITIAL_SESSION / SIGNED_IN and when the tab/app regains focus.
 */
export function useProfileCrossDeviceHydration({ appReady, userId, setPub, syncProfileMetaToLocal }) {
  const uid = userId ? String(userId) : "";
  const syncRef = useRef(syncProfileMetaToLocal);
  syncRef.current = syncProfileMetaToLocal;

  useEffect(() => {
    if (!appReady || !isSupabaseConfigured || !uid || typeof setPub !== "function") return undefined;

    let cancelled = false;
    let authDebounce = null;
    let visDebounce = null;

    const hydrate = async (reason) => {
      if (cancelled) return;
      try {
        await supabase.auth.getSession();
      } catch {
        /* ignore */
      }
      if (cancelled) return;
      try {
        const merged = await syncRef.current(uid);
        if (cancelled) return;
        patchOwnRecipesAuthorCardMeta(setPub, uid, merged || {});
      } catch {
        /* ignore */
      }
      if (cancelled) return;
      try {
        const pubR = await getPublicRecipes();
        if (!cancelled) setPub(pubR || []);
      } catch {
        /* ignore */
      }
      // #region agent log
      debugAgentLog({
        location: "useProfileCrossDeviceHydration.js:hydrate",
        message: "done",
        data: { reason, uid: uid.slice(0, 8) },
        hypothesisId: "H_cross",
      });
      // #endregion
    };

    void hydrate("mount");

    const {
      data: { subscription: authSub },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const sid = session?.user?.id ? String(session.user.id) : "";
      if (!sid || sid !== uid) return;
      if (event !== "INITIAL_SESSION" && event !== "SIGNED_IN") return;
      if (authDebounce) clearTimeout(authDebounce);
      authDebounce = setTimeout(() => {
        authDebounce = null;
        void hydrate(`auth:${event}`);
      }, 320);
    });

    const onVis = () => {
      if (typeof document === "undefined" || document.visibilityState !== "visible") return;
      if (visDebounce) clearTimeout(visDebounce);
      visDebounce = setTimeout(() => {
        visDebounce = null;
        void hydrate("visibility");
      }, 500);
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelled = true;
      if (authDebounce) clearTimeout(authDebounce);
      if (visDebounce) clearTimeout(visDebounce);
      authSub?.unsubscribe?.();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [appReady, uid, setPub]);
}
