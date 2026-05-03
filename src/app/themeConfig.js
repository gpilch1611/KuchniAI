import { TIERS as TIERS_CFG } from "../constants.js";



export const TIERS = TIERS_CFG;



/** Full-app color tokens (same shape for every palette). */

export const THEME_PALETTES = {

  dark: { bg: "#0f0f0f", card: "#181818", hov: "#232323", bd: "#3a3a3a", tx: "#ede8dd", mu: "#9a9187", dim: "#161616", inp: "#121212", am: "#f59e0b", gr: "#4ade80", rd: "#f87171", bl: "#60a5fa", pu: "#a78bfa" },

  light: { bg: "#f4f1ec", card: "#ffffff", hov: "#ede9e3", bd: "#ddd8d0", tx: "#1c1917", mu: "#7a7268", dim: "#e8e3db", inp: "#ede9e3", am: "#d97706", gr: "#16a34a", rd: "#dc2626", bl: "#2563eb", pu: "#7c3aed" },

  oat: { bg: "#f3f0fa", card: "#ffffff", hov: "#ebe5f5", bd: "#cfc4e5", tx: "#1c1726", mu: "#675e7a", dim: "#ebe6f2", inp: "#f4f1fb", am: "#7c3aed", gr: "#15803d", rd: "#be123c", bl: "#4f46e5", pu: "#9333ea" },

  forest_night: { bg: "#0d1210", card: "#141c18", hov: "#1a2620", bd: "#2a3830", tx: "#e8efe9", mu: "#8a9a90", dim: "#101816", inp: "#0f1613", am: "#34d399", gr: "#4ade80", rd: "#fb7185", bl: "#38bdf8", pu: "#a78bfa" },

  champagne: { bg: "#fdf6f4", card: "#ffffff", hov: "#f8ebe8", bd: "#e8c9c4", tx: "#291c1c", mu: "#7a5c58", dim: "#f3e8e6", inp: "#fef8f7", am: "#db2777", gr: "#15803d", rd: "#be123c", bl: "#be185d", pu: "#a855f7" },

  pro_ink: { bg: "#080c14", card: "#121a2a", hov: "#1a2740", bd: "#2a3f5c", tx: "#e4eaf4", mu: "#8ba3c4", dim: "#060a12", inp: "#0a1018", am: "#7dd3fc", gr: "#4ade80", rd: "#fb923c", bl: "#60a5fa", pu: "#c4b5fd" },

  twilight: { bg: "#e4dcf5", card: "#f0ebfa", hov: "#e2d8f2", bd: "#9b8ac4", tx: "#15122a", mu: "#534a72", dim: "#ddd4f0", inp: "#ebe4f7", am: "#6d28d9", gr: "#15803d", rd: "#b91c1c", bl: "#4f46e5", pu: "#9333ea" },

  dawn: { bg: "#f5d5e2", card: "#fceef4", hov: "#f7dce8", bd: "#d484a8", tx: "#2a121c", mu: "#6b3d52", dim: "#f3d6e4", inp: "#fdeef5", am: "#be185d", gr: "#15803d", rd: "#be123c", bl: "#db2777", pu: "#a21caf" },

  heritage: { bg: "#ebe3d6", card: "#f5f0e6", hov: "#e5dccf", bd: "#b8a88e", tx: "#1f1a14", mu: "#5c5348", dim: "#e0d6c8", inp: "#f2ebe0", am: "#b45309", gr: "#166534", rd: "#b91c1c", bl: "#0d9488", pu: "#92400e" },

  aurora: { bg: "#d4ecec", card: "#e8f6f6", hov: "#cae8e8", bd: "#5e9d9d", tx: "#0c1f1f", mu: "#3d5c5c", dim: "#c5e4e4", inp: "#dff4f4", am: "#0d9488", gr: "#15803d", rd: "#be123c", bl: "#0891b2", pu: "#6366f1" },

  graphite: { bg: "#d8dce3", card: "#eceff4", hov: "#d0d4dc", bd: "#7b8494", tx: "#111318", mu: "#4b5563", dim: "#cbd0d9", inp: "#e4e8ef", am: "#ca8a04", gr: "#15803d", rd: "#b91c1c", bl: "#2563eb", pu: "#7c3aed" },

};



/**

 * @typedef {{ name: string, free?: boolean, tier?: string, family?: 'light'|'dark', shopPerkId?: string }} AppThemeMeta

 */



/** @type {Record<string, AppThemeMeta>} */

export const THEME_META = {

  dark: { name: "Dark 🌙", free: true, tier: "free", family: "dark" },

  light: { name: "Light ☀️", free: true, tier: "free", family: "light" },

  oat: { name: "Lavender mist (Basic)", tier: "basic", family: "light" },

  forest_night: { name: "Forest night (Premium)", tier: "premium", family: "dark" },

  champagne: { name: "Blush paper (PRO)", tier: "pro", family: "light" },

  pro_ink: { name: "Ink well (PRO)", tier: "pro", family: "dark" },

  twilight: { name: "Royal violet (shop)", shopPerkId: "app_twilight", family: "light" },

  dawn: { name: "Velvet rose (shop)", shopPerkId: "app_dawn", family: "light" },

  heritage: { name: "Heritage oak (shop)", shopPerkId: "app_heritage", family: "light" },

  aurora: { name: "Aurora teal (shop)", shopPerkId: "app_aurora", family: "light" },

  graphite: { name: "Graphite mist (shop)", shopPerkId: "app_graphite", family: "light" },

};



export const DK = THEME_PALETTES.dark;

export const LT = THEME_PALETTES.light;

