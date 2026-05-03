import { SHOP_KEY } from "../storage.js";

const UID_CTX_KEY = "kai_uid_ctx";

function ctxUid() {
  try {
    return localStorage.getItem(UID_CTX_KEY) || "";
  } catch {
    return "";
  }
}

/** Mirrors `scopedKey` / shop helpers in `KuchniAI.jsx`. */
function scopedKey(base, userId) {
  const uid = String(userId || ctxUid() || "").trim();
  return uid ? `${base}:${uid}` : base;
}

export function getShop(userId) {
  try {
    return JSON.parse(localStorage.getItem(scopedKey(SHOP_KEY, userId)) || "{}");
  } catch {
    return {};
  }
}

export function saveShop(s, userId) {
  localStorage.setItem(scopedKey(SHOP_KEY, userId), JSON.stringify(s));
}

export function buyPerk(id, count = 1, userId) {
  const s = getShop(userId);
  s[id] = (s[id] || 0) + count;
  saveShop(s, userId);
}

/** Mirrors `hasPerk` from `KuchniAI.jsx`. */
export function hasScopedPerk(id, userId) {
  if (userId && (getShop(userId)[id] || 0) > 0) return true;
  return (getShop()[id] || 0) > 0;
}
