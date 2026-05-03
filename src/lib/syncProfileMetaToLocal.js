import { PROF_DEFAULT, normalizeProfileMeta } from "../utils/coreHelpers.js";
import { getProfileMeta, updateProfileMeta } from "../services/profile.js";
import { getScopedProfApp, saveScopedProfApp as saveProfApp } from "./profileAppScopedStorage.js";
import { getShop, saveShop } from "./scopedShopStorage.js";
import { sanitizeProfileMetaForStorage } from "./sanitizeProfileMeta.js";
import { debugAgentLog } from "./debugAgentLog.js";

/** Hero / card chrome: DB often has only defaults while local has the real pick — do not let remote wipe it. */
const CHROME_KEYS = [
  "profileTheme",
  "frameStyle",
  "accentStyle",
  "animation",
  "profileEmblem",
  "color",
  "avatar",
];

function isWeakServerChrome(key, value) {
  if (value === undefined || value === null) return true;
  if (key === "color") {
    const s = String(value).trim();
    return s === "" || s === String(PROF_DEFAULT.color);
  }
  if (key === "avatar") {
    const s = String(value).trim();
    return s === "" || s === String(PROF_DEFAULT.avatar);
  }
  const s = String(value).trim();
  return s === "" || s === "none";
}

function mergeRemoteAndLocalProfileMeta(local, remote) {
  const l = local && typeof local === "object" ? local : {};
  const r = remote && typeof remote === "object" ? remote : {};
  const out = { ...l, ...r };
  for (const k of CHROME_KEYS) {
    if (isWeakServerChrome(k, r[k]) && !isWeakServerChrome(k, l[k])) {
      out[k] = l[k];
    }
  }
  return normalizeProfileMeta(out);
}

/**
 * Merges remote profile meta with local app profile + shop perks for `userId`.
 */
export async function syncProfileMetaToLocal(userId) {
  if (!userId) return normalizeProfileMeta(getScopedProfApp());
  let remote = {};
  let remoteFetchOk = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      remote = await getProfileMeta(userId);
      remoteFetchOk = true;
      break;
    } catch {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 350 + attempt * 150));
      }
    }
  }
  const local = normalizeProfileMeta(getScopedProfApp(userId));
  if (!remoteFetchOk) {
    debugAgentLog({
      location: "syncProfileMetaToLocal.js",
      message: "remote_skipped_no_save",
      data: { userId: String(userId).slice(0, 8) },
      hypothesisId: "H-merge",
    });
    return local;
  }
  const merged = mergeRemoteAndLocalProfileMeta(local, remote);
  // #region agent log
  debugAgentLog({
    location: "syncProfileMetaToLocal.js",
    message: "merged",
    data: {
      remoteTheme: remote?.profileTheme,
      localTheme: local?.profileTheme,
      mergedTheme: merged?.profileTheme,
    },
    hypothesisId: "H-merge",
  });
  // #endregion
  const remotePerks =
    remote?.purchasedPerks && typeof remote.purchasedPerks === "object" ? remote.purchasedPerks : {};
  const localPerks = getShop(userId);
  const mergedPerks = { ...localPerks, ...remotePerks };
  if (Object.keys(mergedPerks).length > 0) {
    saveShop(mergedPerks, userId);
    merged.purchasedPerks = mergedPerks;
  }
  saveProfApp(merged, userId);
  const remoteNormalized = normalizeProfileMeta(remote);
  const shouldSyncBack = JSON.stringify(remoteNormalized) !== JSON.stringify(merged);
  if (shouldSyncBack) {
    try {
      await updateProfileMeta(userId, sanitizeProfileMetaForStorage(merged));
      try {
        const verify = await getProfileMeta(userId);
        // #region agent log
        debugAgentLog({
          location: "syncProfileMetaToLocal.js",
          message: "persist_verify",
          data: {
            themeAfterWrite: verify?.profileTheme,
            keysAfterWrite: Object.keys(verify || {}).length,
          },
          hypothesisId: "H-persist-ok",
        });
        // #endregion
      } catch {
        /* verify fetch optional */
      }
    } catch (e) {
      // #region agent log
      debugAgentLog({
        location: "syncProfileMetaToLocal.js",
        message: "updateProfileMeta_failed",
        data: { code: String(e?.code || ""), msg: String(e?.message || "").slice(0, 120) },
        hypothesisId: "H-persist",
      });
      // #endregion
    }
  }
  return merged;
}
