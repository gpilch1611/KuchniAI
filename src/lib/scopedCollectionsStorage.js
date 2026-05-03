import { COLL_KEY } from "../storage.js";

const UID_CTX_KEY = "kai_uid_ctx";

function ctxUid() {
  try {
    return localStorage.getItem(UID_CTX_KEY) || "";
  } catch {
    return "";
  }
}

/** Same `scopedKey` semantics as `KuchniAI.jsx` collections. */
function scopedKey(base, userId) {
  const uid = String(userId || ctxUid() || "").trim();
  return uid ? `${base}:${uid}` : base;
}

export function getScopedLocalCols(userId) {
  try {
    return JSON.parse(localStorage.getItem(scopedKey(COLL_KEY, userId)) || "[]");
  } catch {
    return [];
  }
}

export function saveScopedLocalCols(cols, userId) {
  localStorage.setItem(scopedKey(COLL_KEY, userId), JSON.stringify(cols));
}
