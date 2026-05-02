import { useCallback, useEffect, useRef } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import { getShoppingStateRemote, replaceShoppingStateRemote } from "../lib/api.js";
import { createObservabilityLogger, safeObsError } from "../lib/observability.js";
const STORAGE_SYNC_KEY = "kai_shopping_sync_ping";
const log = createObservabilityLogger("live.shopping");

function snapshotsEqual(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Push shopping list to Supabase (debounced), merge via Realtime, BroadcastChannel (same browser),
 * and refresh when the tab becomes visible again.
 */
export function useShoppingRemoteSync({
  appReady,
  userId,
  shopList,
  shopChecked,
  setShopList,
  setShopChecked,
}) {
  const skipPullUntil = useRef(0);
  const skipPushUntil = useRef(0);
  const localEditUntil = useRef(0);
  const pendingPush = useRef(false);
  const pushTimer = useRef(null);
  const channelRef = useRef(null);
  const bcRef = useRef(null);
  const lastRemoteStampRef = useRef(0);
  const pushInitializedRef = useRef(false);
  const lastPushedSignatureRef = useRef("");
  const lastChannelStatusRef = useRef("");
  const tabIdRef = useRef(
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `tab_${Date.now()}_${Math.random()}`
  );
  const syncOk = !!appReady && !!userId && isSupabaseConfigured;

  const applySharedState = useCallback(
    (payload) => {
      if (!payload || payload.from === tabIdRef.current) return;
      if (payload.userId !== userId) return;
      if (
        !Array.isArray(payload.recipes) ||
        !payload.checked ||
        typeof payload.checked !== "object"
      )
        return;
      const stamp = Number(payload.at || 0);
      if (!Number.isFinite(stamp) || stamp <= lastRemoteStampRef.current) return;
      lastRemoteStampRef.current = stamp;
      skipPushUntil.current = Date.now() + 1400;
      setShopList((prev) => (snapshotsEqual(prev, payload.recipes) ? prev : payload.recipes));
      setShopChecked((prev) => (snapshotsEqual(prev, payload.checked) ? prev : payload.checked));
    },
    [userId, setShopList, setShopChecked]
  );

  const mergeRemoteIntoState = useCallback(async () => {
    if (Date.now() < skipPullUntil.current) return;
    if (pendingPush.current || Date.now() < localEditUntil.current) return;
    try {
      const remote = await getShoppingStateRemote();
      if (!remote?.available) return;
      const nextRecipes = remote.recipes || [];
      const nextChecked = remote.checked || {};
      // Prevent stale tab from immediately writing older local snapshot back to DB.
      skipPushUntil.current = Date.now() + 3000;
      setShopList((prev) => (snapshotsEqual(prev, nextRecipes) ? prev : nextRecipes));
      setShopChecked((prev) => (snapshotsEqual(prev, nextChecked) ? prev : nextChecked));
    } catch (error) {
      log.warn("pull_failed", { error: safeObsError(error) });
    }
  }, [setShopList, setShopChecked]);

  useEffect(() => {
    if (!syncOk) return undefined;
    if (Date.now() < skipPushUntil.current) return undefined;
    const signature = JSON.stringify({ recipes: shopList, checked: shopChecked });
    if (!pushInitializedRef.current) {
      // First render in a tab should not overwrite canonical state for other tabs/devices.
      pushInitializedRef.current = true;
      lastPushedSignatureRef.current = signature;
      return undefined;
    }
    if (signature === lastPushedSignatureRef.current) return undefined;

    pendingPush.current = true;
    localEditUntil.current = Date.now() + 8000;
    // Immediately share local state with sibling tabs; don't wait for DB roundtrip.
    const payload = {
      from: tabIdRef.current,
      userId,
      at: Date.now(),
      recipes: shopList,
      checked: shopChecked,
    };
    try {
      bcRef.current?.postMessage(payload);
    } catch {
      void 0;
    }
    try {
      localStorage.setItem(STORAGE_SYNC_KEY, JSON.stringify(payload));
    } catch {
      void 0;
    }
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      skipPullUntil.current = Date.now() + 2600;
      try {
        await replaceShoppingStateRemote({ recipes: shopList, checked: shopChecked });
        lastPushedSignatureRef.current = signature;
        // DB write succeeded; nothing else needed here (state was already shared immediately).
        log.debug("push_ok", {
          recipeCount: shopList.length,
          checkedKeys: Object.keys(shopChecked || {}).length,
        });
        pendingPush.current = false;
      } catch (error) {
        pendingPush.current = false;
        log.warn("push_failed", {
          recipeCount: shopList.length,
          checkedKeys: Object.keys(shopChecked || {}).length,
          error: safeObsError(error),
        });
      }
    }, 250);

    return () => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, [syncOk, shopList, shopChecked, userId]);

  useEffect(() => {
    if (!syncOk || typeof BroadcastChannel === "undefined") return undefined;

    const bc = new BroadcastChannel(`kai_shopping_${userId}`);
    bcRef.current = bc;
    bc.onmessage = (ev) => {
      applySharedState(ev?.data);
    };
    return () => {
      bcRef.current = null;
      bc.close();
    };
  }, [syncOk, userId, applySharedState]);

  useEffect(() => {
    if (!syncOk) return undefined;
    // Intentionally disabled focus/visibility pull to avoid stale-state rollback
    // when users switch tabs quickly. Cross-tab payload + realtime handles sync.
    return undefined;
  }, [syncOk]);

  useEffect(() => {
    if (!syncOk) return undefined;
    const onStorage = (ev) => {
      if (ev.key !== STORAGE_SYNC_KEY || !ev.newValue) return;
      try {
        const payload = JSON.parse(ev.newValue);
        applySharedState(payload);
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
    };
  }, [syncOk, applySharedState]);

  useEffect(() => {
    if (!syncOk) return undefined;

    let cancelled = false;

    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;

      if (session?.access_token && typeof supabase.realtime?.setAuth === "function") {
        try {
          await supabase.realtime.setAuth(session.access_token);
          log.debug("realtime_auth_set", { hasSession: true });
        } catch (error) {
          log.warn("realtime_auth_failed", { error: safeObsError(error) });
        }
      }

      const channel = supabase
        .channel(`shopping_list:${userId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "shopping_list_items",
          },
          () => {
            void mergeRemoteIntoState();
          }
        )
        .subscribe((status, err) => {
          const safeStatus = String(status || "unknown");
          if (safeStatus === lastChannelStatusRef.current) return;
          lastChannelStatusRef.current = safeStatus;
          if (safeStatus === "CHANNEL_ERROR" || safeStatus === "TIMED_OUT") {
            log.warn("channel_state", {
              status: safeStatus,
              channelType: "shopping_list",
              hasUser: Boolean(userId),
              error: safeObsError(err),
            });
            return;
          }
          if (safeStatus === "SUBSCRIBED" || safeStatus === "CLOSED") {
            log.info("channel_state", {
              status: safeStatus,
              channelType: "shopping_list",
              hasUser: Boolean(userId),
            });
          } else {
            log.debug("channel_state", {
              status: safeStatus,
              channelType: "shopping_list",
              hasUser: Boolean(userId),
            });
          }
        });

      if (cancelled) {
        supabase.removeChannel(channel);
        return;
      }
      channelRef.current = channel;
    })();

    return () => {
      cancelled = true;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [syncOk, userId, mergeRemoteIntoState]);

  // Initial pull on mount/session change so tab starts from canonical remote state.
  useEffect(() => {
    if (!syncOk) return;
    void mergeRemoteIntoState();
  }, [syncOk, mergeRemoteIntoState]);
}
