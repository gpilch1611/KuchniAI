import { THEME_META, THEME_PALETTES } from "../app/themeConfig.js";

const TIER_RANK = { free: 0, newsletter: 1, basic: 2, premium: 3, pro: 4, family: 5 };

export const APP_THEME_ORDER = [
  "dark",
  "light",
  "oat",
  "forest_night",
  "champagne",
  "pro_ink",
  "twilight",
  "dawn",
  "heritage",
  "aurora",
  "graphite",
];

/**
 * @param {string} tier
 * @param {Record<string, number>} shopSnapshot from getShop(userId) — perk id -> count
 */
export function isAppThemeUnlocked(themeId, tier, shopSnapshot = {}) {
  const meta = THEME_META[themeId];
  if (!meta || !THEME_PALETTES[themeId]) return false;
  if (meta.free) return true;
  if (meta.shopPerkId) return (Number(shopSnapshot[meta.shopPerkId]) || 0) > 0;
  if (meta.tier) {
    const need = TIER_RANK[meta.tier] ?? 99;
    return (TIER_RANK[tier] ?? 0) >= need;
  }
  return false;
}

export function getUnlockedAppThemeIds(tier, shopSnapshot = {}) {
  return APP_THEME_ORDER.filter((id) => isAppThemeUnlocked(id, tier, shopSnapshot));
}

export function appThemeIsDarkFamily(themeId) {
  const meta = THEME_META[themeId];
  if (meta?.family) return meta.family === "dark";
  return themeId === "dark";
}
