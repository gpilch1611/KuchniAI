import { PROF_DEFAULT, normalizeProfileMeta } from "../utils/coreHelpers.js";
import { PROF_KEY } from "../storage.js";

const UID_CTX_KEY = "kai_uid_ctx";

function ctxUid() {
  try {
    return localStorage.getItem(UID_CTX_KEY) || "";
  } catch {
    return "";
  }
}

/** Same as `scopedKey` in `KuchniAI.jsx` for profile keys. */
function scopedKey(base, userId) {
  const uid = String(userId || ctxUid() || "").trim();
  return uid ? `${base}:${uid}` : base;
}

function readScoped(base, userId, fallback) {
  try {
    return JSON.parse(localStorage.getItem(scopedKey(base, userId)) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

/** Same semantics as `getProfApp` in `KuchniAI.jsx`. */
export function getScopedProfApp(userId) {
  const hasExplicitUid = String(userId || "").trim().length > 0;
  const scoped = readScoped(PROF_KEY, userId, null);
  const legacy = hasExplicitUid ? null : readScoped(PROF_KEY, "", null);
  return normalizeProfileMeta(scoped || legacy || PROF_DEFAULT);
}

export function scopedProfStorageKey(userId) {
  return scopedKey(PROF_KEY, userId);
}

export function saveScopedProfApp(profileObject, userId) {
  localStorage.setItem(scopedKey(PROF_KEY, userId), JSON.stringify(profileObject));
}
