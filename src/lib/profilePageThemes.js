/** Profile background themes, frame/accent styles, and helpers shared by profile UI. */

export const PROF_PAGE_THEMES = {
  none: { name: "Brak", icon: "⬛", bg: null, free: true, decor: [] },
  aurora: {
    name: "Aurora",
    icon: "🌌",
    bg: "linear-gradient(135deg,#0f0c29,#302b63,#24243e)",
    free: false,
    tier: "basic",
    decor: [
      { e: "✨", t: "8%", l: "6%", fs: 20, op: 0.7, ro: 10 },
      { e: "💫", t: "20%", r: "9%", fs: 28, op: 0.6, ro: -15 },
      { e: "🌟", t: "60%", l: "3%", fs: 16, op: 0.5, ro: 20 },
      { e: "⭐", t: "70%", r: "4%", fs: 22, op: 0.6, ro: -5 },
      { e: "🌌", t: "40%", l: "85%", fs: 26, op: 0.4, ro: 0 },
    ],
  },
  sunset: {
    name: "Zachód słońca",
    icon: "🌇",
    bg: "linear-gradient(135deg,#c0392b,#e67e22,#f39c12)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🌇", t: "5%", l: "7%", fs: 28, op: 0.55, ro: 0 },
      { e: "🌅", t: "55%", r: "5%", fs: 24, op: 0.5, ro: 0 },
      { e: "🌤️", t: "15%", r: "12%", fs: 22, op: 0.45, ro: -8 },
      { e: "☁️", t: "65%", l: "6%", fs: 18, op: 0.4, ro: 5 },
      { e: "✨", t: "35%", r: "8%", fs: 14, op: 0.6, ro: 15 },
    ],
  },
  ocean: {
    name: "Ocean",
    icon: "🌊",
    bg: "linear-gradient(160deg,#0d47a1,#1565c0,#0077b6)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🌊", t: "10%", l: "5%", fs: 26, op: 0.55, ro: -10 },
      { e: "🐚", t: "60%", r: "6%", fs: 20, op: 0.6, ro: 15 },
      { e: "🐠", t: "25%", r: "9%", fs: 18, op: 0.5, ro: -5 },
      { e: "🌊", t: "70%", l: "4%", fs: 22, op: 0.4, ro: 8 },
      { e: "⚓", t: "40%", l: "88%", fs: 16, op: 0.45, ro: -12 },
    ],
  },
  forest: {
    name: "Las",
    icon: "🌲",
    bg: "linear-gradient(135deg,#0a3d0a,#1a5e1a,#2d7a2d)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🌲", t: "5%", l: "4%", fs: 32, op: 0.55, ro: -5 },
      { e: "🌿", t: "55%", r: "5%", fs: 22, op: 0.6, ro: 10 },
      { e: "🍄", t: "65%", l: "6%", fs: 18, op: 0.55, ro: -8 },
      { e: "🦋", t: "20%", r: "8%", fs: 20, op: 0.5, ro: 15 },
      { e: "🌱", t: "40%", l: "88%", fs: 16, op: 0.5, ro: 0 },
    ],
  },
  autumn: {
    name: "Jesień",
    icon: "🍂",
    bg: "linear-gradient(135deg,#7B2D00,#C0550A,#D4840A)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🍂", t: "6%", l: "5%", fs: 28, op: 0.75, ro: -20 },
      { e: "🍁", t: "12%", r: "7%", fs: 24, op: 0.7, ro: 25 },
      { e: "🍂", t: "55%", l: "3%", fs: 20, op: 0.6, ro: 10 },
      { e: "🌾", t: "62%", r: "5%", fs: 22, op: 0.65, ro: -12 },
      { e: "🍁", t: "30%", l: "88%", fs: 18, op: 0.55, ro: 35 },
      { e: "🍂", t: "75%", l: "60%", fs: 16, op: 0.5, ro: -5 },
    ],
  },
  winter: {
    name: "Zima",
    icon: "❄️",
    bg: "linear-gradient(135deg,#0d1b2a,#1b2838,#0f3460)",
    free: false,
    tier: "premium",
    decor: [
      { e: "❄️", t: "8%", l: "6%", fs: 26, op: 0.7, ro: 0 },
      { e: "❄️", t: "15%", r: "8%", fs: 20, op: 0.65, ro: 45 },
      { e: "⛄", t: "58%", r: "6%", fs: 24, op: 0.6, ro: 0 },
      { e: "❄️", t: "65%", l: "5%", fs: 18, op: 0.55, ro: -30 },
      { e: "🌨️", t: "35%", l: "87%", fs: 22, op: 0.5, ro: 15 },
      { e: "❄️", t: "45%", l: "45%", fs: 14, op: 0.45, ro: 60 },
    ],
  },
  candy: {
    name: "Cukierki",
    icon: "🍬",
    bg: "linear-gradient(135deg,#c2185b,#e91e8c,#ad1457)",
    free: false,
    tier: "premium",
    decor: [
      { e: "🍬", t: "7%", l: "5%", fs: 26, op: 0.7, ro: -15 },
      { e: "🍭", t: "18%", r: "7%", fs: 24, op: 0.65, ro: 20 },
      { e: "🍩", t: "58%", r: "5%", fs: 22, op: 0.6, ro: 0 },
      { e: "🍫", t: "65%", l: "4%", fs: 20, op: 0.55, ro: 10 },
      { e: "✨", t: "35%", l: "88%", fs: 16, op: 0.65, ro: 0 },
    ],
  },
  gold: {
    name: "Złoto",
    icon: "✨",
    bg: "linear-gradient(135deg,#b8860b,#daa520,#ffd700)",
    free: false,
    tier: "pro",
    decor: [
      { e: "✨", t: "8%", l: "6%", fs: 22, op: 0.8, ro: 0 },
      { e: "💛", t: "20%", r: "8%", fs: 20, op: 0.7, ro: -10 },
      { e: "🏆", t: "58%", r: "5%", fs: 26, op: 0.65, ro: 0 },
      { e: "⭐", t: "65%", l: "4%", fs: 18, op: 0.7, ro: 15 },
      { e: "💫", t: "35%", l: "88%", fs: 20, op: 0.6, ro: -20 },
    ],
  },
  grill: {
    name: "Grill 🔥",
    icon: "🔥",
    bg: "linear-gradient(135deg,#1a0800,#3d1100,#5c2000)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🔥", t: "6%", l: "5%", fs: 30, op: 0.75, ro: -10 },
      { e: "🥩", t: "18%", r: "7%", fs: 26, op: 0.65, ro: 15 },
      { e: "🍖", t: "55%", r: "5%", fs: 24, op: 0.6, ro: -8 },
      { e: "🔥", t: "65%", l: "3%", fs: 22, op: 0.7, ro: 5 },
      { e: "🌭", t: "35%", l: "87%", fs: 18, op: 0.55, ro: -20 },
      { e: "💨", t: "75%", l: "55%", fs: 16, op: 0.4, ro: 0 },
    ],
  },
  italian: {
    name: "Kuchnia włoska 🍕",
    icon: "🍕",
    bg: "linear-gradient(135deg,#8B0000,#a31515,#006400)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🍕", t: "6%", l: "5%", fs: 28, op: 0.7, ro: -10 },
      { e: "🍝", t: "18%", r: "7%", fs: 24, op: 0.65, ro: 15 },
      { e: "🫙", t: "58%", r: "5%", fs: 22, op: 0.6, ro: -8 },
      { e: "🧄", t: "65%", l: "3%", fs: 20, op: 0.6, ro: 0 },
      { e: "🍷", t: "35%", l: "87%", fs: 22, op: 0.55, ro: -12 },
    ],
  },
  street: {
    name: "Street Food 🌮",
    icon: "🌮",
    bg: "linear-gradient(135deg,#0a0a06,#1a1a0f,#252510)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🌮", t: "7%", l: "5%", fs: 28, op: 0.7, ro: -15 },
      { e: "🌯", t: "20%", r: "7%", fs: 24, op: 0.65, ro: 20 },
      { e: "🍟", t: "58%", r: "5%", fs: 22, op: 0.6, ro: -8 },
      { e: "🌭", t: "65%", l: "3%", fs: 20, op: 0.6, ro: 5 },
      { e: "🥤", t: "35%", l: "87%", fs: 20, op: 0.55, ro: -10 },
    ],
  },
  finedining: {
    name: "Fine Dining 🍷",
    icon: "🍷",
    bg: "linear-gradient(135deg,#050505,#111111,#1a1a00)",
    free: false,
    tier: "premium",
    decor: [
      { e: "🍷", t: "7%", l: "5%", fs: 26, op: 0.7, ro: -10 },
      { e: "🕯️", t: "18%", r: "7%", fs: 24, op: 0.65, ro: 0 },
      { e: "🌹", t: "58%", r: "5%", fs: 22, op: 0.6, ro: -8 },
      { e: "🥂", t: "65%", l: "3%", fs: 20, op: 0.65, ro: 15 },
      { e: "✨", t: "35%", l: "87%", fs: 18, op: 0.6, ro: 0 },
    ],
  },
  asian: {
    name: "Azjatycka 🍜",
    icon: "🍜",
    bg: "linear-gradient(135deg,#08080f,#10101f,#16162a)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🏮", t: "7%", l: "5%", fs: 26, op: 0.7, ro: -5 },
      { e: "🍜", t: "18%", r: "7%", fs: 24, op: 0.65, ro: 10 },
      { e: "🎋", t: "58%", r: "5%", fs: 22, op: 0.6, ro: -15 },
      { e: "🥢", t: "65%", l: "3%", fs: 20, op: 0.6, ro: 30 },
      { e: "🌸", t: "35%", l: "87%", fs: 20, op: 0.55, ro: 0 },
    ],
  },
  desserts: {
    name: "Desery 🍰",
    icon: "🍰",
    bg: "linear-gradient(135deg,#4a0020,#6d0030,#8c0040)",
    free: false,
    tier: "basic",
    decor: [
      { e: "🍰", t: "6%", l: "5%", fs: 28, op: 0.7, ro: -10 },
      { e: "🧁", t: "18%", r: "7%", fs: 26, op: 0.65, ro: 15 },
      { e: "🍩", t: "58%", r: "5%", fs: 24, op: 0.6, ro: -8 },
      { e: "🍫", t: "65%", l: "3%", fs: 22, op: 0.6, ro: 5 },
      { e: "🍒", t: "35%", l: "87%", fs: 18, op: 0.55, ro: -20 },
    ],
  },
  chefroyale: {
    name: "Chef Royale 👑",
    icon: "👑",
    bg: "linear-gradient(135deg,#120f1d,#2a1e46,#4b3a1c)",
    free: false,
    tier: "pro",
    decor: [
      { e: "👑", t: "8%", l: "6%", fs: 26, op: 0.75, ro: 0 },
      { e: "🍷", t: "18%", r: "8%", fs: 22, op: 0.6, ro: 10 },
      { e: "✨", t: "58%", r: "5%", fs: 20, op: 0.75, ro: -5 },
      { e: "🍽️", t: "66%", l: "4%", fs: 20, op: 0.6, ro: 8 },
      { e: "🏆", t: "36%", l: "87%", fs: 18, op: 0.55, ro: -12 },
    ],
  },
  ironkitchen: {
    name: "Żelazna Kuchnia ⚔️",
    icon: "⚔️",
    bg: "linear-gradient(135deg,#0f1318,#1e2730,#2f1f16)",
    free: false,
    tier: "premium",
    decor: [
      { e: "⚔️", t: "8%", l: "6%", fs: 24, op: 0.68, ro: -10 },
      { e: "🛡️", t: "20%", r: "8%", fs: 22, op: 0.62, ro: 8 },
      { e: "🔥", t: "58%", r: "5%", fs: 22, op: 0.68, ro: -6 },
      { e: "🥘", t: "66%", l: "4%", fs: 20, op: 0.58, ro: 12 },
      { e: "⛓️", t: "36%", l: "87%", fs: 18, op: 0.5, ro: 0 },
    ],
  },
  mist: {
    name: "Mgła poranna",
    icon: "🌫️",
    bg: "linear-gradient(165deg,#e8eef5,#dce7f0,#cfdcea)",
    free: false,
    tier: "premium",
    decor: [
      { e: "🌫️", t: "12%", l: "8%", fs: 22, op: 0.5, ro: 0 },
      { e: "💧", t: "22%", r: "10%", fs: 18, op: 0.45, ro: -12 },
      { e: "🌿", t: "62%", r: "6%", fs: 20, op: 0.42, ro: 8 },
      { e: "☁️", t: "38%", l: "84%", fs: 24, op: 0.38, ro: -6 },
    ],
  },
};

