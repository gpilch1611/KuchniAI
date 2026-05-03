import { pickAuthorCardMeta } from "./authorCardChrome.js";

/** Keep public feed `authorCardMeta` in sync with profile chrome (DB + merged local). */
export function patchOwnRecipesAuthorCardMeta(setPub, userId, profileMeta) {
  if (typeof setPub !== "function" || !userId) return;
  const card = pickAuthorCardMeta(profileMeta);
  if (!card) return;
  const uid = String(userId);
  setPub((prev) =>
    prev.map((r) => (String(r.authorId) === uid ? { ...r, authorCardMeta: card } : r)),
  );
}
