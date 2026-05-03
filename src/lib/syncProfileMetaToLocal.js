import { normalizeProfileMeta } from "../utils/coreHelpers.js";
import { getProfileMeta, updateProfileMeta } from "../services/profile.js";
import { getScopedProfApp, saveScopedProfApp as saveProfApp } from "./profileAppScopedStorage.js";
import { getShop, saveShop } from "./scopedShopStorage.js";

/**
 * Merges remote profile meta with local app profile + shop perks for `userId`.
 */
export async function syncProfileMetaToLocal(userId) {
  if (!userId) return normalizeProfileMeta(getScopedProfApp());
  let remote = {};
  try {
    remote = await getProfileMeta(userId);
  } catch {
    /* keep local */
  }
  const local = normalizeProfileMeta(getScopedProfApp(userId));
  const merged = normalizeProfileMeta({ ...local, ...remote });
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
      await updateProfileMeta(userId, merged);
    } catch {
      /* offline */
    }
  }
  return merged;
}
