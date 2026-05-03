import { PERKS } from "../constants.js";
import { PROF_PAGE_THEMES, PROFILE_ACCENT_STYLES, PROF_ANIM_STYLE } from "./profilePageThemes.js";
import { getProfileFrameCatalog, normalizeProfileMeta } from "../utils/coreHelpers.js";

const THEME_IDS = new Set(Object.keys(PROF_PAGE_THEMES));
const FRAME_IDS = new Set(getProfileFrameCatalog().map((f) => f.id));
const ACCENT_IDS = new Set(Object.keys(PROFILE_ACCENT_STYLES));
const ANIM_IDS = new Set(Object.keys(PROF_ANIM_STYLE));
const VALID_PERK_IDS = new Set(PERKS.map((p) => p.id));
const EMBLEM_VALUES = new Set([
  "none",
  "season",
  ...PERKS.filter((p) => p.effect === "emblem_unlock").map((p) => p.value),
]);

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function safeUuidList(arr, maxLen) {
  if (!Array.isArray(arr)) return undefined;
  const out = arr.filter((x) => typeof x === "string" && UUID_RX.test(x)).slice(0, maxLen);
  return out.length ? out : undefined;
}

/**
 * Returns profile_meta safe for persistence: known keys, enum-validated values,
 * stripped unknown perk keys. Preserves social graph ids when valid.
 */
export function sanitizeProfileMetaForStorage(raw) {
  const n = normalizeProfileMeta(raw);
  const out = { ...n };

  if (!THEME_IDS.has(out.profileTheme)) out.profileTheme = "none";
  if (!FRAME_IDS.has(out.frameStyle)) out.frameStyle = "none";
  if (!ACCENT_IDS.has(out.accentStyle)) out.accentStyle = "none";
  if (!ANIM_IDS.has(out.animation)) out.animation = "none";
  if (!EMBLEM_VALUES.has(out.profileEmblem)) out.profileEmblem = "none";

  out.bio = String(out.bio || "").slice(0, 2000);
  out.proIntro = String(out.proIntro || "").slice(0, 2000);
  out.country = String(out.country || "").slice(0, 64);
  out.profileTitle = String(out.profileTitle || "").slice(0, 80);
  out.profileStatus = String(out.profileStatus || "").slice(0, 120);
  delete out.displayName;
  delete out.chefLevel;
  const prRaw = out.privacy && typeof out.privacy === "object" ? out.privacy : {};
  out.privacy = {
    ignoreFriendInvites: !!prRaw.ignoreFriendInvites,
    ignoreDmFromStrangers: !!prRaw.ignoreDmFromStrangers,
  };
  const nRaw = out.notifications && typeof out.notifications === "object" ? out.notifications : {};
  out.notifications = {
    comments: nRaw.comments !== false,
    dm: nRaw.dm !== false,
    battle: nRaw.battle !== false,
    groups: nRaw.groups !== false,
  };
  out.avatar = String(out.avatar || "").slice(0, 24);
  out.color = String(out.color || "").trim().slice(0, 32);

  const filterStrList = (arr, max, maxItem) =>
    (Array.isArray(arr) ? arr : [])
      .filter((x) => typeof x === "string" && x.length <= maxItem)
      .slice(0, max);

  out.unlockedBadges = filterStrList(out.unlockedBadges, 12, 48);
  out.unlockedFrames = filterStrList(out.unlockedFrames, 24, 32).filter((id) => FRAME_IDS.has(id));
  out.unlockedAccents = filterStrList(out.unlockedAccents, 16, 32).filter((id) => ACCENT_IDS.has(id));
  out.unlockedEmblems = filterStrList(out.unlockedEmblems, 12, 32).filter((id) => EMBLEM_VALUES.has(id));
  out.unlockedAvatars = filterStrList(out.unlockedAvatars, 40, 24);
  out.unlockedThemes = filterStrList(out.unlockedThemes, 24, 32).filter((id) => THEME_IDS.has(id));

  const pp = out.purchasedPerks && typeof out.purchasedPerks === "object" ? out.purchasedPerks : {};
  const cleanPerks = {};
  for (const [k, v] of Object.entries(pp)) {
    if (VALID_PERK_IDS.has(k) && (v === 1 || v === true)) cleanPerks[k] = 1;
  }
  out.purchasedPerks = Object.keys(cleanPerks).length ? cleanPerks : {};

  const following = safeUuidList(raw?.following, 2000);
  const followers = safeUuidList(raw?.followers, 2000);
  if (following) out.following = following;
  else delete out.following;
  if (followers) out.followers = followers;
  else delete out.followers;

  out.showcaseSlotsBonus = Math.min(20, Math.max(0, Number(out.showcaseSlotsBonus) || 0));

  return normalizeProfileMeta(out);
}