/**
 * Profile card frames: optional borderWidth (default 1), boxShadow stacks for “wide” inlaid borders,
 * and animation names defined on ProfileHeroCard’s stylesheet.
 */
export const PROFILE_FRAME_STYLES = {
  none: {},
  classic: {
    borderWidth: 2,
    borderColor: "rgba(148,163,184,0.72)",
    boxShadow:
      "0 12px 28px rgba(0,0,0,0.38), inset 0 0 0 1px rgba(148,163,184,0.22), inset 0 0 0 5px rgba(15,23,42,0.12)",
  },
  soft_glow: {
    borderWidth: 2,
    borderColor: "rgba(96,165,250,0.65)",
    boxShadow:
      "0 12px 28px rgba(0,0,0,0.36), 0 0 22px rgba(96,165,250,0.2), inset 0 0 0 1px rgba(96,165,250,0.28), inset 0 0 0 5px rgba(59,130,246,0.06)",
  },
  wide_pearl: {
    borderWidth: 3,
    borderColor: "rgba(226,232,240,0.88)",
    boxShadow:
      "0 14px 32px rgba(0,0,0,0.4), inset 0 0 0 2px rgba(255,255,255,0.38), inset 0 0 0 8px rgba(148,163,184,0.12)",
  },
  tapestry: {
    borderWidth: 3,
    borderColor: "rgba(180,83,9,0.58)",
    boxShadow:
      "0 14px 32px rgba(0,0,0,0.42), inset 0 0 0 2px rgba(251,191,36,0.38), inset 0 0 0 7px rgba(120,53,15,0.18), 0 0 0 1px rgba(251,191,36,0.22)",
  },
  copper_line: {
    borderWidth: 3,
    borderColor: "rgba(217,119,6,0.78)",
    boxShadow:
      "0 14px 32px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(254,243,199,0.28), inset 0 0 0 6px rgba(146,64,14,0.18)",
  },
  chef_bronze: {
    borderWidth: 3,
    borderColor: "rgba(205,127,50,0.78)",
    boxShadow: "0 18px 40px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(205,127,50,0.35), inset 0 0 0 6px rgba(90,50,20,0.2)",
  },
  chef_silver: {
    borderWidth: 3,
    borderColor: "rgba(203,213,225,0.88)",
    boxShadow:
      "0 18px 40px rgba(0,0,0,0.45), 0 0 14px rgba(226,232,240,0.12), inset 0 0 0 2px rgba(255,255,255,0.28), inset 0 0 0 6px rgba(100,116,139,0.15)",
  },
  chef_diamond: {
    borderWidth: 3,
    borderColor: "rgba(34,211,238,0.82)",
    boxShadow:
      "0 18px 40px rgba(0,0,0,0.45), 0 0 20px rgba(34,211,238,0.26), inset 0 0 0 2px rgba(165,243,252,0.38), inset 0 0 0 6px rgba(8,145,178,0.15)",
  },
  midnight_bevel: {
    borderWidth: 3,
    borderColor: "rgba(51,65,85,0.92)",
    boxShadow:
      "0 18px 42px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(148,163,184,0.32), inset 0 0 0 8px rgba(15,23,42,0.35), 0 0 24px rgba(59,130,246,0.12)",
  },
  sage_trim: {
    borderWidth: 3,
    borderColor: "rgba(74,222,128,0.58)",
    boxShadow:
      "0 16px 38px rgba(0,0,0,0.42), inset 0 0 0 2px rgba(187,247,208,0.38), inset 0 0 0 7px rgba(22,101,52,0.15)",
  },
  rose_luxe: {
    borderWidth: 3,
    borderColor: "rgba(244,114,182,0.78)",
    boxShadow:
      "0 18px 42px rgba(0,0,0,0.48), inset 0 0 0 2px rgba(251,207,232,0.42), inset 0 0 0 8px rgba(157,23,77,0.12), 0 0 20px rgba(244,114,182,0.18)",
  },
  neon_edge: {
    borderWidth: 3,
    borderColor: "rgba(34,211,238,0.78)",
    boxShadow:
      "0 18px 42px rgba(0,0,0,0.5), 0 0 28px rgba(34,211,238,0.38), inset 0 0 0 2px rgba(165,243,252,0.45)",
    animation: "profileHeroFrameNeon 2.8s ease-in-out infinite",
  },
  aurora_crown: {
    borderWidth: 4,
    borderColor: "rgba(167,139,250,0.68)",
    boxShadow:
      "0 20px 44px rgba(0,0,0,0.52), 0 0 30px rgba(167,139,250,0.26), inset 0 0 0 2px rgba(221,214,254,0.38), inset 0 0 0 9px rgba(76,29,149,0.12)",
    animation: "profileHeroFrameAurora 5s ease-in-out infinite",
  },
  chrono_gold: {
    borderWidth: 3,
    borderColor: "rgba(234,179,8,0.74)",
    boxShadow:
      "0 18px 42px rgba(0,0,0,0.48), inset 0 0 0 2px rgba(254,240,138,0.52), inset 0 0 0 8px rgba(113,63,18,0.18), 0 0 26px rgba(250,204,21,0.22)",
    animation: "profileHeroFrameChrono 4s ease-in-out infinite",
  },
  gold: {
    borderWidth: 3,
    borderColor: "rgba(255,215,120,0.85)",
    boxShadow:
      "0 18px 40px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(255,237,160,0.48), inset 0 0 0 7px rgba(180,83,9,0.15), 0 0 12px rgba(250,204,21,0.22)",
  },
  ember: {
    borderWidth: 3,
    borderColor: "rgba(248,113,113,0.82)",
    boxShadow:
      "0 18px 40px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(254,202,202,0.38), inset 0 0 0 6px rgba(127,29,29,0.2), 0 0 18px rgba(248,113,113,0.28)",
    animation: "profileHeroFrameEmber 2.4s ease-in-out infinite",
  },
  obsidian: {
    borderWidth: 3,
    borderColor: "rgba(15,23,42,0.96)",
    boxShadow:
      "0 20px 48px rgba(0,0,0,0.65), inset 0 0 0 2px rgba(148,163,184,0.48), inset 0 0 0 10px rgba(30,41,59,0.48), 0 0 22px rgba(99,102,241,0.16)",
  },
  sapphire: {
    borderWidth: 3,
    borderColor: "rgba(59,130,246,0.88)",
    boxShadow:
      "0 18px 44px rgba(0,0,0,0.52), inset 0 0 0 2px rgba(191,219,254,0.52), inset 0 0 0 8px rgba(30,58,138,0.26), 0 0 26px rgba(59,130,246,0.36)",
    animation: "profileHeroFrameSapphire 3.2s ease-in-out infinite",
  },
  holo: {
    borderWidth: 3,
    borderColor: "rgba(244,114,182,0.52)",
    boxShadow:
      "0 18px 44px rgba(0,0,0,0.5), inset 0 0 0 2px rgba(167,243,208,0.48), inset 0 0 0 7px rgba(59,130,246,0.14)",
    animation: "profileHeroFrameHolo 4.5s linear infinite",
  },
  rose_deluxe: {
    borderWidth: 3,
    borderColor: "rgba(251,113,133,0.82)",
    boxShadow:
      "0 18px 44px rgba(0,0,0,0.48), inset 0 0 0 2px rgba(255,228,230,0.55), inset 0 0 0 8px rgba(159,18,57,0.15), 0 0 28px rgba(251,113,133,0.24)",
    animation: "profileHeroFrameRose 3.5s ease-in-out infinite",
  },
};

export const PROFILE_ACCENT_STYLES = {
  none: {},
  crimson: { chipBg: "rgba(248,113,113,0.16)", chipBd: "rgba(248,113,113,0.45)", chipTx: "#fda4af" },
  arcane: { chipBg: "rgba(167,139,250,0.16)", chipBd: "rgba(167,139,250,0.45)", chipTx: "#c4b5fd" },
};

export const PROF_ANIM_STYLE = {
  none: {},
  glow: { textShadow: "0 0 8px currentColor" },
  rainbow: { animation: "rainbow 3s linear infinite" },
  pulse: { animation: "pulse 1.5s ease-in-out infinite" },
  fire: { animation: "fireNick 3s ease-in-out infinite alternate", display: "inline-block" },
  galaxy: { animation: "galaxyNick 6s linear infinite", display: "inline-block" },
};

export function getProfileThemeMeta(profileTheme) {
  const themeId = profileTheme || "none";
  return PROF_PAGE_THEMES[themeId] || PROF_PAGE_THEMES.none;
}

export function normalizeExtUrl(raw) {
  const v = String(raw || "").trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v}`;
}
