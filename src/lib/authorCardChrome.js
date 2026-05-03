import {
  getProfileThemeMeta,
  PROF_ANIM_STYLE,
  PROFILE_ACCENT_STYLES,
  PROFILE_FRAME_STYLES,
} from "./profilePageThemes.js";
import { normalizeProfileMeta } from "../utils/coreHelpers.js";

const CARD_META_KEYS = [
  "profileTheme",
  "frameStyle",
  "accentStyle",
  "color",
  "animation",
  "profileEmblem",
  "avatar",
];

/** PostgREST / PG jsonb may expose snake_case; rare string JSON needs parse. */
const SNAKE_TO_CAMEL = {
  profile_theme: "profileTheme",
  frame_style: "frameStyle",
  accent_style: "accentStyle",
  profile_emblem: "profileEmblem",
  nick_color: "nickColor",
};

/**
 * @param {unknown} rawIn
 * @returns {Record<string, unknown>|null}
 */
export function normalizeCardMetaRaw(rawIn) {
  let raw = rawIn;
  if (raw == null) return null;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return null;
  const out = { ...raw };
  for (const [sk, ck] of Object.entries(SNAKE_TO_CAMEL)) {
    if (out[ck] == null && out[sk] != null) out[ck] = out[sk];
  }
  return out;
}

/**
 * Whitelist author fields from API jsonb for card chrome (same enums as profile).
 * @param {object|null|undefined} raw
 * @returns {ReturnType<typeof normalizeProfileMeta>|null}
 */
export function pickAuthorCardMeta(raw) {
  const rawObj = normalizeCardMetaRaw(raw);
  if (!rawObj) return null;
  const slice = {};
  for (const k of CARD_META_KEYS) {
    if (Object.prototype.hasOwnProperty.call(rawObj, k) && rawObj[k] != null && rawObj[k] !== "") {
      slice[k] = rawObj[k];
    }
  }
  const nick = rawObj.nickColor ?? rawObj.nick_color;
  const hasNick = nick != null && String(nick).trim() !== "";
  const colorStr = slice.color != null ? String(slice.color).trim() : "";
  if (hasNick && !colorStr) slice.color = nick;
  return normalizeProfileMeta(slice);
}

/**
 * @typedef {'feed'|'preview'} AuthorCardDensity
 * feed: no infinite frame animation; softer motion on titles when reducedMotion.
 * preview: may attach frame keyframe animation (still respects reducedMotion).
 */

export function getAuthorCardChrome({
  profileMeta: metaIn,
  C,
  density = "feed",
  reducedMotion = false,
}) {
  const meta = metaIn ? normalizeProfileMeta(metaIn) : normalizeProfileMeta({});
  const themeMeta = getProfileThemeMeta(meta.profileTheme);
  const themeBg = themeMeta.bg || null;
  const frameKey = meta.frameStyle || "none";
  const frameRaw = PROFILE_FRAME_STYLES[frameKey] || PROFILE_FRAME_STYLES.none;
  const accentStyle = PROFILE_ACCENT_STYLES[meta.accentStyle || "none"] || PROFILE_ACCENT_STYLES.none;

  const stripFrameAnim = density === "feed" || reducedMotion;
  const frameStyle = { ...frameRaw };
  if (stripFrameAnim && frameStyle.animation) delete frameStyle.animation;

  const frameBorderW = Math.min(3, Math.max(1, Number(frameStyle.borderWidth) || 1));
  /** Zgodnie z ProfileHeroCard: bez tła motywu obramowanie w akcent aplikacji, nie szary C.bd. */
  const frameBorderColor =
    frameStyle.borderColor || (themeBg ? "rgba(255,215,120,0.5)" : `${String(C.am)}66`);
  const frameShadow =
    frameStyle.boxShadow || "0 8px 24px rgba(0,0,0,0.18)";

  let shellAnimation;
  if (!stripFrameAnim && frameRaw.animation) {
    shellAnimation = `profileHeroIn .35s ease-out, ${frameRaw.animation}`;
  }

  const shell = {
    background: themeBg || C.card,
    border: `${frameBorderW}px solid ${frameBorderColor}`,
    borderRadius: 12,
    boxShadow: frameShadow,
    transition: "all .18s",
    position: "relative",
    overflow: "hidden",
    ...(shellAnimation ? { animation: shellAnimation } : {}),
  };

  const shellOverlay =
    themeBg != null
      ? {
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.22))",
          pointerEvents: "none",
          zIndex: 0,
          borderRadius: 12,
        }
      : null;

  const glossOverlay =
    themeBg != null
      ? {
          position: "absolute",
          inset: 0,
          background: "linear-gradient(120deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 38%)",
          pointerEvents: "none",
          zIndex: 0,
          borderRadius: 12,
        }
      : null;

  let nickAnim = { ...(PROF_ANIM_STYLE[meta.animation || "none"] || {}) };
  if (reducedMotion) {
    delete nickAnim.animation;
    if (meta.animation === "glow") {
      nickAnim.textShadow = PROF_ANIM_STYLE.glow?.textShadow || "0 0 8px currentColor";
    }
  }

  const title = {
    color: meta.color || C.am,
    ...nickAnim,
  };

  const useAccent = Boolean(meta.accentStyle && meta.accentStyle !== "none");
  const tagTime = useAccent && accentStyle.chipTx ? accentStyle.chipTx : C.am;
  const tagMeat = useAccent && accentStyle.chipTx ? accentStyle.chipTx : C.bl;
  const tagMuted = C.mu;

  const ratingBadge = {
    background: themeBg ? "rgba(0,0,0,0.55)" : C.am,
    color: themeBg ? "#fde68a" : "#000",
    borderRadius: 6,
    padding: "2px 6px",
    fontSize: 11,
    fontWeight: 800,
    boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
  };

  const rowAccentBorder = frameBorderColor;

  return {
    meta,
    themeBg,
    borderW: frameBorderW,
    borderColor: frameBorderColor,
    shell,
    shellOverlay,
    glossOverlay,
    mediaAreaBg: themeBg ? themeMeta.bg || C.dim : C.dim,
    title,
    tagTime,
    tagMeat,
    tagMuted,
    ratingBadge,
    /** Left border accent for list rows */
    rowAccentBorder,
    accentStyle,
  };
}
