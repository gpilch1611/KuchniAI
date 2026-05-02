import { PROF_KEY } from "../storage.js";

const UID_CTX_KEY = "kai_uid_ctx";

function ctxUid() {
  try {
    return localStorage.getItem(UID_CTX_KEY) || "";
  } catch {
    return "";
  }
}

/** Same key scheme as `scopedKey` + `saveProfApp` in `KuchniAI.jsx`. */
export function scopedProfStorageKey(userId) {
  const uid = String(userId ?? ctxUid() ?? "").trim();
  return uid ? `${PROF_KEY}:${uid}` : PROF_KEY;
}

export function saveScopedProfApp(profileObject, userId) {
  localStorage.setItem(scopedProfStorageKey(userId), JSON.stringify(profileObject));
}
