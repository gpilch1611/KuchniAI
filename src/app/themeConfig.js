import { TIERS as TIERS_CFG } from "../constants.js";

export const TIERS = TIERS_CFG;

export const THEME_PALETTES = {
  dark: {
    bg: "#0f0f0f",
    card: "#181818",
    hov: "#232323",
    bd: "#3a3a3a",
    tx: "#ede8dd",
    mu: "#9a9187",
    dim: "#161616",
    inp: "#121212",
    am: "#f59e0b",
    gr: "#4ade80",
    rd: "#f87171",
    bl: "#60a5fa",
    pu: "#a78bfa",
  },
  light: {
    bg: "#f4f1ec",
    card: "#ffffff",
    hov: "#ede9e3",
    bd: "#ddd8d0",
    tx: "#1c1917",
    mu: "#7a7268",
    dim: "#e8e3db",
    inp: "#ede9e3",
    am: "#d97706",
    gr: "#16a34a",
    rd: "#dc2626",
    bl: "#2563eb",
    pu: "#7c3aed",
  },
};

export const THEME_META = {
  dark: { name: "Dark 🌙", free: true, price: 0, tier: "free" },
  light: { name: "Light ☀️", free: true, price: 0, tier: "free" },
};

export const DK = THEME_PALETTES.dark;
export const LT = THEME_PALETTES.light;
