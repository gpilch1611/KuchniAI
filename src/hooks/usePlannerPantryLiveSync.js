import { useEffect, useRef } from "react";
import { getPlannerState, getShoppingStateRemote } from "../lib/api.js";
import { supabase, isSupabaseConfigured } from "../lib/supabase.js";
import { createObservabilityLogger, safeObsError } from "../lib/observability.js";

const log = createObservabilityLogger("live.planner_pantry");

/**
 * Live sync for planner/shopping/pantry domain.
 * V1: refresh remote snapshots and mirror them to local storage-backed UI state.
 */
export function usePlannerPantryLiveSync({
  appReady,
  userId,
  savePlanLocal,
  savePlanDoneLocal,
  savePlanHistLocal,
  saveShoppingStateLocal,
  setShopList,
  setShopChecked,
}) {
  const timerRef = useRef(null);
  const lastChannelStatusRef = useRef("");

  useEffect(() => {
    if (!appReady || !userId || !isSupabaseConfigured) return undefined;

    let cancelled = false;
    const refresh = async () => {
      try {
        const [planner, shopping] = await Promise.all([
          getPlannerState(),
          getShoppingStateRemote(),
        ]);
        if (cancelled) return;
        if (planner?.available) {
          savePlanLocal(planner.plan || {});
          savePlanDoneLocal(planner.done || {});
          savePlanHistLocal(planner.hist || []);
        }
        if (shopping?.available) {
          const recipes = shopping.recipes || [];
          const checked = shopping.checked || {};
          saveShoppingStateLocal({ recipes, checked });
          setShopList(recipes);
          setShopChecked(checked);
        }
      } catch {
        log.warn("refresh_failed", { hasUser: Boolean(userId) });
        /* keep current view; next event will retry */
      }
    };

    const scheduleRefresh = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(refresh, 220);
    };

    const channel = supabase
      .channel(`planner_pantry_live_${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meal_plans" },
        scheduleRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meal_plan_entries" },
        scheduleRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "meal_plan_history" },
        scheduleRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shopping_lists" },
        scheduleRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "shopping_list_items" },
        scheduleRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pantry_items" },
        scheduleRefresh
      )
      .subscribe((status, err) => {
        const safeStatus = String(status || "unknown");
        if (safeStatus === lastChannelStatusRef.current) return;
        lastChannelStatusRef.current = safeStatus;
        if (safeStatus === "CHANNEL_ERROR" || safeStatus === "TIMED_OUT") {
          log.warn("channel_state", {
            status: safeStatus,
            channelType: "planner_pantry_live",
            hasUser: Boolean(userId),
            error: safeObsError(err),
          });
          return;
        }
        if (safeStatus === "SUBSCRIBED" || safeStatus === "CLOSED") {
          log.info("channel_state", {
            status: safeStatus,
            channelType: "planner_pantry_live",
            hasUser: Boolean(userId),
          });
        } else {
          log.debug("channel_state", {
            status: safeStatus,
            channelType: "planner_pantry_live",
            hasUser: Boolean(userId),
          });
        }
      });

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      supabase.removeChannel(channel);
    };
  }, [
    appReady,
    userId,
    savePlanLocal,
    savePlanDoneLocal,
    savePlanHistLocal,
    saveShoppingStateLocal,
    setShopList,
    setShopChecked,
  ]);
}
