/**
 * Tytuł przepisu wg języka UI + podglądu cache tłumaczenia EN (session/localStorage).
 * Wyekstrahowane z KuchniAI.jsx dla komponentów poza monolitem (HomeFeed itd.).
 */
import {
  getCachedRecipeTranslation,
  getRecipeTitleForLanguage,
  getRecipeTranslationCacheKey,
} from "../utils/coreHelpers.js";

export function getRecipeTitleForLang(recipe, lang) {
  const cached = getCachedRecipeTranslation(getRecipeTranslationCacheKey(recipe, "en"));
  return getRecipeTitleForLanguage(recipe, lang, cached?.title);
}
