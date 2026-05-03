import { TIERS, THEME_META } from "../app/themeConfig.js";
import { PROF_PAGE_THEMES } from "./profilePageThemes.js";
import { getProfileFrameCatalog } from "../utils/coreHelpers.js";

const T_RANK = { free: 0, newsletter: 1, basic: 2, premium: 3, pro: 4, family: 5 };

function framesForTier(tier) {
  const ur = T_RANK[tier] ?? 0;
  return getProfileFrameCatalog().filter((f) => {
    if (f.source === "free") return true;
    if (f.source === "subscription") {
      const rr = T_RANK[f.tier] ?? 0;
      return ur >= rr;
    }
    return false;
  });
}

function profileBackgroundsForTier(tier) {
  const ur = T_RANK[tier] ?? 0;
  return Object.entries(PROF_PAGE_THEMES)
    .filter(([, meta]) => meta.free || ur >= (T_RANK[meta.tier || "free"] ?? 0))
    .map(([id]) => id);
}

function appThemesFromSubscription(tier) {
  const ur = T_RANK[tier] ?? 0;
  return Object.entries(THEME_META)
    .filter(([, m]) => m.free || (m.tier && !m.shopPerkId && ur >= (T_RANK[m.tier] ?? 99)))
    .map(([id]) => id);
}

/**
 * Representative app palette for subscription modal preview (hero + one bar).
 * @param {string} previewTier
 * @param {string[]} appThemeIds
 */
export function pickTierPreviewAppPaletteId(previewTier, appThemeIds = []) {
  const ids = new Set(appThemeIds);
  if (previewTier === "pro") {
    if (ids.has("champagne")) return "champagne";
    if (ids.has("pro_ink")) return "pro_ink";
  }
  if (ids.has("forest_night")) return "forest_night";
  if (ids.has("oat")) return "oat";
  if (ids.has("champagne")) return "champagne";
  if (ids.has("pro_ink")) return "pro_ink";
  return "light";
}

/**
 * Machine-readable benefits for subscription / preview UI.
 * @param {string} tier
 */
export function getTierBenefitSummary(tier) {
  const cfg = TIERS[tier] || TIERS.free;
  const frames = framesForTier(tier);
  const bgs = profileBackgroundsForTier(tier);
  const appThemes = appThemesFromSubscription(tier);
  return {
    tier,
    aiDay: cfg.aiDay,
    favLim: cfg.favLim,
    ads: cfg.ads,
    groupMax: cfg.groupMax,
    frameCountIncluded: frames.filter((f) => f.source === "subscription" || f.source === "free").length,
    profileBgCount: bgs.length,
    appThemeIds: appThemes,
    badgeSlots: { free: 1, newsletter: 1, basic: 2, premium: 2, pro: 3, family: 3 }[tier] || 1,
  };
}
