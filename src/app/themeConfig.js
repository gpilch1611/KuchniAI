import { TIERS as TIERS_CFG } from "../constants.js";

export const TIERS = TIERS_CFG;

/** Full-app color tokens (same shape for every palette). */
export const THEME_PALETTES = {
  dark: { bg: "#0f0f0f", card: "#181818", hov: "#232323", bd: "#3a3a3a", tx: "#ede8dd", mu: "#9a9187", dim: "#161616", inp: "#121212", am: "#f59e0b", gr: "#4ade80", rd: "#f87171", bl: "#60a5fa", pu: "#a78bfa" },
  light: { bg: "#f4f1ec", card: "#ffffff", hov: "#ede9e3", bd: "#ddd8d0", tx: "#1c1917", mu: "#7a7268", dim: "#e8e3db", inp: "#ede9e3", am: "#d97706", gr: "#16a34a", rd: "#dc2626", bl: "#2563eb", pu: "#7c3aed" },
  oat: { bg: "#f0ebe3", card: "#faf7f2", hov: "#e8e0d5", bd: "#d4cbc0", tx: "#2c2419", mu: "#7a6f63", dim: "#e6dfd4", inp: "#f5f0e8", am: "#b45309", gr: "#15803d", rd: "#b91c1c", bl: "#1d4ed8", pu: "#6d28d9" },
  forest_night: { bg: "#03140e", card: "#0a2618", hov: "#0f3522", bd: "#1d6b45", tx: "#e8fff0", mu: "#5ecf9a", dim: "#021208", inp: "#051a10", am: "#4ade80", gr: "#22c55e", rd: "#fb7185", bl: "#5eead4", pu: "#86efac" },
  champagne: { bg: "#f7f4ef", card: "#fffefb", hov: "#f2ebe0", bd: "#e2d8cc", tx: "#1f1b16", mu: "#827566", dim: "#eee6dc", inp: "#f9f5ee", am: "#b45309", gr: "#15803d", rd: "#b91c1c", bl: "#1e40af", pu: "#6b21a8" },
  pro_ink: { bg: "#080c14", card: "#121a2a", hov: "#1a2740", bd: "#2a3f5c", tx: "#e4eaf4", mu: "#8ba3c4", dim: "#060a12", inp: "#0a1018", am: "#7dd3fc", gr: "#4ade80", rd: "#fb923c", bl: "#60a5fa", pu: "#c4b5fd" },
  twilight: { bg: "#050a18", card: "#0c1730", hov: "#142447", bd: "#2a4a7a", tx: "#dce8ff", mu: "#7b9bd4", dim: "#040814", inp: "#081028", am: "#38bdf8", gr: "#4ade80", rd: "#f472b6", bl: "#93c5fd", pu: "#a5b4fc" },
  dawn: { bg: "#e8eef0", card: "#f4f8f9", hov: "#dce8ea", bd: "#b8ccd2", tx: "#1a2e32", mu: "#5a757c", dim: "#dfeaed", inp: "#eef4f5", am: "#0d9488", gr: "#15803d", rd: "#be123c", bl: "#0369a1", pu: "#6b21a8" },
};

/**
 * @typedef {{ name: string, free?: boolean, tier?: string, family?: 'light'|'dark', shopPerkId?: string }} AppThemeMeta
 */

/** @type {Record<string, AppThemeMeta>} */
export const THEME_META = {
  dark: { name: "Dark 🌙", free: true, tier: "free", family: "dark" },
  light: { name: "Light ☀️", free: true, tier: "free", family: "light" },
  oat: { name: "Oat cream (Basic)", tier: "basic", family: "light" },
  forest_night: { name: "Forest night (Premium)", tier: "premium", family: "dark" },
  champagne: { name: "Champagne paper (PRO)", tier: "pro", family: "light" },
  pro_ink: { name: "Ink well (PRO)", tier: "pro", family: "dark" },
  twilight: { name: "Deep sea (shop)", shopPerkId: "app_twilight", family: "dark" },
  dawn: { name: "Mist paper (shop)", shopPerkId: "app_dawn", family: "light" },
};

export const DK = THEME_PALETTES.dark;
export const LT = THEME_PALETTES.light;
