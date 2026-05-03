/**
 * Shared visual tokens so profile preview modal, full profile page, and edit mode
 * feel like one design system (extension, not a separate skin).
 */
import { getProfileThemeMeta, PROFILE_ACCENT_STYLES } from "./profilePageThemes.js";

/**
 * @param {object} meta normalized profile meta (`normalizeProfileMeta`)
 * @param {Record<string,string>} C theme palette (THEME_PALETTES.*)
 */
export function getProfileShellChrome(meta, C) {
  const themeMeta = getProfileThemeMeta(meta?.profileTheme || "none");
  const hasTheme = !!themeMeta.bg;
  const accent = PROFILE_ACCENT_STYLES[meta?.accentStyle || "none"] || {};
  const accentBorder = accent.chipBd || C.bd;
  const nick = meta?.color || C.am;

  const pageTint = hasTheme
    ? `linear-gradient(168deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.5) 42%, ${C.bg} 100%), ${themeMeta.bg}`
    : C.bg;

  /** Lighter full-view wash — less “wallpaper” than pageTint */
  const pageTintSoft = hasTheme
    ? `linear-gradient(168deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.22) 46%, ${C.bg} 100%), ${themeMeta.bg}`
    : C.bg;

  const surfaceCard = hasTheme ? "rgba(18,20,26,0.78)" : C.card;
  const surfaceMuted = hasTheme ? "rgba(255,255,255,0.055)" : C.dim;

  const modalPanelBg = hasTheme
    ? `linear-gradient(180deg, rgba(22,24,30,0.97) 0%, rgba(14,16,20,0.99) 100%)`
    : C.card;

  const sectionTitleColor = hasTheme ? "rgba(248,250,252,0.95)" : C.tx;
  const dividerSubtle = hasTheme ? "rgba(255,255,255,0.09)" : C.bd;

  return {
    hasTheme,
    pageTint,
    pageTintSoft,
    surfaceCard,
    surfaceMuted,
    accentBorder,
    accentNick: nick,
    modalPanelBg,
    modalPanelBorder: hasTheme ? `1px solid ${accentBorder}` : `1px solid ${C.bd}`,
    modalPanelShadow: hasTheme ? "0 24px 64px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.04)" : "0 20px 60px rgba(0,0,0,0.6)",
    sectionTitleColor,
    sectionEyebrow: C.mu,
    /** Separator between hero block and scrolling sections */
    dividerSubtle,
    /** Primary CTA on tinted panels (e.g. “full profile”) */
    primaryCtaBg: hasTheme ? `linear-gradient(180deg, rgba(245,158,11,0.14) 0%, rgba(245,158,11,0.08) 100%)` : `${C.am}18`,
    primaryCtaBorder: hasTheme ? `1px solid ${accentBorder}` : `1px solid ${C.am}44`,
  };
}
