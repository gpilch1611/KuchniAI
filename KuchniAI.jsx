import { useState, useEffect, useRef, useMemo, useCallback, Suspense } from "react";

import {
  MC,
  PERKS as PERKS_CFG,
  PERK_PACKAGES as PERK_PACKAGES_CFG,
  BADGES,
  PERK_BADGES,
  ME,
  LEAGUES,
} from "./src/constants.js";
import "./src/app/premiumAppThemes.css";
import { TIERS, THEME_META, DK, LT, THEME_PALETTES } from "./src/app/themeConfig.js";
import { appThemeIsDarkFamily, getUnlockedAppThemeIds } from "./src/lib/appThemeUnlock.js";
import { sanitizeProfileMetaForStorage } from "./src/lib/sanitizeProfileMeta.js";
import { getAuthorCardChrome, pickAuthorCardMeta } from "./src/lib/authorCardChrome.js";
import { patchOwnRecipesAuthorCardMeta } from "./src/lib/patchPubAuthorCardMeta.js";
import { geocodePlaceName } from "./src/lib/geocodePlace.js";
import { usePrefersReducedMotion } from "./src/hooks/usePrefersReducedMotion.js";
import { getTierBenefitSummary, pickTierPreviewAppPaletteId } from "./src/lib/tierBenefits.js";

import {
  signUp,
  verifyOtp,
  signIn,
  signOut,
  getCurrentUser,
  createStripeCheckout,
  resendOtp,
  getNotifSeenAt,
  setUserTier,
  subscribeNewsletter,
  unsubscribeNewsletter,
  getAllUsers,
  getModerators,
  updateUsername,
  updateAuthPassword,
  updateProfileMeta,
  getProfileMeta,
  updateUserStreak,
  getStreakLeaderboard,
  signOutEverywhere,
  profileSetHomeLocation,
} from "./src/services/profile.js";

import {
  generateRecipeViaEdge,
  getMyRecipes,
  addRecipe,
  updateRecipe,
  deleteRecipe,
  shareRecipe,
  unshareRecipe,
  getPublicRecipes,
  getAiUsage,
  recordAdReward,
  getAiHistory,
  addAiHistory,
  adminDeleteRecipe,
  shareRecipeToFamily,
  getBattleSubmissions,
  submitToBattle,
  voteBattleSubmission,
  clearBattleSubmissions,
} from "./src/services/recipes.js";

import { getPublicProfilesByUsernames, getSession, uploadRecipePhoto } from "./src/lib/api.js";
import { exportUserDataViaEdge, deleteAccountViaEdge } from "./src/lib/apiEdge.js";
import { getRecipeTitleForLang } from "./src/lib/getRecipeTitleForLang.js";
import { PROF_PAGE_THEMES, normalizeExtUrl } from "./src/lib/profilePageThemes.js";
import { getScopedProfApp, saveScopedProfApp as saveProfApp } from "./src/lib/profileAppScopedStorage.js";
import { buyPerk, getShop, hasScopedPerk as hasPerk, saveShop } from "./src/lib/scopedShopStorage.js";

import {
  getFavorites,
  addFavorite,
  removeFavorite,
  getFamilyChat,
  sendFamilyMessage,
  getFamilyCollections,
  createFamilyCollection,
  getFamilySharedRecipes,
  createReport,
  getReports as getReportsApi,
  resolveReport,
  deleteReport,
  getGlobalMessages,
  sendGlobalMessage,
  subscribeGlobalChat,
  unsubscribeGlobalChat,
  getDirectConversations,
  getDirectMessages,
  sendDirectMessage,
  subscribeDirectMessages,
  unsubscribeDirectMessages,
  getCommunityGroupMessages,
  sendCommunityGroupMessage,
  subscribeCommunityGroupChat,
  unsubscribeCommunityGroupChat,
  getCommunityGroups,
  createCommunityGroup,
  joinCommunityGroup,
  leaveCommunityGroup,
  getSocialModuleStatus,
  listMyBlocksDetailed,
  blockUser,
  unblockUser,
} from "./src/services/social.js";

import { useOverlayDepth } from "./src/contexts/OverlayDepthContext.jsx";
import CostMdl from "./src/components/CostMdl.jsx";
import { useEscapeCloseStack } from "./src/hooks/useEscapeCloseStack.js";
import { useAppBootstrap } from "./src/hooks/useAppBootstrap.js";
import { useLiveNotifications } from "./src/hooks/useLiveNotifications.js";
import { usePlannerPantryLiveSync } from "./src/hooks/usePlannerPantryLiveSync.js";
import { useRecipesLiveSync } from "./src/hooks/useRecipesLiveSync.js";
import { useProfileCrossDeviceHydration } from "./src/hooks/useProfileCrossDeviceHydration.js";
import {
  useProfileMetaLiveSync,
  KAI_PROFILE_META_REMOTE_EVENT,
  emitProfileMetaRemote,
} from "./src/hooks/useProfileMetaLiveSync.js";
import { useShoppingRemoteSync } from "./src/hooks/useShoppingRemoteSync.js";
import { useDirectMessagesMigration } from "./src/hooks/useDirectMessagesMigration.js";
import { useRecipeDnDOrder } from "./src/hooks/useRecipeDnDOrder.js";
import { useAppSessionActions } from "./src/hooks/useAppSessionActions.js";
import { useRecipeActions } from "./src/hooks/useRecipeActions.js";
import { usePublicRecipeInteractions } from "./src/hooks/usePublicRecipeInteractions.js";
import { useHomeFilters } from "./src/hooks/useHomeFilters.ts";
import { useResponsiveLayout } from "./src/hooks/useResponsiveLayout.js";
import { useSelectionState } from "./src/hooks/useSelectionState.js";
import { useNotificationsState, refreshMyCommentsCount } from "./src/hooks/useNotificationsState.js";
import { useUnifiedModalState } from "./src/hooks/useUnifiedModalState.js";

import ModalHost from "./src/components/ModalHost.jsx";
import AppThemePickerContent from "./src/components/AppThemePickerContent.jsx";
import MainRecipePanel from "./src/components/MainRecipePanel.jsx";
import { RCard, RRow } from "./src/components/RecipeCards.jsx";
import HeaderBar from "./src/components/HeaderBar.jsx";
import MobileBottomNav from "./src/components/MobileBottomNav.jsx";
import DesktopTopNav from "./src/components/DesktopTopNav.jsx";
import NewsletterBar from "./src/components/NewsletterBar.jsx";
import BootErrorBanner from "./src/components/BootErrorBanner.jsx";
import AppViewport from "./src/components/AppViewport.jsx";
import HomeFeed from "./src/components/HomeFeed.jsx";
import Mdl from "./src/components/Mdl.jsx";
import BootSkeletonGrid from "./src/components/BootSkeletonGrid.jsx";
import { Lb, PremiumGate } from "./src/components/profile/ProfileFormPrimitives.jsx";
import ProfileHeroCard from "./src/components/profile/ProfileHeroCard.jsx";
import UserProfilePreview from "./src/components/profile/UserProfilePreview.jsx";
import UserProfileFullView from "./src/components/profile/UserProfileFullView.jsx";
import PerkShopMdl from "./src/components/perks/PerkShopMdl.jsx";
import ChatFloatMdl from "./src/components/chat/ChatFloatMdl.jsx";
import { AdBanner, AdInline } from "./src/components/ui.jsx";
import CookingMode from "./src/components/CookingMode.jsx";
import { getGam, saveGam } from "./src/lib/gamState.js";
import { getBattleSubs } from "./src/lib/battleLocal.js";
import { getReportsLocal, saveReportsLocal } from "./src/lib/reportsLocal.js";
import {
  RankingsView,
  CommunityView,
  RecipeBattlesView,
  AdminView,
} from "./src/app/lazyRouteViews.jsx";
import { UN, UN_EN, INGREDIENT_GLOSSARY_EN, TITLE_GLOSSARY_EN } from "./src/kuchniAi/translationGlossaries.js";
import {
  todayStr,
  fmtC,
  gId,
  avgR,
  unitLabel,
  toTitle,
  getRecipeTranslationCacheKey,
  applyGlossary,
  normalizeEnglishCookingText,
  normalizePolishCookingText,
  PROF_DEFAULT,
  normalizeProfileMeta,
  getBadgeSlots,
  getTier,
  tierOf,
  isRecipeTranslationShapeValid,
  getCachedRecipeTranslation,
  setCachedRecipeTranslation,
  normalizeInitialDMUser,
  normalizeOpenDMUser,
  getCommunityLimitsByTier,
  getFollowingActivityEntries,
  parseRecipeChatMessage,
  countUnreadConversations,
  toggleArrayValue,
  isElementNearBottom,
  upsertConversationMeta,
  mergeRealtimeMessages,
  getRealtimeMessageKey,
  getLeagueForLikes,
  getTopRatedRecipes,
  getTopAuthorsByLikes,
  getTopLikedRecipes,
  getLeagueAuthors,
  formatSecondsToClock,
  aggregateShoppingItems,
  getCurrentWeekDates,
  getPlannerHistoryStats,
  createDailyNutrition,
  shouldArchiveDailyNutrition,
  getEarnedBadges,
  getLockedBadges,
  isBadgeEarned,
  buildAuthorsLikesLeaderboard,
  findBadgeById,
  getReportStateSortScore,
  getRankingMedalStyle,
  getTabButtonStyle,
  canAddFavoriteByTier,
  buildUpdatedGamificationState,
  getProfileFrameCatalog,
  getProfileFrameAvailability,
} from "./src/utils/coreHelpers.js";
import { BREAKPOINTS, LAYOUT } from "./src/constants.js";
import {
  getPlan,
  savePlan,
  getPlanDone,
  savePlanDone,
  getPlanHist,
  savePlanHist,
  getShoppingState,
  saveShoppingState,
  getBlocked,
  saveBlocked,
  getDMReadMap,
  saveDMReadMap,
} from "./src/storage.js";
import { syncProfileMetaToLocal } from "./src/lib/syncProfileMetaToLocal.js";
import {
  getScopedLocalCols as getLocalCols,
  saveScopedLocalCols as saveLocalCols,
} from "./src/lib/scopedCollectionsStorage.js";

/* ── CONFIG ─────────────────────────────────────────────────── */
const FT="'Playfair Display',Georgia,serif",FB="'DM Sans',system-ui,sans-serif";

/* ── AUTH / UTILS ───────────────────────────────────────────── */
const COOKED_KEY='kai_cooked';
const getCooked=()=>{try{return JSON.parse(localStorage.getItem(COOKED_KEY)||'[]');}catch{return[];}};
const setCooked=ids=>localStorage.setItem(COOKED_KEY,JSON.stringify(ids));
const toggleCooked=id=>{const c=getCooked();const i=c.indexOf(id);const n=i>-1?c.filter(x=>x!==id):[...c,id];setCooked(n);return n;};
const PROF_KEY='kai_prof_app';
const UID_CTX_KEY='kai_uid_ctx';
const ctxUid=()=>{try{return localStorage.getItem(UID_CTX_KEY)||'';}catch{return'';}};
const setCtxUid=id=>{try{if(id)localStorage.setItem(UID_CTX_KEY,String(id));else localStorage.removeItem(UID_CTX_KEY);}catch{}};
const scopedKey=(base,userId)=>{const uid=String(userId||ctxUid()||'').trim();return uid?`${base}:${uid}`:base;};
const readScoped=(base,userId,fallback)=>{try{return JSON.parse(localStorage.getItem(scopedKey(base,userId))||'null')??fallback;}catch{return fallback;}};
const getProfApp=getScopedProfApp;
const COUNTRY_FLAGS=[
  {c:'🇵🇱',n:'Polska'},{c:'🇩🇪',n:'Niemcy'},{c:'🇬🇧',n:'UK'},{c:'🇺🇸',n:'USA'},
  {c:'🇫🇷',n:'Francja'},{c:'🇮🇹',n:'Włochy'},{c:'🇪🇸',n:'Hiszpania'},{c:'🇯🇵',n:'Japonia'},
  {c:'🇰🇷',n:'Korea'},{c:'🇨🇳',n:'Chiny'},{c:'🇧🇷',n:'Brazylia'},{c:'🇨🇦',n:'Kanada'},
  {c:'🇦🇺',n:'Australia'},{c:'🇳🇱',n:'Holandia'},{c:'🇸🇪',n:'Szwecja'},{c:'🇳🇴',n:'Norwegia'},
  {c:'🇩🇰',n:'Dania'},{c:'🇨🇿',n:'Czechy'},{c:'🇸🇰',n:'Słowacja'},{c:'🇺🇦',n:'Ukraina'},
  {c:'🇹🇷',n:'Turcja'},{c:'🇷🇺',n:'Rosja'},{c:'🇲🇽',n:'Meksyk'},{c:'🇦🇷',n:'Argentyna'},
  {c:'🇮🇳',n:'Indie'},{c:'🇹🇭',n:'Tajlandia'},{c:'🇻🇳',n:'Wietnam'},{c:'🌍',n:'Inna'},
];
const NUT_HIST_KEY='kai_nut_hist';
const getNutHist=()=>{try{return JSON.parse(localStorage.getItem(NUT_HIST_KEY)||'[]');}catch{return[];}};
const saveNutHist=h=>localStorage.setItem(NUT_HIST_KEY,JSON.stringify(h));
const archiveDayNut=()=>{const d=getDailyNut();if(!shouldArchiveDailyNutrition(d))return;const h=getNutHist().filter(x=>x.date!==d.date);saveNutHist([d,...h].slice(0,30));};
const GOALS_KEY='kai_goals';const DAILY_KEY='kai_daily';
const getGoals=()=>{try{return JSON.parse(localStorage.getItem(GOALS_KEY)||'null')||{cal:2000,prot:150,carb:200,fat:60};}catch{return{cal:2000,prot:150,carb:200,fat:60};}};
const saveGoals=g=>localStorage.setItem(GOALS_KEY,JSON.stringify(g));
const getDailyNut=()=>{try{const d=JSON.parse(localStorage.getItem(DAILY_KEY)||'null');if(d?.date===todayStr())return d;return createDailyNutrition(todayStr());}catch{return createDailyNutrition(todayStr());}};
const logToDaily=(r,sc)=>{const d=getDailyNut();d.cal+=Math.round((r.calories||0)*sc);d.prot+=Math.round((r.protein||0)*sc);d.carb+=Math.round((r.carbs||0)*sc);d.fat+=Math.round((r.fat||0)*sc);localStorage.setItem(DAILY_KEY,JSON.stringify(d));};
const resetDailyNut=()=>{const d=createDailyNutrition(todayStr());localStorage.setItem(DAILY_KEY,JSON.stringify(d));return d;};
const PREF_KEY='kai_prefs';const PRICE_KEY='kai_prices';
const UNAME_CNT_KEY='kai_uname_cnt';
const getUnameCnt=()=>{try{return parseInt(localStorage.getItem(UNAME_CNT_KEY)||'0',10);}catch{return 0;}};
const saveUnameCnt=n=>localStorage.setItem(UNAME_CNT_KEY,String(n));
const getPrefs=()=>{try{return JSON.parse(localStorage.getItem(PREF_KEY)||'null')||{diets:[],allergies:[]};}catch{return{diets:[],allergies:[]};}};
const savePrefs=p=>localStorage.setItem(PREF_KEY,JSON.stringify(p));
const getPrices=()=>{try{return JSON.parse(localStorage.getItem(PRICE_KEY)||'{}');}catch{return{};}};
const savePrices=p=>localStorage.setItem(PRICE_KEY,JSON.stringify(p));
const PERKS=PERKS_CFG;
const PERK_PACKAGES=PERK_PACKAGES_CFG;
const REPORTS_KEY='kai_reports';
const ONBOARD_KEY='kai_onboard';
const APP_THEME_KEY='kai_theme';
const APP_LANG_KEY='kai_lang';
const getOnboarded=()=>localStorage.getItem(ONBOARD_KEY)==='1';
const setOnboarded=()=>localStorage.setItem(ONBOARD_KEY,'1');
const getAppTheme=()=>{const t=localStorage.getItem(APP_THEME_KEY)||'dark';return THEME_PALETTES[t]?t:'dark';};
const setAppTheme=t=>localStorage.setItem(APP_THEME_KEY,t);
const getAppLang=()=>{const l=localStorage.getItem(APP_LANG_KEY)||'pl';return l==='en'?'en':'pl';};
const setAppLang=l=>localStorage.setItem(APP_LANG_KEY,l==='en'?'en':'pl');
const updateGamification=()=>{
  const g=getGam();const today=todayStr();
  const newG=buildUpdatedGamificationState(g,today,BADGES);
  saveGam(newG);return newG;
};
const printRecipe=r=>{const w=window.open('','_blank');if(!w)return;w.document.write(`<!DOCTYPE html><html><head><title>${r.title}</title><meta charset="utf-8"><style>body{font-family:Georgia,serif;max-width:680px;margin:40px auto;color:#1c1917;line-height:1.6;padding:0 20px}h1{font-size:26px;margin-bottom:4px;color:#1c1917}h2{font-size:17px;color:#d97706;margin-top:24px;border-bottom:1px solid #e5e0d5;padding-bottom:4px}.meta{color:#777;font-size:13px;margin-bottom:14px}.mac{display:inline-block;background:#fdf6e7;border:1px solid #f0e0b0;padding:3px 10px;border-radius:16px;margin:2px;font-size:12px}li{margin-bottom:6px;font-size:14px}.foot{margin-top:40px;font-size:11px;color:#aaa;border-top:1px solid #eee;padding-top:10px}@media print{.np{display:none}}</style></head><body><button class="np" onclick="window.print()" style="background:#d97706;color:#fff;border:none;padding:7px 18px;border-radius:6px;cursor:pointer;margin-bottom:20px;font-size:13px">🖨️ Drukuj / Zapisz PDF</button><h1>${r.title}</h1>${r.titleEN?`<div style="color:#999;font-style:italic;font-size:13px;margin-bottom:6px">${r.titleEN}</div>`:''}<div class="meta">⏱ ${r.timeMinutes} min &nbsp;|&nbsp; 🍽 ${r.portions} porcji${r.authorName?` &nbsp;|&nbsp; 👤 ${r.authorName}`:''}</div>${r.calories?`<div style="margin-bottom:14px"><span class="mac">🔥 ${r.calories} kcal</span>${r.protein?`<span class="mac">💪 ${r.protein}g białko</span>`:''}${r.carbs?`<span class="mac">🌾 ${r.carbs}g węgle</span>`:''}${r.fat?`<span class="mac">🥑 ${r.fat}g tłuszcze</span>`:''}${r.tags?.length?`<span class="mac">${r.tags.join(' ')}</span>`:''}</div>`:''}<h2>Składniki</h2><ul>${(r.ingredients||[]).map(ig=>`<li><strong>${ig.amount}${ig.unit}</strong> ${ig.name}</li>`).join('')}</ul>${(r.steps||[]).filter(s=>s.trim()).length?`<h2>Przygotowanie</h2><ol>${r.steps.filter(s=>s.trim()).map(s=>`<li>${s}</li>`).join('')}</ol>`:''}<div class="foot">Wygenerowano przez KuchniAI</div></body></html>`);w.document.close();};
const myMemoryTranslate=async(text,from,to)=>{try{const url=`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;const r=await fetch(url);const d=await r.json();return d.responseStatus===200?d.responseData.translatedText:text;}catch{return text;}};
const clearLegacyNewsFeedStorage=()=>{
  try{
    localStorage.removeItem('kai_news');
    localStorage.removeItem('kai_news_vis');
  }catch{}
};
const smartTranslateIngredient=async name=>{
  const original=String(name||'').trim();
  if(!original)return original;
  const gl=applyGlossary(normalizePolishCookingText(original),INGREDIENT_GLOSSARY_EN);
  const mostlyAscii=/^[\x00-\x7F\s.,()/%+-]+$/.test(gl);
  if(gl&&gl!==original.toLowerCase()&&mostlyAscii)return normalizeEnglishCookingText(toTitle(gl).toLowerCase());
  return normalizeEnglishCookingText(await myMemoryTranslate(normalizePolishCookingText(original),'pl','en'));
};
const smartTranslateTitle=async title=>{
  const original=String(title||'').trim();
  if(!original)return original;
  const gl=applyGlossary(normalizePolishCookingText(original),TITLE_GLOSSARY_EN);
  if(gl&&gl!==original.toLowerCase())return normalizeEnglishCookingText(toTitle(gl));
  return normalizeEnglishCookingText(await myMemoryTranslate(normalizePolishCookingText(original),'pl','en'));
};
const prewarmEnglishRecipeTranslation=async recipe=>{
  try{
    if(!recipe?.id)return;
    const key=getRecipeTranslationCacheKey(recipe,'en');
    if(getCachedRecipeTranslation(key))return;
    const title=await smartTranslateTitle(recipe.title||'');
    const ingredients=await Promise.all((recipe.ingredients||[]).map(async ig=>({...ig,name:await smartTranslateIngredient(ig.name)})));
    const steps=await Promise.all((recipe.steps||[]).map(async s=>normalizeEnglishCookingText(await myMemoryTranslate(s,'pl','en'))));
    setCachedRecipeTranslation(key,{title,ingredients,steps});
  }catch{}
};
const cmp=f=>new Promise(res=>{const fr=new FileReader();fr.onload=e=>{const img=new Image();img.onload=()=>{const M=480;let w=img.width,h=img.height;if(w>h&&w>M){h=Math.round(h*M/w);w=M;}else if(h>M){w=Math.round(w*M/h);h=M;}const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);res(cv.toDataURL('image/jpeg',0.72));};img.src=e.target.result;};fr.readAsDataURL(f);});

/* ── TIER LOGIC ─────────────────────────────────────────────── */
const canGenAI=async(sess)=>{
  const t=getTier(sess);const lim=tierOf(t,TIERS);
  if(lim.aiDay>=9999)return{can:true};
  const today=todayStr();const usage=await getAiUsage(sess.id);
  const count=usage.date===today?usage.count:0;
  if(count>=lim.aiDay)return{can:false,reason:'daily',count,max:lim.aiDay};
  if(lim.hourly&&usage.date===today&&count>0&&Date.now()-usage.last_used<3600000)
    return{can:false,reason:'hourly',msLeft:3600000-(Date.now()-usage.last_used)};
  return{can:true,count,max:lim.aiDay,today};
};
const getRewardLeft=async(sess)=>{const u=await getAiUsage(sess.id);const today=todayStr();return 3-(u.date===today?u.reward_count:0);};
const recordReward=async(sess)=>{await recordAdReward(sess.id);};
const canAddFav=async(sess,favs)=>canAddFavoriteByTier(sess,favs,TIERS);

/* ── i18n ───────────────────────────────────────────────────── */
const T={
  pl:{app:'KuchniAI',tag:'przepisy z AI',login:'Zaloguj się',reg:'Zarejestruj',logout:'Wyloguj',uname:'Nazwa użytkownika',email:'Email',pwd:'Hasło',pwd2:'Powtórz hasło',nlQ:'Chcesz otrzymywać newsletter z najlepszymi przepisami?',nlY:'Tak, zapisz mnie!',nlN:'Nie teraz',otpT:'Kod aktywacyjny',otpSent:'Kod wysłano na: ',otpL:'Wpisz kod aktywacyjny',verify:'Aktywuj',resend:'Wyślij ponownie',resendIn:n=>`Wyślij ponownie (${n}s)`,resendWait:n=>`Poczekaj ${n}s przed kolejną próbą.`,stayLoggedIn:'Pozostań zalogowany',sending:'Wysyłam...',loginBtn:'Zaloguj',regBtn:'Zarejestruj',toReg:'Nie masz konta? Zarejestruj się',toLogin:'Masz konto? Zaloguj się',loginErr:'Błędny email lub hasło.',userExists:'Nazwa zajęta.',emailExists:'Email zajęty.',pwdMM:'Hasła się nie zgadzają.',pwdSh:'Min. 4 znaki.',otpErr:'Błędny lub wygasły kod.',ok:'Sprawdź skrzynkę!',otpResent:'Wysłano nowy kod aktywacyjny.',fReq:'Wypełnij pola.',authEmailDisabled:'W Supabase wyłączony jest email auth.',authCfgErr:'Błędna konfiguracja SUPABASE URL/ANON KEY.',authNetworkErr:'Brak połączenia z Supabase.',authSignupErr:'Błąd rejestracji.',authResendErr:'Nie udało się wysłać kodu ponownie.',myT:'📖 Moje',disT:'🌍 Odkryj',favT:'❤️ Ulubione',famT:'🏠 Rodzina',add:'+ Dodaj',addAI:'✨ Generuj z AI',addM:'📝 Dodaj ręcznie',sNew:'Najnowsze',sRat:'Najwyżej oceniane',sPop:'Najpopularniejsze',sDis:'Dyskutowane',sTim:'Najszybsze',sUnr:'Do ocenienia',fAll:'Wszystkie',chicken:'Kurczak',beef:'Wołowina',pork:'Wieprzowina',fish:'Ryba',shrimp:'Krewetki',eggs:'Jajka',tofu:'Tofu',other:'Inne',spicy:'🌶 Ostry',sweet:'🍯 Słodki',savory:'🧂 Wytrawny',mixed:'🔀 Mieszany',emM:'Brak przepisów.\nDodaj pierwszy!',emD:'Brak publicznych przepisów.',emF:'Brak ulubionych.',noF:'Brak wyników.',homeClearFilters:'Wyczyść filtry',homeFullFeed:'Pełny widok strony głównej',homeCompactHint:'Poniżej tylko dopasowania. Zresetuj filtry, by wrócić do pełnego feedu.',clearSearch:'Wyczyść wyszukiwanie',homeSubRotD:'Ulubiony hit społeczności',homeSubChefs:'Najaktywniejsi kucharze',homeSubNew:'Świeżo dodane',homeSubCat:'Propozycje tematyczne',srch:'Szukaj...',por:'porcji',min:'min',kcal:'kcal',g:'g',prot:'Białko',carb:'Węgle',fat:'Tłuszcze',ing:'Składniki',stp:'Przygotowanie',not:'Notatki',notH:'Notatki...',rP:'Twoja ocena (1–10)',rPu:'Oceń (1–10)',yR:'Oceniłeś:',ph:'📷 Zdjęcie',del:'Usuń',cDel:'Usunąć?',shr:'🌍 Udostępnij',unsh:'Cofnij',shrd:'✓ Publiczny',cUn:'Cofnąć?',lk:'❤️',cm:'💬',addC:'Komentarz...',snd:'Wyślij',lSee:'🔒 Zaloguj się, aby zobaczyć przepis',lInt:'Zaloguj się, aby komentować',pp:'na porcję',by:'Autor:',svc:'Porcje:',genT:'Nowy przepis AI',tD:'✍️ Opisz',tP:'🧺 Składniki',dL:'Opisz danie',dH:'np. kurczak z ryżem, szybkie i syte...',pL:'Wybierz składniki',genB:'Generuj ✨',genR:'Generuję...',eF:'⛔ W tej opcji generuję przepisy kulinarne.',chefReply:'🍳 AI Kucharz',eI:'⚠️ Błąd. Spróbuj.',tL:`Maks. ${MC} znaków.`,sN:'Zapisz',rCnt:'przepisów',aT:'Admin',uTb:'Użytkownicy',pTb:'Publiczne',fTb:'Family',cTb:'Wyzwanie',ban:'Zablokuj',unban:'Odblokuj',bnd:'🚫',dlP:'Usuń',cP:'Usunąć?',mT:'Tytuł PL',mTE:'Tytuł EN',mMe:'Mięso',mFl:'Smak',mTi:'Czas (min)',mPo:'Porcje',mCa:'Kalorie',mPr:'Białko (g)',mCr:'Węgle (g)',mFt:'Tłuszcze (g)',mI:'Składniki',mPk:'Z listy:',mAC:'+ Własny',mNm:'Nazwa',mAm:'Ilość',mUn:'Jedn.',mS:'Kroki',mAS:'+ Dodaj krok',mTg:'Tagi',mSv:'Zapisz przepis',mnT:'Nowy przepis ręcznie',TAGS:['#śniadanie','#obiad','#kolacja','#szybkie','#wegetariańskie','#mięsne','#zdrowe','#dieta','#meal-prep','#ostre'],tgC:'np. #keto',nT:'Powiadomienia',nE:'Brak nowych.',nMr:'Oznacz jako przeczytane',prT:'Profil',prR:'Przepisy',prL:'Polubienia',prA:'Śr. ocena',hT:'Historia AI',hE:'Brak historii.',wel:'Odkryj przepisy',welS:'Zaloguj się, aby tworzyć własne i używać AI',selR:'Wybierz przepis z listy',svd:'★ Zapisane',svB:'☆ Zapisz',fAdm:'Pierwsza zarejestrowana osoba zostaje adminem.',
    upT:'Ulepszenie planu',upS:'Odblokuj więcej z KuchniAI',
    limDaily:'Limit dzienny wyczerpany',limHour:'Możesz generować 1/h (Basic)',limFav:'Limit ulubionych osiągnięty',
    watchAd:'📺 Obejrzyj reklamę → +1 przepis',watching:'Odtwarza się...',adDone:'Reklama obejrzana!',adLeft:n=>`Zostało ${n} reklam dziś`,
    subTitle:'Plany KuchniAI',subFree:'Free',subNL:'Newsletter',subBasic:'Basic',subPrem:'Premium',subPro:'PRO ⭐',
    subMonth:'mies.',subYear:'rok',subBest:'Najlepszy wybór',subCurrent:'Aktualny plan',subUpgrade:'Wybierz plan',subDemo:'W wersji demonstracyjnej płatności są symulowane.',
    famChat:'Czat rodziny',famCols:'Kolekcje',famPubs:'Przepisy prywatne',famMsg:'Napisz wiadomość...',famNewCol:'+ Nowa kolekcja',famColName:'Nazwa kolekcji',famCreate:'Utwórz',famAddR:'+ Dodaj przepis',famShareHere:'Udostępnij tutaj',
    chalTitle:'Wyzwanie tygodnia',chalEmpty:'Brak aktywnego wyzwania.',chalSubmit:'Wyślij swoje danie',chalPhoto:'Dodaj zdjęcie',chalNote:'Krótki opis...',chalSend:'Wyślij',chalPart:'Uczestników:',
    nlSub:'📧 Newsletter',nlSubbed:'✓ Zapisany',nlUnsubTitle:'Zrezygnować z newslettera?',
    codeGen:'Generuj kod',famCode:'Kod zaproszenia Family:',famAssign:'Przypisz ręcznie',
    adBanner:'📢 Reklama — uaktualnij plan, aby ukryć',
    cook:'🍳 Tryb gotowania',cookStep:'Krok',cookOf:'z',cookDone:'✓ Ukończono!',cookNext:'Następny →',cookPrev:'← Poprzedni',cookEnd:'Zakończ',
    shop:'🛒 Lista zakupów',shopAdd:'Dodaj do listy',shopAdded:'✓ W liście',shopClear:'Wyczyść listę',shopCopy:'📋 Kopiuj',shopEmpty:'Lista zakupów jest pusta.',shopFrom:'Przepisy w liście:',
    pdf:'🖨️ Eksport PDF',cooked:'✓ Ugotowane',notCooked:'Ugotuj to!',metric:'🇵🇱 g/ml',imperial:'🇺🇸 oz',
    colT:'📚 Kolekcje',colNew:'+ Nowa kolekcja',colName:'Nazwa kolekcji...',colCreate:'Utwórz',colAdd:'Dodaj do kolekcji',colAdded:'✓ Dodano',colEmpty:'Brak kolekcji. Utwórz pierwszą!',colDel:'Usuń kolekcję',
    nutT:'🎯 Cele żywieniowe',nutCal:'Kalorie (cel dzienny)',nutProt:'Białko (g)',nutCarb:'Węgle (g)',nutFat:'Tłuszcze (g)',nutSave:'Zapisz cele',nutReset:'Resetuj dzień',nutProg:'Postęp dzienny',logNut:'🎯 Dodaj do celów',
    planT:'📅 Planer tygodnia',planMon:'Pon',planTue:'Wt',planWed:'Śr',planThu:'Czw',planFri:'Pt',planSat:'Sob',planSun:'Nie',planBrk:'Śniadanie',planLun:'Obiad',planDin:'Kolacja',planPick:'Wybierz przepis',planClear:'Wyczyść',planNoR:'Brak przepisów.',
    dietT:'🥗 Preferencje',dietStyle:'Styl diety',dietAllerT:'Alergie',dietSave:'Zapisz preferencje',dietInfo:'Twoje preferencje są zapisane lokalnie.',
    voiceStart:'🎤 Dyktuj',voiceStop:'⏹ Stop',voiceErr:'Mikrofon niedostępny',
    costT:'💰 Wycena',costPer:'na porcję',costTotal:'Łącznie',costSet:'Ceny składników (zł/100g)',costSave:'Zapisz',costUnit:'zł/100g',
    gamT:'🏆 Osiągnięcia',gamStreak:'🔥 Seria',gamDays:'dni z rzędu',gamBadges:'Odznaki',gamBoard:'Ranking',gamCooked:'ugotowanych',gamBadgesN:'odznak',gamNone:'Ugotuj przepis, aby zdobyć pierwszą odznakę!',gamLocked:'Do zdobycia',gamEarned:'Zdobyte',gamNoData:'Brak danych w rankingu.',
    planDone:'✓ Zrobione',planUndo:'Cofnij',planHistT:'📊 Historia planera',planHistEmpty:'Brak historii tygodni.',planHistWeek:'Tydzień',planFreqT:'Najczęstsze przepisy',planStatCooked:'ugotowano',planStatPlan:'zaplanowano',planSaveWeek:'Zapisz tydzień w historii',planToShop:'Dodaj tydzień do listy',planCookDone:'Oznacz jako zrobione',
    unameChangeT:'Zmień nick',unameNew:'Nowy nick...',unameFree:'Pierwsza zmiana: gratis',unamePaid:'Kolejna zmiana: 2 zł',unameChange:'Zmień nick',unameOk:'✓ Zmieniono!',unameErr:'Nick za krótki (min. 3 znaki).',
    profOther:'Profil użytkownika',
    transT:'Tłumaczę...',transErr:'Błąd tłumaczenia',
    gamTree:'🌳 Drzewko',gamTreeTip:'Gotuj przepisy i utrzymuj serię, aby zdobywać kolejne odznaki!',
    profFlag:'Flaga kraju',profBadges:'Przypięte odznaki',profPinHint:'Kliknij odznakę aby przypiąć ją do profilu',profNoBadges:'Zdobądź odznaki gotując przepisy!',
    cookPause:'⏸ Pauza',cookTimer:'▶ Timer',cookReset:'Reset',
    famShareTitle:'Udostępnij swój przepis rodzinie',famRecipesTitle:'Przepisy rodziny',famBeFirst:'Bądź pierwszy! Napisz wiadomość. 👋',famNoRecipes:'Brak przepisów. Udostępnij swój!',famSharedBy:'Udostępnił:',famNoCols:'Brak kolekcji. Utwórz pierwszą!',famColAuthor:'Autor:',
  },
  en:{app:'KuchniAI',tag:'AI recipes',login:'Log in',reg:'Register',logout:'Log out',uname:'Username',email:'Email',pwd:'Password',pwd2:'Confirm password',nlQ:'Want to receive a newsletter with the best recipes?',nlY:'Yes, sign me up!',nlN:'Not now',otpT:'Activation code',otpSent:'Code sent to: ',otpL:'Enter activation code',verify:'Activate',resend:'Resend',resendIn:n=>`Resend (${n}s)`,resendWait:n=>`Wait ${n}s before trying again.`,stayLoggedIn:'Stay logged in',sending:'Sending...',loginBtn:'Log in',regBtn:'Register',toReg:"No account? Register",toLogin:'Have account? Log in',loginErr:'Wrong email or password.',userExists:'Username taken.',emailExists:'Email in use.',pwdMM:"Passwords don't match.",pwdSh:'Min. 4 chars.',otpErr:'Wrong or expired code.',ok:'Check your inbox!',otpResent:'A new activation code has been sent.',fReq:'Fill in fields.',authEmailDisabled:'Email auth is disabled in Supabase.',authCfgErr:'Invalid SUPABASE URL/ANON KEY configuration.',authNetworkErr:'No connection to Supabase.',authSignupErr:'Registration failed.',authResendErr:'Could not resend activation code.',myT:'📖 My',disT:'🌍 Discover',favT:'❤️ Favorites',famT:'🏠 Family',add:'+ Add',addAI:'✨ Generate with AI',addM:'📝 Add manually',sNew:'Newest',sRat:'Top rated',sPop:'Popular',sDis:'Discussed',sTim:'Quickest',sUnr:'To rate',fAll:'All',chicken:'Chicken',beef:'Beef',pork:'Pork',fish:'Fish',shrimp:'Shrimp',eggs:'Eggs',tofu:'Tofu',other:'Other',spicy:'🌶 Spicy',sweet:'🍯 Sweet',savory:'🧂 Savory',mixed:'🔀 Mixed',emM:'No recipes.\nAdd your first!',emD:'No public recipes.',emF:'No favorites.',noF:'No results.',homeClearFilters:'Clear filters',homeFullFeed:'Full home view',homeCompactHint:'Below are matches only. Reset filters to restore the full feed.',clearSearch:'Clear search',homeSubRotD:'Community favourite',homeSubChefs:'Most active chefs',homeSubNew:'Recently added',homeSubCat:'Curated picks',srch:'Search...',por:'servings',min:'min',kcal:'kcal',g:'g',prot:'Protein',carb:'Carbs',fat:'Fat',ing:'Ingredients',stp:'Preparation',not:'Notes',notH:'Your notes...',rP:'Your rating (1–10)',rPu:'Rate (1–10)',yR:'Rated:',ph:'📷 Photo',del:'Delete',cDel:'Delete?',shr:'🌍 Share',unsh:'Unshare',shrd:'✓ Public',cUn:'Remove?',lk:'❤️',cm:'💬',addC:'Comment...',snd:'Send',lSee:'🔒 Log in to see the recipe',lInt:'Log in to comment',pp:'per serving',by:'By:',svc:'Servings:',genT:'New AI Recipe',tD:'✍️ Describe',tP:'🧺 Ingredients',dL:'Describe the dish',dH:'e.g. chicken with rice, quick and filling...',pL:'Pick ingredients',genB:'Generate ✨',genR:'Generating...',eF:'⛔ This generator is for cooking recipes.',chefReply:'🍳 AI Chef',eI:'⚠️ Error. Try again.',tL:`Max ${MC} chars.`,sN:'Save',rCnt:'recipes',aT:'Admin',uTb:'Users',pTb:'Public',fTb:'Family',cTb:'Challenge',ban:'Ban',unban:'Unban',bnd:'🚫',dlP:'Delete',cP:'Delete?',mT:'Title PL',mTE:'Title EN',mMe:'Meat',mFl:'Flavor',mTi:'Time (min)',mPo:'Servings',mCa:'Calories',mPr:'Protein (g)',mCr:'Carbs (g)',mFt:'Fat (g)',mI:'Ingredients',mPk:'From list:',mAC:'+ Custom',mNm:'Name',mAm:'Amount',mUn:'Unit',mS:'Steps',mAS:'+ Add step',mTg:'Tags',mSv:'Save recipe',mnT:'New recipe (manual)',TAGS:['#breakfast','#lunch','#dinner','#quick','#vegetarian','#meat','#healthy','#diet','#meal-prep','#spicy'],tgC:'e.g. #keto',nT:'Notifications',nE:'No new notifications.',nMr:'Mark as read',prT:'Profile',prR:'Recipes',prL:'Likes',prA:'Avg rating',hT:'AI History',hE:'No history.',wel:'Discover recipes',welS:'Log in to create your own and use AI',selR:'Select a recipe',svd:'★ Saved',svB:'☆ Save',fAdm:'First registered user becomes admin.',
    upT:'Upgrade plan',upS:'Unlock more with KuchniAI',
    limDaily:'Daily limit reached',limHour:'Basic: 1 per hour',limFav:'Favorites limit reached',
    watchAd:'📺 Watch ad → +1 recipe',watching:'Playing...',adDone:'Ad watched!',adLeft:n=>`${n} ads left today`,
    subTitle:'KuchniAI Plans',subFree:'Free',subNL:'Newsletter',subBasic:'Basic',subPrem:'Premium',subPro:'PRO ⭐',
    subMonth:'mo',subYear:'yr',subBest:'Best value',subCurrent:'Current plan',subUpgrade:'Choose plan',subDemo:'In demo mode, payments are simulated.',
    famChat:'Family Chat',famCols:'Collections',famPubs:'Private Recipes',famMsg:'Write a message...',famNewCol:'+ New collection',famColName:'Collection name',famCreate:'Create',famAddR:'+ Add recipe',famShareHere:'Share here',
    chalTitle:'Weekly Challenge',chalEmpty:'No active challenge.',chalSubmit:'Submit your dish',chalPhoto:'Add photo',chalNote:'Short note...',chalSend:'Submit',chalPart:'Participants:',
    nlSub:'📧 Newsletter',nlSubbed:'✓ Subscribed',nlUnsubTitle:'Unsubscribe from newsletter?',
    codeGen:'Generate code',famCode:'Family invite code:',famAssign:'Assign manually',
    adBanner:'📢 Ad — upgrade to hide',
    cook:'🍳 Cooking Mode',cookStep:'Step',cookOf:'of',cookDone:'✓ Done!',cookNext:'Next →',cookPrev:'← Previous',cookEnd:'Exit',
    shop:'🛒 Shopping List',shopAdd:'Add to list',shopAdded:'✓ In list',shopClear:'Clear list',shopCopy:'📋 Copy',shopEmpty:'Shopping list is empty.',shopFrom:'Recipes in list:',
    pdf:'🖨️ PDF Export',cooked:'✓ Cooked',notCooked:'Cook it!',metric:'🇵🇱 g/ml',imperial:'🇺🇸 oz',
    colT:'📚 Collections',colNew:'+ New collection',colName:'Collection name...',colCreate:'Create',colAdd:'Add to collection',colAdded:'✓ Added',colEmpty:'No collections yet.',colDel:'Delete',
    nutT:'🎯 Nutrition Goals',nutCal:'Calories (daily)',nutProt:'Protein (g)',nutCarb:'Carbs (g)',nutFat:'Fat (g)',nutSave:'Save goals',nutReset:'Reset day',nutProg:'Daily progress',logNut:'🎯 Log to goals',
    planT:'📅 Meal Planner',planMon:'Mon',planTue:'Tue',planWed:'Wed',planThu:'Thu',planFri:'Fri',planSat:'Sat',planSun:'Sun',planBrk:'Breakfast',planLun:'Lunch',planDin:'Dinner',planPick:'Pick recipe',planClear:'Clear',planNoR:'No recipes.',
    dietT:'🥗 Preferences',dietStyle:'Diet style',dietAllerT:'Allergies',dietSave:'Save preferences',dietInfo:'Your preferences are saved locally.',
    voiceStart:'🎤 Speak',voiceStop:'⏹ Stop',voiceErr:'Microphone unavailable',
    costT:'💰 Cost',costPer:'per serving',costTotal:'Total',costSet:'Ingredient prices',costSave:'Save',costUnit:'per 100g',
    gamT:'🏆 Achievements',gamStreak:'🔥 Streak',gamDays:'days in a row',gamBadges:'Badges',gamBoard:'Leaderboard',gamCooked:'cooked',gamBadgesN:'badges',gamNone:'Cook a recipe to earn your first badge!',gamLocked:'Locked',gamEarned:'Earned',gamNoData:'No leaderboard data.',
    planDone:'✓ Done',planUndo:'Undo',planHistT:'📊 Planner History',planHistEmpty:'No week history yet.',planHistWeek:'Week',planFreqT:'Most frequent recipes',planStatCooked:'cooked',planStatPlan:'planned',planSaveWeek:'Save week to history',planToShop:'Add week to shopping',planCookDone:'Mark as done',
    unameChangeT:'Change username',unameNew:'New username...',unameFree:'First change: free',unamePaid:'Next change: 2 PLN',unameChange:'Change username',unameOk:'✓ Changed!',unameErr:'Username too short (min. 3 chars).',
    profOther:'User Profile',
    transT:'Translating...',transErr:'Translation error',
    gamTree:'🌳 Tree',gamTreeTip:'Cook recipes and keep your streak to unlock more achievements!',
    profFlag:'Country flag',profBadges:'Pinned badges',profPinHint:'Click a badge to pin it to your profile',profNoBadges:'Earn badges by cooking recipes!',
    cookPause:'⏸ Pause',cookTimer:'▶ Timer',cookReset:'Reset',
    famShareTitle:'Share your recipe with family',famRecipesTitle:'Family recipes',famBeFirst:'Be the first! Write a message. 👋',famNoRecipes:'No recipes. Share yours!',famSharedBy:'Shared by:',famNoCols:'No collections yet. Create the first!',famColAuthor:'Author:',
  }
};

const ING={
  pl:[{l:'🥩 Mięso',i:['Kurczak','Wołowina','Wieprzowina','Łosoś','Krewetki','Jajka','Tofu','Szynka','Tuńczyk']},{l:'🍚 Baza',i:['Ryż','Makaron','Ziemniaki','Frytki','Tortilla','Kasza','Kuskus','Bataty','Chleb']},{l:'🥦 Warzywa',i:['Papryka','Brokuły','Cebula','Czosnek','Marchewka','Szpinak','Cukinia','Kukurydza','Grzyby']},{l:'🍎 Owoce',i:['Jabłko','Cytryna','Mango','Truskawki','Pomarańcza','Banan','Gruszka','Winogrona']},{l:'🧂 Sosy',i:['Sos sojowy','Miód','Sos BBQ','Chili','Curry','Ketchup','Musztarda','Śmietana','Oliwa','Imbir']},{l:'🧀 Nabiał',i:['Ser żółty','Mozzarella','Parmezan','Jogurt','Masło','Feta']}],
  en:[{l:'🥩 Meat',i:['Chicken','Beef','Pork','Salmon','Shrimp','Eggs','Tofu','Ham','Tuna']},{l:'🍚 Base',i:['Rice','Pasta','Potatoes','Fries','Tortilla','Couscous','Sweet potato','Bread']},{l:'🥦 Vegetables',i:['Bell pepper','Broccoli','Onion','Garlic','Carrot','Spinach','Zucchini','Corn','Mushrooms']},{l:'🍎 Fruits',i:['Apple','Lemon','Mango','Strawberries','Orange','Banana','Pear','Grapes']},{l:'🧂 Sauces',i:['Soy sauce','Honey','BBQ sauce','Chili','Curry','Ketchup','Mustard','Cream','Olive oil','Ginger']},{l:'🧀 Dairy',i:['Cheddar','Mozzarella','Parmesan','Yogurt','Butter','Feta']}]
};

/* ── SMALL UI ────────────────────────────────────────────────── */
const Tag=({c,children,sm})=><span style={{fontSize:sm?10:11,padding:sm?'1px 5px':'2px 7px',background:`${c}22`,color:c,border:`1px solid ${c}44`,borderRadius:5,fontWeight:600,whiteSpace:'nowrap'}}>{children}</span>;
const Dv=({C})=><div style={{height:1,background:C.bd,margin:'11px 0'}}/>;
const Ip=({C,v,o,p,t='text',s={},kd})=><input type={t} value={v} onChange={o} onKeyDown={kd} placeholder={p} onFocus={e=>{e.currentTarget.style.borderColor=C.am+'88';e.currentTarget.style.boxShadow=`0 0 0 2px ${C.am}22`;}} onBlur={e=>{e.currentTarget.style.borderColor=C.bd;e.currentTarget.style.boxShadow='none';}} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'9px 11px',fontSize:14,fontFamily:FB,boxSizing:'border-box',outline:'none',transition:'border-color .15s, box-shadow .15s',...s}}/>;
const Btn=({C,ch,o,d,bg,fg,s={}})=><button onClick={o} disabled={d} onMouseDown={e=>{if(!d)e.currentTarget.style.transform='translateY(1px)';}} onMouseUp={e=>{e.currentTarget.style.transform='none';}} onMouseLeave={e=>{e.currentTarget.style.transform='none';}} style={{background:d?C.dim:(bg||C.am),color:d?C.mu:(fg||'#000'),border:'none',borderRadius:8,padding:'9px 16px',cursor:d?'not-allowed':'pointer',fontWeight:700,fontSize:13,fontFamily:FB,transition:'transform .08s, filter .12s',...s}}>{ch}</button>;

/* ── MACROS / SLIDER ────────────────────────────────────────── */
function MacCard({C,r,t}){
  const M=[{l:t.prot,v:r.protein||0,c:C.gr},{l:t.carb,v:r.carbs||0,c:C.bl},{l:t.fat,v:r.fat||0,c:C.am}];
  const tot=M.reduce((s,m)=>s+m.v,0);
  return(<div style={{background:C.dim,borderRadius:9,padding:'10px 12px',marginBottom:12,border:`1px solid ${C.bd}`}}>
    <div style={{display:'flex',alignItems:'baseline',gap:5,marginBottom:8}}>
      <span style={{fontFamily:FT,fontSize:24,color:C.am}}>{r.calories||'?'}</span>
      <span style={{color:C.mu,fontSize:12}}>{t.kcal} {t.pp}</span>
    </div>
    <div style={{display:'flex',gap:6,marginBottom:6}}>
      {M.map(m=><div key={m.l} style={{flex:1,background:`${m.c}18`,borderRadius:7,padding:'6px 8px',border:`1px solid ${m.c}28`}}>
        <div style={{color:m.c,fontWeight:700,fontSize:14}}>{m.v}{t.g}</div>
        <div style={{color:C.mu,fontSize:10}}>{m.l}</div>
      </div>)}
    </div>
    {tot>0&&<div style={{height:5,borderRadius:3,overflow:'hidden',display:'flex'}}>{M.map(m=><div key={m.l} style={{width:`${(m.v/tot)*100}%`,background:m.c}}/>)}</div>}
  </div>);
}
function SvcSlider({C,t,lang,base,svc,onChange}){
  return(<div style={{background:C.dim,borderRadius:8,padding:'8px 12px',marginBottom:12,border:`1px solid ${C.bd}`}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
      <span style={{color:C.mu,fontSize:12}}>{t.svc}</span>
      <span style={{color:C.am,fontWeight:700}}>{svc} <span style={{color:C.mu,fontSize:11,fontWeight:400}}>({lang==='pl'?'baza':'base'}:{base})</span></span>
    </div>
    <input type="range" min={1} max={12} value={svc} onChange={e=>onChange(+e.target.value)} style={{width:'100%',accentColor:C.am,cursor:'pointer'}}/>
  </div>);
}

/* ── SHOPPING LIST ───────────────────────────────────────────── */
function ShoppingListMdl({C,t,lang,recipes,checked,onCheckedChange,onRemove,onClear,onClose}){
  const [svcMap,setSvcMap]=useState(()=>Object.fromEntries(recipes.map(r=>[r.id,r.portions||3])));
  const items=aggregateShoppingItems(recipes,svcMap);
  const copy=()=>{const txt=items.map(i=>`- ${i.name}: ${i.amount}${i.unit}`).join('\n');navigator.clipboard?.writeText(txt);};
  const toggleBought=(item)=>{
    const k=`${item.name}__${item.unit}`;
    onCheckedChange(prev=>{
      const next={...(prev||{})};
      if(next[k])delete next[k];
      else next[k]=true;
      return next;
    });
  };
  return(<Mdl C={C} o={onClose} ti={t.shop} mW={480}><div style={{padding:'14px 16px'}}>
    {recipes.length>0&&<div style={{marginBottom:10}}>
      <div style={{color:C.mu,fontSize:11,marginBottom:6}}>{t.shopFrom}</div>
      <div style={{display:'flex',flexDirection:'column',gap:6}}>
        {recipes.map(r=><div key={r.id} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 10px',display:'flex',alignItems:'center',gap:8}}>
          <span style={{flex:1,fontSize:12,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</span>
          <div style={{display:'flex',alignItems:'center',gap:5,flexShrink:0}}>
            <button onClick={()=>{setSvcMap(m=>{const cur2=m[r.id]||r.portions||3;return{...m,[r.id]:Math.max(1,cur2-1)};});}} style={{background:'none',border:`1px solid ${C.bd}`,color:C.mu,borderRadius:5,width:20,height:20,cursor:'pointer',fontSize:14,lineHeight:1,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FB}}>−</button>
            <span style={{fontSize:12,color:C.am,fontWeight:700,minWidth:24,textAlign:'center'}}>{svcMap[r.id]||r.portions||3}</span>
            <button onClick={()=>{setSvcMap(m=>{const cur2=m[r.id]||r.portions||3;return{...m,[r.id]:cur2+1};});}} style={{background:'none',border:`1px solid ${C.bd}`,color:C.mu,borderRadius:5,width:20,height:20,cursor:'pointer',fontSize:14,lineHeight:1,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FB}}>+</button>
            <span style={{color:C.mu,fontSize:10}}>{t.por}</span>
          </div>
          <button onClick={()=>onRemove(r.id)} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:13,padding:0,lineHeight:1}}>✕</button>
        </div>)}
      </div>
    </div>}
    {items.length===0
      ?<div style={{padding:'24px 0',textAlign:'center',color:C.mu,fontSize:13}}>{t.shopEmpty}</div>
      :<ul style={{margin:'0 0 14px',padding:'0 0 0 0',listStyle:'none'}}>
        {items.map((item,idx)=>{const k=`${item.name}__${item.unit}`;const isBought=!!checked[k];return<li key={idx} style={{display:'flex',alignItems:'center',gap:8,fontSize:13,marginBottom:6,color:isBought?C.mu:C.tx,lineHeight:1.5}}>
          <button onClick={()=>toggleBought(item)} style={{flexShrink:0,width:22,height:22,borderRadius:5,border:`1px solid ${isBought?C.gr:C.bd}`,background:isBought?`${C.gr}22`:'none',cursor:'pointer',color:isBought?C.gr:C.mu,fontSize:12,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:FB}}>{isBought?'✓':''}</button>
          <span style={{textDecoration:isBought?'line-through':'none'}}><strong style={{color:isBought?C.mu:C.am}}>{item.amount}{unitLabel(item.unit,lang)}</strong> {item.name}</span>
        </li>;})}
      </ul>}
    <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
      {items.length>0&&<button onClick={copy} style={{background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:7,padding:'6px 14px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{t.shopCopy}</button>}
      <button onClick={onClear} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'6px 14px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{t.shopClear}</button>
    </div>
  </div></Mdl>);
}

/* ── NUTRITION GOALS ────────────────────────────────────────── */
function NutritionGoalsMdl({C,t,onClose,embedded=false}){
  const [goals,setGoalsState]=useState(getGoals);
  const [daily,setDaily]=useState(getDailyNut);
  const [editing,setEditing]=useState(false);
  const [tmp,setTmp]=useState(()=>getGoals());
  const [tab,setTab]=useState('today');
  const [hist]=useState(getNutHist);
  const save=()=>{saveGoals(tmp);setGoalsState(tmp);setEditing(false);};
  const reset=()=>{archiveDayNut();setDaily(resetDailyNut());};
  const bars=[
    {l:t.nutCal,v:daily.cal,g:goals.cal,c:C.am},
    {l:t.nutProt,v:daily.prot,g:goals.prot,c:C.gr},
    {l:t.nutCarb,v:daily.carb,g:goals.carb,c:C.bl},
    {l:t.nutFat,v:daily.fat,g:goals.fat,c:C.pu},
  ];
  const inner=(<>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`}}>
      {[['today',t.nutProg],['hist','Historia']].map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:'8px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:12,fontWeight:600,fontFamily:FB}}>{lb}</button>)}
    </div>
    <div style={{padding:'14px 16px'}}>
    {tab==='today'?(<>
    <div style={{marginBottom:14}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:9}}>
        <span style={{color:C.mu,fontSize:12}}>{t.nutProg} — {new Date().toLocaleDateString()}</span>
        <button onClick={reset} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{t.nutReset}</button>
      </div>
      {bars.map(b=><div key={b.l} style={{marginBottom:10}}>
        <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:3}}>
          <span style={{color:C.mu}}>{b.l}</span>
          <span style={{color:b.v>b.g?C.rd:b.c,fontWeight:700}}>{b.v} / {b.g}</span>
        </div>
        <div style={{height:8,background:C.dim,borderRadius:4,overflow:'hidden'}}>
          <div style={{width:`${Math.min(100,(b.g>0?(b.v/b.g)*100:0))}%`,height:'100%',background:b.v>b.g?C.rd:b.c,borderRadius:4,transition:'width .3s'}}/>
        </div>
      </div>)}
    </div>
    <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:9}}>
        <span style={{color:C.mu,fontSize:12}}>{t.nutSave}</span>
        <button onClick={()=>setEditing(!editing)} style={{background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{editing?'✕':'✏️'}</button>
      </div>
      {editing?(<>
        {[[t.nutCal,'cal'],[t.nutProt,'prot'],[t.nutCarb,'carb'],[t.nutFat,'fat']].map(([lb,k])=><div key={k} style={{display:'flex',alignItems:'center',gap:8,marginBottom:7}}>
          <span style={{color:C.mu,fontSize:12,width:140}}>{lb}</span>
          <input type="number" value={tmp[k]} onChange={e=>setTmp(g=>({...g,[k]:+e.target.value}))} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 9px',fontSize:13,fontFamily:FB,outline:'none'}}/>
        </div>)}
        <button onClick={save} style={{width:'100%',background:C.am,color:'#000',border:'none',borderRadius:7,padding:'8px',cursor:'pointer',fontWeight:700,fontSize:13,fontFamily:FB}}>{t.nutSave}</button>
      </>):(
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {bars.map(b=><div key={b.l} style={{background:C.dim,borderRadius:7,padding:'7px 10px',border:`1px solid ${C.bd}`,flex:1,minWidth:70,textAlign:'center'}}>
            <div style={{color:b.c,fontWeight:700,fontSize:15}}>{b.g}</div>
            <div style={{color:C.mu,fontSize:10,marginTop:1}}>{b.l}</div>
          </div>)}
        </div>
      )}
    </div>
    </>):(
      hist.length===0?<div style={{textAlign:'center',color:C.mu,padding:'24px 0',fontSize:13}}>Brak historii.</div>:
      <div style={{overflowX:'auto'}}>
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:12}}>
          <thead><tr>{['Data','Kcal','Białko','Węgle','Tłuszcz'].map(h=><th key={h} style={{textAlign:'left',color:C.mu,padding:'4px 6px',borderBottom:`1px solid ${C.bd}`,fontWeight:600,fontSize:11}}>{h}</th>)}</tr></thead>
          <tbody>{hist.map(d=>{const pct=g=>Math.min(100,goals[g]>0?(d[g]/goals[g])*100:0);return(<tr key={d.date} style={{borderBottom:`1px solid ${C.bd}`}}>
            <td style={{padding:'5px 6px',color:C.mu,fontSize:11}}>{d.date}</td>
            {[['cal',C.am],['prot',C.gr],['carb',C.bl],['fat',C.pu]].map(([k,c])=><td key={k} style={{padding:'5px 6px'}}>
              <div style={{color:c,fontWeight:700,fontSize:12,marginBottom:2}}>{d[k]}</div>
              <div style={{height:4,background:C.dim,borderRadius:2,overflow:'hidden',width:60}}>
                <div style={{width:`${pct(k==='cal'?'cal':k==='prot'?'prot':k==='carb'?'carb':'fat')}%`,height:'100%',background:c,borderRadius:2}}/>
              </div>
            </td>)}
          </tr>);})}</tbody>
        </table>
      </div>
    )}
    </div>
  </>);
  if(embedded){
    return <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>{inner}</div>;
  }
  return(<Mdl C={C} o={onClose} ti={t.nutT} mW={400}>{inner}</Mdl>);
}

/* ── COLLECTIONS ────────────────────────────────────────────── */
function CollectionsMdl({C,t,recipes,lang,onClose,onSelect,embedded=false}){
  const [cols,setColsState]=useState(getLocalCols);
  const [newName,setNewName]=useState('');
  const [selCol,setSelCol]=useState(null);
  const [adding,setAdding]=useState(false);
  const uniqueRecipes=useMemo(()=>recipes.filter((r,i,arr)=>arr.findIndex(x=>x.id===r.id)===i),[recipes]);
  const create=()=>{const name=newName.trim();if(!name)return;if(cols.some(c=>c.name.toLowerCase()===name.toLowerCase()))return;const c=[...cols,{id:gId(),name,recipeIds:[],notesByRecipeId:{}}];saveLocalCols(c);setColsState(c);setNewName('');};;
  const del=id=>{const c=getLocalCols().filter(x=>x.id!==id);saveLocalCols(c);setColsState(c);if(selCol===id)setSelCol(null);};
  const toggleR=(colId,recId)=>{const c=getLocalCols().map(x=>{if(x.id!==colId)return x;const has=x.recipeIds.includes(recId);const nextIds=has?x.recipeIds.filter(r=>r!==recId):[...x.recipeIds,recId];const notesByRecipeId={...(x.notesByRecipeId||{})};if(has)delete notesByRecipeId[recId];return{...x,recipeIds:nextIds,notesByRecipeId};});saveLocalCols(c);setColsState(c);};
  const setRecipeNote=(colId,recId,note)=>{const val=String(note||'').slice(0,240);const c=getLocalCols().map(x=>x.id===colId?{...x,notesByRecipeId:{...(x.notesByRecipeId||{}),[recId]:val}}:x);saveLocalCols(c);setColsState(c);};
  const col=cols.find(c=>c.id===selCol);
  const colRecs=col?uniqueRecipes.filter(r=>col.recipeIds.includes(r.id)):[];
  const inner=(<div style={{padding:'14px 16px'}}>
    <div style={{display:'flex',gap:8,marginBottom:12}}>
      <input value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&create()} placeholder={t.colName} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'7px 10px',fontSize:13,fontFamily:FB,outline:'none'}}/>
      <button onClick={create} disabled={!newName.trim()} style={{background:newName.trim()?C.am:C.dim,color:newName.trim()?'#000':C.mu,border:'none',borderRadius:8,padding:'7px 14px',cursor:newName.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{t.colCreate}</button>
    </div>
    {cols.length===0?<div style={{textAlign:'center',color:C.mu,padding:'24px 0',fontSize:13}}>{t.colEmpty}</div>
    :<div style={{display:'flex',gap:10,minHeight:200}}>
      <div style={{width:160,flexShrink:0}}>
        {cols.map(c=><div key={c.id} onClick={()=>{setSelCol(c.id);setAdding(false);}} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 10px',background:selCol===c.id?`${C.am}18`:C.dim,border:`1px solid ${selCol===c.id?C.am+'44':C.bd}`,borderRadius:7,marginBottom:5,cursor:'pointer'}}>
          <span style={{color:selCol===c.id?C.am:C.tx,fontSize:12,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flex:1}}>📚 {c.name}</span>
          <span style={{color:C.mu,fontSize:10,marginLeft:4,flexShrink:0}}>{c.recipeIds.length}</span>
        </div>)}
      </div>
      {col?<div style={{flex:1}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
          <span style={{color:C.am,fontWeight:600,fontSize:13}}>📚 {col.name}</span>
          <button onClick={()=>del(col.id)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'2px 8px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{t.colDel}</button>
        </div>
        <button onClick={()=>setAdding(!adding)} style={{width:'100%',marginBottom:8,background:adding?C.dim:`${C.bl}18`,color:adding?C.mu:C.bl,border:`1px solid ${adding?C.bd:C.bl+'44'}`,borderRadius:7,padding:'6px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{adding?'✕':t.colAdd}</button>
        {adding&&<div style={{maxHeight:150,overflowY:'auto',marginBottom:8}}>
          {uniqueRecipes.map(r=>{const inc=col.recipeIds.includes(r.id);return<div key={r.id} onClick={()=>toggleR(col.id,r.id)} style={{display:'flex',alignItems:'center',gap:8,padding:'5px 8px',background:inc?`${C.gr}15`:C.dim,border:`1px solid ${inc?C.gr+'44':C.bd}`,borderRadius:6,marginBottom:3,cursor:'pointer'}}>
            <span style={{fontSize:13}}>{ME[r.meatType]||'🍽️'}</span>
            <span style={{flex:1,fontSize:12,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{getRecipeTitleForLang(r,lang)}</span>
            {inc&&<span style={{color:C.gr,fontSize:11,flexShrink:0}}>✓</span>}
          </div>;})}
        </div>}
        {colRecs.length===0?<div style={{color:C.mu,fontSize:12,textAlign:'center',padding:'12px 0'}}>{lang==='pl'?'Brak przepisów w kolekcji.':'No recipes in this collection.'}</div>
        :colRecs.map(r=><div key={r.id} onClick={()=>{if(onSelect){onSelect(r);onClose();}}} style={{display:'flex',alignItems:'flex-start',gap:8,padding:'6px 8px',background:C.dim,borderRadius:6,marginBottom:4,border:`1px solid ${C.bd}`,cursor:onSelect?'pointer':'default'}}>
          <span style={{fontSize:13}}>{ME[r.meatType]||'🍽️'}</span>
          <div style={{flex:1,minWidth:0}}>
            <span style={{display:'block',fontSize:12,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{getRecipeTitleForLang(r,lang)}</span>
            <input
              value={col.notesByRecipeId?.[r.id]||''}
              onClick={e=>e.stopPropagation()}
              onChange={e=>setRecipeNote(col.id,r.id,e.target.value)}
              placeholder={lang==='pl'?'Notatka do przepisu...':'Recipe note...'}
              style={{marginTop:4,width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'4px 7px',fontSize:11,fontFamily:FB,outline:'none',boxSizing:'border-box'}}
            />
          </div>
          {onSelect&&<span style={{color:C.bl,fontSize:11,flexShrink:0}}>→</span>}
        </div>)}
      </div>:<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:C.mu,fontSize:12}}>{lang==='pl'?'← Wybierz kolekcję':'← Select a collection'}</div>}
    </div>}
  </div>);
  if(embedded){
    return <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>{inner}</div>;
  }
  return(<Mdl C={C} o={onClose} ti={t.colT} mW={500}>{inner}</Mdl>);
}

/* ── MEAL PLANNER ───────────────────────────────────────────── */
function MealPlannerMdl({C,t,lang,recipes,shoppingRecipeIds,onAddPlannedToShopping,onClose,onSelectRecipe,embedded=false}){
  const [plan,setPlanState]=useState(getPlan);
  const [done,setDoneState]=useState(getPlanDone);
  const [pick,setPick]=useState(null);
  const [histTab,setHistTab]=useState(false);
  const [hist,setHist]=useState(getPlanHist);
  const slots=['brk','lun','din'];
  const slotLabel={brk:t.planBrk,lun:t.planLun,din:t.planDin};
  const slotCol={brk:C.am,lun:C.gr,din:C.bl};
  const weekDates=getCurrentWeekDates();
  const dayNames=[t.planMon,t.planTue,t.planWed,t.planThu,t.planFri,t.planSat,t.planSun];
  const getEntryMeta=(entry,slotDefaultPortions=3)=>{
    if(entry&&typeof entry==='object'&&!Array.isArray(entry)){
      const recId=entry.id??entry.recipeId??null;
      const plannedPortions=Number(entry.portions);
      return { recId, plannedPortions: Number.isFinite(plannedPortions) && plannedPortions > 0 ? plannedPortions : slotDefaultPortions };
    }
    return { recId: entry || null, plannedPortions: slotDefaultPortions };
  };
  const setSlot=(date,slot,recId)=>{const p={...getPlan(),[date]:{...(getPlan()[date]||{}),[slot]:recId||null}};savePlan(p);setPlanState({...p});setPick(null);};
  const markDone=(date,slot)=>{const key=date+'_'+slot;const slotEntry=plan[date]?.[slot];const recRef=getEntryMeta(slotEntry);const recId=recRef.recId;if(!recId)return;const d={...getPlanDone(),[key]:!done[key]};savePlanDone(d);setDoneState({...d});};
  const addWeekToShopping=()=>{
    if(typeof onAddPlannedToShopping!=='function')return;
    const recIds=weekDates
      .flatMap(date=>slots.map(slot=>getEntryMeta(plan[date]?.[slot]).recId))
      .filter(Boolean);
    const uniqueIds=[...new Set(recIds)];
    onAddPlannedToShopping(uniqueIds);
  };
  const saveWeekToHist=()=>{const entry={week:weekDates[0],plan:{...plan},done:{...done},savedAt:new Date().toISOString()};const h=[entry,...getPlanHist().filter(x=>x.week!==weekDates[0])].slice(0,12);savePlanHist(h);setHist(h);};
  const getR=id=>recipes.find(r=>r.id===id);
  const today=todayStr();
  // Stats for history chart
  const {topRecipes,dayFreq}=getPlannerHistoryStats(hist);
  const inner=(<div style={{padding:'8px 12px'}}>
    {/* Tab bar */}
    <div style={{display:'flex',gap:0,borderBottom:`1px solid ${C.bd}`,marginBottom:10}}>
      {[['plan',t.planT||'📅 Planer'],['hist',t.planHistT||'📊 Historia']].map(([id,lb])=><button key={id} onClick={()=>setHistTab(id==='hist')} style={{padding:'6px 14px',background:'none',border:'none',borderBottom:`2px solid ${histTab===(id==='hist')?C.am:'transparent'}`,color:histTab===(id==='hist')?C.am:C.mu,cursor:'pointer',fontSize:12,fontWeight:600,fontFamily:"'DM Sans',system-ui,sans-serif"}}>{lb}</button>)}
      {!histTab&&<div style={{marginLeft:'auto',display:'flex',gap:6}}>
        <button onClick={addWeekToShopping} style={{background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:"'DM Sans',system-ui,sans-serif"}}>{t.planToShop|| (lang==='pl'?'Dodaj tydzień do listy':'Add week to shopping')}</button>
        <button onClick={saveWeekToHist} style={{background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}33`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:"'DM Sans',system-ui,sans-serif"}}>{t.planSaveWeek||'Zapisz tydzień'}</button>
      </div>}
    </div>
    {!histTab?(<>
      {/* Week grid */}
      <div style={{overflowX:'auto'}}>
      <div style={{display:'grid',gridTemplateColumns:'68px repeat(7,1fr)',gap:3,minWidth:520}}>
        <div/>
        {dayNames.map((d,i)=><div key={i} style={{textAlign:'center',fontSize:11,fontWeight:700,color:weekDates[i]===today?C.am:C.mu,padding:'4px 2px',borderBottom:`2px solid ${weekDates[i]===today?C.am:C.bd}`}}>{d}<div style={{fontSize:9,color:C.mu,fontWeight:400}}>{weekDates[i].slice(5)}</div></div>)}
        {slots.map(s=>[
          <div key={s} style={{display:'flex',alignItems:'center',justifyContent:'flex-end',paddingRight:6,fontSize:10,color:slotCol[s],fontWeight:700}}>{slotLabel[s]}</div>,
          ...weekDates.map(date=>{const entryMeta=getEntryMeta(plan[date]?.[s]);const recId=entryMeta.recId;const rec=recId?getR(recId):null;const doneKey=date+'_'+s;const isDone=done[doneKey];
            return(<div key={date+s} style={{background:isDone?`${C.gr}20`:rec?`${slotCol[s]}15`:C.dim,border:`1px solid ${isDone?C.gr+'44':rec?slotCol[s]+'33':C.bd}`,borderRadius:5,padding:'4px',cursor:'pointer',minHeight:54,position:'relative',transition:'background .15s'}}>
              {rec?<>
                <div onClick={()=>{if(onSelectRecipe){onSelectRecipe(rec);onClose();}}} style={{cursor:'pointer'}}>
                  <div style={{fontSize:9,color:isDone?C.gr:slotCol[s],fontWeight:700,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',textDecoration:isDone?'line-through':'none'}}>{rec.meatType==='chicken'?'🍗':rec.meatType==='beef'?'🥩':rec.meatType==='fish'?'🐟':rec.meatType==='eggs'?'🥚':'🍽️'} {rec.title}</div>
                  <div style={{fontSize:8,color:C.mu}}>⏱{rec.timeMinutes}m · {rec.calories||'?'}kcal · 🛒{shoppingRecipeIds?.has(rec.id)?'✓':'+'}</div>
                </div>
                <div style={{display:'flex',gap:2,marginTop:3}}>
                  <button onClick={e=>{e.stopPropagation();markDone(date,s);}} title={t.planCookDone||'Oznacz jako zrobione'} style={{background:isDone?`${C.gr}33`:`${C.am}22`,color:isDone?C.gr:C.am,border:`1px solid ${isDone?C.gr+'44':C.am+'44'}`,borderRadius:3,padding:'1px 4px',cursor:'pointer',fontSize:8,fontWeight:700,flex:1}}>{isDone?'✓':'▶'}</button>
                  <button onClick={e=>{e.stopPropagation();setSlot(date,s,null);const d={...getPlanDone()};delete d[date+'_'+s];savePlanDone(d);setDoneState({...d});}} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:10,lineHeight:1,padding:'0 2px'}}>✕</button>
                </div>
              </>:<div onClick={()=>setPick({date,slot:s})} style={{color:C.mu,fontSize:11,textAlign:'center',paddingTop:14,cursor:'pointer'}}>+</div>}
            </div>);
          })
        ])}
      </div>
      </div>
    </>):(
      /* History tab */
      <div>
        {hist.length===0?<div style={{textAlign:'center',color:C.mu,padding:'24px 0',fontSize:13}}>{t.planHistEmpty||'Brak historii tygodni.'}</div>:(
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {/* Top recipes chart */}
          {topRecipes.length>0&&<div>
            <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{t.planFreqT||'Najczęstsze przepisy'}</div>
            <div style={{display:'flex',flexDirection:'column',gap:5}}>
              {topRecipes.map(([id,cnt])=>{const r=getR(id);if(!r)return null;const max=topRecipes[0][1];return(<div key={id} style={{display:'flex',alignItems:'center',gap:8}}>
                <div style={{width:120,fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',flexShrink:0}}>{r.title}</div>
                <div style={{flex:1,background:C.dim,borderRadius:4,height:14,overflow:'hidden'}}>
                  <div style={{width:`${(cnt/max)*100}%`,height:'100%',background:C.am,borderRadius:4,transition:'width .3s'}}/>
                </div>
                <div style={{width:24,textAlign:'right',fontSize:11,color:C.am,fontWeight:700}}>{cnt}×</div>
              </div>);})}
            </div>
          </div>}
          {/* Day of week chart */}
          {Object.keys(dayFreq).length>0&&<div>
            <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{'Aktywność / Activity'}</div>
            <div style={{display:'flex',gap:4,alignItems:'flex-end',height:60}}>
              {[t.planMon,t.planTue,t.planWed,t.planThu,t.planFri,t.planSat,t.planSun].map((d,i)=>{const dow=(i+1)%7;const val=dayFreq[dow]||0;const max=Math.max(...Object.values(dayFreq),1);return(<div key={i} style={{flex:1,display:'flex',flexDirection:'column',alignItems:'center',gap:2}}>
                <div style={{width:'100%',background:C.am,borderRadius:'3px 3px 0 0',height:`${(val/max)*48}px`,minHeight:val>0?4:0,transition:'height .3s'}}/>
                <div style={{fontSize:8,color:C.mu}}>{d}</div>
              </div>);})}
            </div>
          </div>}
          {/* Week snapshots */}
          <div>
            <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{t.planHistT||'Historia'}</div>
            {hist.map((entry,i)=>{const cookedCount=Object.values(entry.done||{}).filter(Boolean).length;const totalSlots=Object.values(entry.plan).reduce((s,d)=>s+Object.values(d||{}).filter(Boolean).length,0);return(<div key={i} style={{background:C.dim,borderRadius:8,padding:'9px 12px',border:`1px solid ${C.bd}`,marginBottom:6}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div style={{fontSize:12,fontWeight:700,color:C.tx}}>{t.planHistWeek||'Tydzień'} {entry.week}</div>
                <div style={{display:'flex',gap:8}}>
                  <span style={{fontSize:11,color:C.am}}>{totalSlots} {t.planStatPlan||'zaplanowano'}</span>
                  <span style={{fontSize:11,color:C.gr}}>{cookedCount} {t.planStatCooked||'ugotowano'}</span>
                </div>
              </div>
              {totalSlots>0&&<div style={{marginTop:6,background:`${C.gr}15`,borderRadius:4,height:6,overflow:'hidden'}}>
                <div style={{width:totalSlots>0?`${(cookedCount/totalSlots)*100}%`:'0%',height:'100%',background:C.gr,borderRadius:4}}/>
              </div>}
            </div>);})}
          </div>
        </div>)}
      </div>
    )}
    {pick&&<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.75)',zIndex:2001,display:'flex',alignItems:'center',justifyContent:'center',padding:16}} onClick={()=>setPick(null)}>
      <div style={{background:C.card,borderRadius:12,padding:14,width:'100%',maxWidth:360,maxHeight:'70vh',overflow:'hidden',display:'flex',flexDirection:'column',border:`1px solid ${C.bd}`}} onClick={e=>e.stopPropagation()}>
        <div style={{fontWeight:700,color:slotCol[pick.slot],marginBottom:8,fontSize:13}}>{slotLabel[pick.slot]} — {pick.date.slice(5)}</div>
        <div style={{overflowY:'auto',flex:1}}>
          {recipes.length===0?<div style={{color:C.mu,fontSize:12,padding:'12px 0'}}>{t.planNoR}</div>
          :recipes.map(r=><div key={r.id} onClick={()=>setSlot(pick.date,pick.slot,r.id)} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 9px',background:C.dim,borderRadius:7,marginBottom:4,cursor:'pointer',border:`1px solid ${C.bd}`}}>
            <span style={{fontSize:16}}>{r.meatType==='chicken'?'🍗':r.meatType==='beef'?'🥩':r.meatType==='fish'?'🐟':r.meatType==='eggs'?'🥚':'🍽️'}</span>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:13,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</div><div style={{fontSize:10,color:C.mu}}>⏱{r.timeMinutes}m · {r.calories||'?'}kcal</div></div>
          </div>)}
        </div>
        <button onClick={()=>setPick(null)} style={{marginTop:8,background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px',cursor:'pointer',fontFamily:"'DM Sans',system-ui,sans-serif",fontSize:12}}>✕ Zamknij</button>
      </div>
    </div>}
  </div>);
  if(embedded){
    return <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>{inner}</div>;
  }
  return(<Mdl C={C} o={onClose} ti={t.planT} mW={740}>{inner}</Mdl>);
}

/* ── DIET PREFS ──────────────────────────────────────────────── */
function DietPrefsMdl({C,t,lang,onClose,onSave,embedded=false}){
  const pl=lang==='pl';
  const [prefs,setPrefs]=useState(getPrefs);
  const DIETS=[['veg',pl?'🥦 Wegetariańska':'🥦 Vegetarian'],['vegan',pl?'🌱 Wegańska':'🌱 Vegan'],['gf',pl?'🌾 Bezglutenowa':'🌾 Gluten-free'],['df',pl?'🥛 Bez nabiału':'🥛 Dairy-free'],['halal','☪️ Halal'],['keto','🥑 Keto'],['paleo',pl?'🍖 Paleo':'🍖 Paleo']];
  const ALLRG=[pl?'🥜 Orzeszki ziemne':'🥜 Peanuts',pl?'🌰 Orzechy drzewne':'🌰 Tree nuts',pl?'🥛 Nabiał':'🥛 Dairy',pl?'🥚 Jajka':'🥚 Eggs',pl?'🐟 Ryby':'🐟 Fish',pl?'🍤 Owoce morza':'🍤 Shellfish','🌾 Gluten',pl?'🌱 Soja':'🌱 Soy',pl?'🐚 Skorupiaki':'🐚 Crustaceans'];
  const save=()=>{savePrefs(prefs);onSave&&onSave(prefs);onClose();};
  const inner=(<div style={{padding:'14px 16px'}}>
    <Lb C={C} ch={t.dietStyle}/>
    <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:14}}>
      {DIETS.map(([k,lb])=>{const on=prefs.diets.includes(k);return<button key={k} onClick={()=>setPrefs(p=>({...p,diets:toggleArrayValue(p.diets,k)}))} style={{background:on?`${C.gr}22`:C.dim,color:on?C.gr:C.mu,border:`1px solid ${on?C.gr+'44':C.bd}`,borderRadius:20,padding:'4px 11px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:on?700:400}}>{lb}</button>;})}
    </div>
    <Lb C={C} ch={t.dietAllerT}/>
    <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:14}}>
      {ALLRG.map(a=>{const on=prefs.allergies.includes(a);return<button key={a} onClick={()=>setPrefs(p=>({...p,allergies:toggleArrayValue(p.allergies,a)}))} style={{background:on?`${C.rd}22`:C.dim,color:on?C.rd:C.mu,border:`1px solid ${on?C.rd+'44':C.bd}`,borderRadius:20,padding:'4px 11px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:on?700:400}}>{a}</button>;})}
    </div>
    {(prefs.diets.length>0||prefs.allergies.length>0)&&<div style={{background:`${C.am}10`,border:`1px solid ${C.am}28`,borderRadius:8,padding:'8px 11px',marginBottom:12,fontSize:12,color:C.am,lineHeight:1.5}}>ℹ️ {t.dietInfo}</div>}
    <button onClick={save} style={{width:'100%',background:C.am,color:'#000',border:'none',borderRadius:8,padding:'9px',cursor:'pointer',fontWeight:700,fontSize:13,fontFamily:FB}}>{t.dietSave}</button>
  </div>);
  if(embedded){
    return <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>{inner}</div>;
  }
  return(<Mdl C={C} o={onClose} ti={t.dietT} mW={420}>{inner}</Mdl>);
}

/* ── GAMIFICATION ────────────────────────────────────────────── */
function GamMdl({C,t,sess,pub,onClose,embedded=false}){
  const [gam]=useState(getGam);
  const [tab,setTab]=useState('badges');
  const earned=getEarnedBadges(BADGES,gam);
  const locked=getLockedBadges(BADGES,gam);
  const isEarned=id=>isBadgeEarned(gam,id);
  const board=buildAuthorsLikesLeaderboard(pub,10);
  const TREE=[
    {label:'🍳 Gotowanie',color:C.am,path:['first','five','ten','twenty'],
     progFn:id=>{const m={first:1,five:5,ten:10,twenty:20};return{cur:Math.min(gam.totalCooked||0,m[id]),max:m[id]};}},
    {label:'🔥 Seria dni',color:C.rd,path:['streak3','streak7','streak30'],
     progFn:id=>{const m={streak3:3,streak7:7,streak30:30};return{cur:Math.min(gam.streak||0,m[id]),max:m[id]};}},
  ];
  const getBadge=id=>findBadgeById(BADGES,id);
  const inner=(<div>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`}}>
      {[[t.gamBadges,'badges'],[t.gamTree||'🌳 Drzewko','tree'],[t.gamBoard,'board']].map(([lb,id])=><button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:'9px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:13,fontWeight:600,fontFamily:FB}}>{lb}</button>)}
    </div>
    <div style={{padding:'14px 16px'}}>
      {tab==='badges'?(<>
        <div style={{display:'flex',gap:8,marginBottom:16}}>
          {[{icon:'🔥',v:gam.streak,lb:t.gamDays,c:C.am},{icon:'🍽️',v:gam.totalCooked,lb:t.gamCooked,c:C.gr},{icon:'🏅',v:earned.length+'/'+BADGES.length,lb:t.gamBadgesN,c:C.pu}].map(x=><div key={x.lb} style={{flex:1,background:C.dim,borderRadius:9,padding:'9px',textAlign:'center',border:`1px solid ${C.bd}`}}>
            <div style={{fontFamily:FT,fontSize:22,color:x.c}}>{x.icon}{x.v}</div>
            <div style={{color:C.mu,fontSize:10,marginTop:2}}>{x.lb}</div>
          </div>)}
        </div>
        {earned.length>0&&<><Lb C={C} ch={t.gamEarned}/>
        <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:14}}>
          {earned.map(b=><div key={b.id} style={{background:`${C.am}15`,border:`1px solid ${C.am}33`,borderRadius:9,padding:'8px 11px',textAlign:'center',minWidth:75}}>
            <div style={{fontSize:22}}>{b.icon}</div>
            <div style={{color:C.am,fontWeight:700,fontSize:11,marginTop:2}}>{b.name}</div>
            <div style={{color:C.mu,fontSize:9}}>{b.desc}</div>
          </div>)}
        </div></>}
        {earned.length===0&&<div style={{color:C.mu,fontSize:13,textAlign:'center',padding:'8px 0',marginBottom:10}}>{t.gamNone}</div>}
        <Lb C={C} ch={t.gamLocked}/>
        <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
          {locked.map(b=><div key={b.id} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:9,padding:'8px 11px',textAlign:'center',minWidth:75,opacity:0.45}}>
            <div style={{fontSize:22,filter:'grayscale(1)'}}>{b.icon}</div>
            <div style={{color:C.mu,fontWeight:700,fontSize:11,marginTop:2}}>{b.name}</div>
            <div style={{color:C.mu,fontSize:9}}>{b.desc}</div>
          </div>)}
        </div>
      </>):tab==='tree'?(<div>
        {TREE.map(path=>{
          const pathBadges=path.path.map(id=>getBadge(id)).filter(Boolean);
          return(<div key={path.label} style={{marginBottom:22}}>
            <div style={{color:path.color,fontWeight:700,fontSize:12,marginBottom:10,fontFamily:FB,letterSpacing:'0.05em'}}>{path.label}</div>
            <div style={{display:'flex',alignItems:'center',overflowX:'auto',paddingBottom:4}}>
              {pathBadges.map((b,i)=>{
                const ok=isEarned(b.id);
                const prog=path.progFn(b.id);
                const pct=Math.round((prog.cur/prog.max)*100);
                const isNext=!ok&&(i===0||isEarned(pathBadges[i-1]?.id));
                return(<div key={b.id} style={{display:'flex',alignItems:'center',flexShrink:0}}>
                  <div style={{
                    background:ok?`${path.color}20`:isNext?`${C.dim}`:`${C.dim}88`,
                    border:`2px solid ${ok?path.color:isNext?C.bd+'bb':C.bd+'44'}`,
                    borderRadius:14,padding:'10px 13px',textAlign:'center',minWidth:78,
                    boxShadow:ok?`0 0 14px ${path.color}55`:isNext?`0 0 6px ${C.bd}33`:'none',
                    transition:'all .25s',position:'relative',
                  }}>
                    {ok&&<div style={{position:'absolute',top:-6,right:-6,background:path.color,borderRadius:'50%',width:16,height:16,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:800,color:'#000'}}>✓</div>}
                    <div style={{fontSize:28,filter:ok?'none':isNext?'grayscale(0.5)':'grayscale(1)',opacity:ok?1:isNext?0.7:0.35,transition:'all .25s'}}>{b.icon}</div>
                    <div style={{color:ok?path.color:isNext?C.tx:C.mu,fontWeight:700,fontSize:10,marginTop:4,lineHeight:1.2}}>{b.name}</div>
                    {!ok&&<div style={{marginTop:5}}>
                      <div style={{background:C.bd,borderRadius:3,height:3,overflow:'hidden'}}>
                        <div style={{width:`${pct}%`,height:'100%',background:path.color,borderRadius:3,transition:'width .5s'}}/>
                      </div>
                      <div style={{color:C.mu,fontSize:8,marginTop:2}}>{prog.cur}/{prog.max}</div>
                    </div>}
                    {ok&&<div style={{color:path.color,fontSize:8,marginTop:3,fontWeight:600}}>Zdobyte!</div>}
                  </div>
                  {i<pathBadges.length-1&&<div style={{display:'flex',alignItems:'center',flexShrink:0,padding:'0 2px'}}>
                    <div style={{width:18,height:2,background:isEarned(pathBadges[i+1]?.id)?path.color:`${C.bd}66`,transition:'background .3s'}}/>
                    <div style={{width:0,height:0,borderTop:'5px solid transparent',borderBottom:'5px solid transparent',borderLeft:`7px solid ${isEarned(pathBadges[i+1]?.id)?path.color:`${C.bd}66`}`,transition:'border-color .3s'}}/>
                  </div>}
                </div>);
              })}
            </div>
          </div>);
        })}
        <div style={{background:`${C.am}10`,border:`1px solid ${C.am}30`,borderRadius:9,padding:'9px 12px',fontSize:11,color:C.mu,marginTop:4,lineHeight:1.5}}>
          💡 {t.gamTreeTip||'Gotuj przepisy i utrzymuj serię, aby zdobywać kolejne odznaki!'}
        </div>
      </div>):(
        board.length===0?<div style={{textAlign:'center',color:C.mu,padding:16}}>{t.gamNoData}</div>
        :board.map((u,i)=><div key={u.name} style={{display:'flex',alignItems:'center',gap:10,padding:'8px 10px',background:C.dim,borderRadius:7,marginBottom:5,border:`1px solid ${C.bd}`}}>
          <span style={{color:i===0?C.am:i===1?'#C0C0C0':i===2?'#cd7f32':C.mu,fontWeight:800,fontSize:14,width:22,flexShrink:0}}>{i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</span>
          <span style={{flex:1,fontSize:13,color:C.tx,fontWeight:u.name===sess?.username?700:400}}>{u.name}{u.name===sess?.username?' ← Ty':''}</span>
          <span style={{color:C.rd,fontSize:12,flexShrink:0}}>❤️{u.likes}</span>
          <span style={{color:C.mu,fontSize:11,flexShrink:0}}>📖{u.recipes}</span>
        </div>)
      )}
    </div>
  </div>);
  if(embedded){
    return <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>{inner}</div>;
  }
  return(<Mdl C={C} o={onClose} ti={t.gamT} mW={500}>{inner}</Mdl>);
}

/* ── PRIV DETAIL ────────────────────────────────────────────── */
function PrivD({C,t,r,lang,onUpd,onDel,onShr,onUns,onCook,inShop,onShop,sessId}){
  const [svc,setSvc]=useState(r.portions||3);const [notes,setNotes]=useState(r.notes||'');const [editN,setEditN]=useState(false);const [isCooked,setIsCooked]=useState(()=>getCooked().includes(r.id));const [logged,setLogged]=useState(false);const [showCost,setShowCost]=useState(false);const fRef=useRef();
  const [autoXlated,setAutoXlated]=useState(null);const [autoTranslating,setAutoTranslating]=useState(false);
  const sc=svc/(r.portions||3);
  useEffect(()=>{
    let alive=true;
    if(lang!=='en'){setAutoXlated(null);return()=>{alive=false;};}
    const key=getRecipeTranslationCacheKey(r,'en');
    const cached=getCachedRecipeTranslation(key);
    if(cached){setAutoXlated(cached);return()=>{alive=false;};}
    setAutoTranslating(true);
    (async()=>{
      try{
        const title=await smartTranslateTitle(r.title||'');
        const ingredients=await Promise.all((r.ingredients||[]).map(async ig=>({...ig,name:await smartTranslateIngredient(ig.name)})));
        const steps=await Promise.all((r.steps||[]).map(async s=>normalizeEnglishCookingText(await myMemoryTranslate(s,'pl','en'))));
        const translated={title,ingredients,steps};
        setCachedRecipeTranslation(key,translated);
        if(alive)setAutoXlated(translated);
      }catch{
        if(alive)setAutoXlated(null);
      }finally{
        if(alive)setAutoTranslating(false);
      }
    })();
    return()=>{alive=false;};
  },[lang,r]);
  return(<div style={{height:'100%',overflowY:'auto',padding:'16px 18px 28px',color:C.tx}}>
    <div style={{display:'flex',gap:11,marginBottom:13}}>
      <div onClick={()=>fRef.current.click()} style={{width:84,height:84,borderRadius:10,overflow:'hidden',background:C.dim,flexShrink:0,cursor:'pointer',border:`1px solid ${C.bd}`}}>
        {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:3,color:C.mu}}><span style={{fontSize:22}}>{ME[r.meatType]||'🍽️'}</span><span style={{fontSize:9,textAlign:'center'}}>{t.ph}</span></div>}
        <input ref={fRef} type="file" accept="image/*" style={{display:'none'}} onChange={async e=>{
          const f=e.target.files[0];
          if(!f)return;
          if(sessId&&r?.id){
            try{
              const url=await uploadRecipePhoto(sessId,r.id,f);
              if(url)onUpd({photo:url});
              else onUpd({photo:await cmp(f)});
            }catch{
              onUpd({photo:await cmp(f)});
            }
          }else{
            onUpd({photo:await cmp(f)});
          }
        }}/>
      </div>
      <div style={{flex:1,minWidth:0}}>
        <h1 style={{fontFamily:FT,fontSize:17,margin:'0 0 2px',lineHeight:1.3,color:C.tx}}>{lang==='en'?(autoXlated?.title||r.titleEN||r.title):r.title}</h1>
        {lang!=='en'&&r.titleEN&&<div style={{color:C.mu,fontSize:11,marginBottom:3,fontStyle:'italic'}}>{r.titleEN}</div>}
        {r.tags?.length>0&&<div style={{fontSize:11,color:C.pu,marginBottom:4}}>{r.tags.join(' ')}</div>}
        <div style={{display:'flex',gap:3,flexWrap:'wrap'}}><Tag c={C.am}>⏱{r.timeMinutes}{t.min}</Tag><Tag c={C.bl}>{t[r.meatType]||r.meatType}</Tag><Tag c={C.pu}>{t[r.flavor]||r.flavor}</Tag></div>
      </div>
    </div>
    <SvcSlider C={C} t={t} base={r.portions||3} svc={svc} onChange={setSvc}/>
    <MacCard C={C} r={r} t={t}/>
    <div style={{display:'flex',gap:6,marginBottom:12}}>
      <button onClick={onCook} style={{flex:1,background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>{t.cook}</button>
      <button onClick={onShop} style={{flex:1,background:inShop?`${C.gr}18`:`${C.pu}18`,color:inShop?C.gr:C.pu,border:`1px solid ${inShop?C.gr+'44':C.pu+'44'}`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>{inShop?t.shopAdded:t.shopAdd}</button>
    </div>
    {r.isPublished
      ?<button onClick={()=>{if(window.confirm(t.cUn))onUns();}} style={{width:'100%',background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}44`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600,marginBottom:12}}>{t.shrd} — {t.unsh}</button>
      :<button onClick={onShr} style={{width:'100%',background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600,marginBottom:12}}>{t.shr}</button>}
    <div style={{marginBottom:12}}><Lb C={C} ch={t.rP}/>
      <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>{[1,2,3,4,5,6,7,8,9,10].map(n=><button key={n} onClick={()=>onUpd({rating:n})} style={{width:27,height:27,borderRadius:6,border:'none',cursor:'pointer',fontSize:11,fontWeight:800,fontFamily:FB,background:r.rating>=n?C.am:C.dim,color:r.rating>=n?'#000':C.mu}}>{n}</button>)}</div>
    </div>
    <div style={{marginBottom:12}}><Lb C={C} ch={t.not}/>
      {editN?(<><textarea value={notes} onChange={e=>setNotes(e.target.value)} autoFocus style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.am}`,borderRadius:8,padding:'8px 10px',fontSize:13,resize:'vertical',minHeight:60,boxSizing:'border-box',fontFamily:FB,lineHeight:1.5,outline:'none'}} placeholder={t.notH}/>
        <div style={{display:'flex',gap:5,marginTop:5}}>
          <button onClick={()=>{onUpd({notes});setEditN(false);}} style={{background:C.am,color:'#000',border:'none',borderRadius:6,padding:'5px 12px',cursor:'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>✓ {t.sN}</button>
          <button onClick={()=>{setNotes(r.notes||'');setEditN(false);}} style={{background:'none',color:C.mu,border:`1px solid ${C.bd}`,borderRadius:6,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB}}>✕</button>
        </div></>)
      :<div onClick={()=>setEditN(true)} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',cursor:'text',fontSize:13,color:notes?C.tx:C.mu,lineHeight:1.6,minHeight:36}}>{notes||t.notH}</div>}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:5}}>
      <button onClick={()=>{const n=toggleCooked(r.id);const nowCooked=n.includes(r.id);setIsCooked(nowCooked);if(nowCooked){const ng=updateGamification();if(sessId)updateUserStreak(sessId,ng.streak,ng.totalCooked).catch(()=>{});}}} style={{background:isCooked?`${C.gr}18`:C.dim,color:isCooked?C.gr:C.mu,border:`1px solid ${isCooked?C.gr+'44':C.bd}`,borderRadius:7,padding:'6px 4px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{isCooked?t.cooked:t.notCooked}</button>
      <button onClick={()=>printRecipe(r)} style={{background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:7,padding:'6px 4px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{t.pdf}</button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:10}}>
      <button onClick={()=>{logToDaily(r,sc);setLogged(true);setTimeout(()=>setLogged(false),2000);}} style={{background:logged?`${C.gr}18`:`${C.am}18`,color:logged?C.gr:C.am,border:`1px solid ${logged?C.gr+'44':C.am+'44'}`,borderRadius:7,padding:'6px 4px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{logged?'✓ Dodano':t.logNut}</button>
      <button onClick={()=>setShowCost(v=>!v)} style={{background:showCost?`${C.am}22`:C.dim,color:showCost?C.am:C.mu,border:`1px solid ${showCost?C.am+'44':C.bd}`,borderRadius:7,padding:'6px 4px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{t.costT}</button>
    </div>
    {showCost&&<CostMdl C={C} t={t} r={r} svc={svc} onClose={()=>setShowCost(false)}/>}
    <Dv C={C}/>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7}}>
      <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:0}}>{t.ing}</h3>
      {lang==='en'&&autoTranslating&&<span style={{fontSize:10,color:C.mu}}>translating...</span>}
    </div>
    <ul style={{margin:'0 0 12px',padding:'0 0 0 16px'}}>{((autoXlated?.ingredients)||r.ingredients||[]).map((ig,i)=>{const raw=(ig.amount||0)*sc;const disp=typeof raw==='number'?(sc!==1?raw.toFixed((ig.amount||0)<10?1:0):raw):raw;return<li key={i} style={{fontSize:13,marginBottom:4,lineHeight:1.5,color:C.tx}}><strong style={{color:C.am}}>{disp} {unitLabel(ig.unit,lang)}</strong> {ig.name}{sc!==1&&<span style={{color:C.mu,fontSize:10}}> (={ig.amount||0})</span>}</li>;})}</ul>
    <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 7px'}}>{t.stp}</h3>
    <ol style={{margin:'0 0 12px',padding:'0 0 0 19px'}}>{((autoXlated?.steps)||r.steps||[]).map((s,i)=><li key={i} style={{fontSize:13,marginBottom:8,lineHeight:1.7,color:C.tx}}>{s}</li>)}</ol>
    <button onClick={()=>{if(window.confirm(t.cDel))onDel();}} style={{width:'100%',background:'none',color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB}}>🗑 {t.del}</button>
  </div>);
}

/* ── PUB DETAIL ─────────────────────────────────────────────── */
function PubD({C,t,r,lang,sess,favs,showAds,onUpd,onFav,onAdmDel,onProf,onReport,onUpgrade,onCook,inShop,onShop,pub,onSelectSimilar}){
  const [cmt,setCmt]=useState('');const [svc,setSvc]=useState(r.portions||3);const [logged,setLogged]=useState(false);
  const [autoXlated,setAutoXlated]=useState(null);const [autoTranslating,setAutoTranslating]=useState(false);
  const sc=svc/(r.portions||3);const ur=sess?r.ratings?.[sess.id]:null;
  const lkd=sess&&r.likes?.includes(sess.id);const isFv=favs?.includes(r.id);const ar=avgR(r.ratings);
  useEffect(()=>{
    let alive=true;
    if(lang!=='en'){setAutoXlated(null);return()=>{alive=false;};}
    const key=getRecipeTranslationCacheKey(r,'en');
    const cached=getCachedRecipeTranslation(key);
    if(cached){setAutoXlated(cached);return()=>{alive=false;};}
    setAutoTranslating(true);
    (async()=>{
      try{
        const title=await smartTranslateTitle(r.title||'');
        const ingredients=await Promise.all((r.ingredients||[]).map(async ig=>({...ig,name:await smartTranslateIngredient(ig.name)})));
        const steps=await Promise.all((r.steps||[]).map(async s=>normalizeEnglishCookingText(await myMemoryTranslate(s,'pl','en'))));
        const translated={title,ingredients,steps};
        setCachedRecipeTranslation(key,translated);
        if(alive)setAutoXlated(translated);
      }catch{
        if(alive)setAutoXlated(null);
      }finally{
        if(alive)setAutoTranslating(false);
      }
    })();
    return()=>{alive=false;};
  },[lang,r]);
  const doLk=()=>{if(!sess)return;const l=r.likes||[];onUpd({likes:lkd?l.filter(x=>x!==sess.id):[...l,sess.id]});};
  const doR=n=>{if(!sess)return;onUpd({ratings:{...(r.ratings||{}),[sess.id]:n}});};
  const doC=()=>{if(!sess||!cmt.trim())return;const c={id:gId(),userId:sess.id,userName:sess.username,text:cmt.trim(),createdAt:new Date().toISOString()};onUpd({comments:[...(r.comments||[]),c]});setCmt('');};
  const dC=cid=>onUpd({comments:(r.comments||[]).filter(c=>c.id!==cid)});
  return(<div style={{height:'100%',overflowY:'auto',color:C.tx}}>
    {showAds&&<AdBanner C={C} t={t} onUpgrade={onUpgrade}/>}
    <div style={{padding:'14px 18px 28px'}}>
      <div style={{display:'flex',gap:11,marginBottom:13}}>
        <div style={{width:84,height:84,borderRadius:10,overflow:'hidden',background:C.dim,flexShrink:0,border:`1px solid ${C.bd}`}}>
          {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}}><span style={{fontSize:28}}>{ME[r.meatType]||'🍽️'}</span></div>}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <h1 style={{fontFamily:FT,fontSize:17,margin:'0 0 2px',lineHeight:1.3,color:C.tx}}>{lang==='en'?(autoXlated?.title||r.titleEN||r.title):r.title}</h1>
          {lang!=='en'&&r.titleEN&&<div style={{color:C.mu,fontSize:11,marginBottom:3,fontStyle:'italic'}}>{r.titleEN}</div>}
          <div onClick={()=>onProf&&onProf(r.authorId)} style={{color:C.mu,fontSize:11,marginBottom:4,cursor:'pointer'}}>{t.by} <strong style={{color:C.bl}}>{r.authorName}</strong></div>
          {r.tags?.length>0&&<div style={{fontSize:11,color:C.pu,marginBottom:4}}>{r.tags.join(' ')}</div>}
          <div style={{display:'flex',gap:3,flexWrap:'wrap'}}><Tag c={C.am}>⏱{r.timeMinutes}{t.min}</Tag><Tag c={C.bl}>{t[r.meatType]||r.meatType}</Tag><Tag c={C.pu}>{t[r.flavor]||r.flavor}</Tag></div>
        </div>
      </div>
      <div style={{display:'flex',gap:6,marginBottom:12,flexWrap:'wrap',alignItems:'center'}}>
        <button onClick={doLk} style={{background:lkd?`${C.rd}22`:C.dim,color:lkd?C.rd:C.mu,border:`1px solid ${lkd?C.rd+'44':C.bd}`,borderRadius:7,padding:'5px 11px',cursor:sess?'pointer':'default',fontSize:13,fontFamily:FB,fontWeight:lkd?700:400}}>❤️ {r.likes?.length||0}</button>
        {ar&&<span style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px 10px',fontSize:13,fontWeight:700}}>★ {ar}</span>}
        <span style={{color:C.mu,fontSize:12}}>💬 {r.comments?.length||0}</span>
        {sess&&<button onClick={onFav} style={{marginLeft:'auto',background:isFv?`${C.am}22`:C.dim,color:isFv?C.am:C.mu,border:`1px solid ${isFv?C.am+'44':C.bd}`,borderRadius:7,padding:'4px 10px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{isFv?t.svd:t.svB}</button>}
        {sess?.isAdmin&&<button onClick={()=>{if(window.confirm(t.cP))onAdmDel();}} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>🗑</button>}
        {sess&&!sess.isAdmin&&<button onClick={()=>onReport&&onReport({type:'recipe',targetId:r.id,targetName:r.title})} style={{background:`${C.rd}12`,color:C.rd,border:`1px solid ${C.rd}22`,borderRadius:6,padding:'4px 8px',cursor:'pointer',fontSize:11,fontFamily:FB}} title="Zgłoś">🚩</button>}
      </div>
      <div style={{display:'flex',gap:6,marginBottom:6}}>
        <button onClick={onCook} style={{flex:1,background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>{t.cook}</button>
        <button onClick={onShop} style={{flex:1,background:inShop?`${C.gr}18`:`${C.pu}18`,color:inShop?C.gr:C.pu,border:`1px solid ${inShop?C.gr+'44':C.pu+'44'}`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>{inShop?t.shopAdded:t.shopAdd}</button>
        <button onClick={()=>printRecipe(r)} style={{background:`${C.mu}14`,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}} title={t.pdf}>🖨️</button>
      </div>
      <SvcSlider C={C} t={t} base={r.portions||3} svc={svc} onChange={setSvc}/>
      <MacCard C={C} r={r} t={t}/>
      {sess&&<div style={{marginBottom:12}}><Lb C={C} ch={`${t.rPu}${ur!=null?` — ${t.yR} ${ur}/10`:''}`}/>
        <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>{[1,2,3,4,5,6,7,8,9,10].map(n=><button key={n} onClick={()=>doR(n)} style={{width:27,height:27,borderRadius:6,border:'none',cursor:'pointer',fontSize:11,fontWeight:800,fontFamily:FB,background:ur>=n?C.am:C.dim,color:ur>=n?'#000':C.mu}}>{n}</button>)}</div>
      </div>}
      {sess?(<><Dv C={C}/>
        <div style={{display:'flex',gap:5,marginBottom:10}}>
          <button onClick={()=>{logToDaily(r,sc);setLogged(true);setTimeout(()=>setLogged(false),2000);}} style={{flex:1,background:logged?`${C.gr}18`:`${C.am}18`,color:logged?C.gr:C.am,border:`1px solid ${logged?C.gr+'44':C.am+'44'}`,borderRadius:7,padding:'6px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{logged?'✓ Dodano':t.logNut}</button>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 7px'}}>{t.ing}</h3>
          {lang==='en'&&autoTranslating&&<span style={{fontSize:10,color:C.mu}}>translating...</span>}
        </div>
        <ul style={{margin:'0 0 12px',padding:'0 0 0 16px'}}>{((autoXlated?.ingredients)||r.ingredients||[]).map((ig,i)=>{const raw=(ig.amount||0)*sc;const disp=typeof raw==='number'?(sc!==1?raw.toFixed((ig.amount||0)<10?1:0):raw):raw;return<li key={i} style={{fontSize:13,marginBottom:4,lineHeight:1.5,color:C.tx}}><strong style={{color:C.am}}>{disp} {unitLabel(ig.unit,lang)}</strong> {ig.name}</li>;})}</ul>
        <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 7px'}}>{t.stp}</h3>
        <ol style={{margin:'0 0 12px',padding:'0 0 0 19px'}}>{((autoXlated?.steps)||r.steps||[]).map((s,i)=><li key={i} style={{fontSize:13,marginBottom:8,lineHeight:1.7,color:C.tx}}>{s}</li>)}</ol>
        {showAds&&<div style={{background:C.dim,border:`1px dashed ${C.bd}`,borderRadius:8,padding:'14px',textAlign:'center',marginBottom:12}}><span style={{color:C.mu,fontSize:11}}>[ Reklama pod składnikami ]</span></div>}
      </>):<div style={{background:`${C.am}10`,border:`1px solid ${C.am}33`,borderRadius:9,padding:'13px',textAlign:'center',marginBottom:12,color:C.am,fontSize:13,fontWeight:600}}>{t.lSee}</div>}
      <Dv C={C}/>
      <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 9px'}}>💬 {r.comments?.length||0}</h3>
      {(r.comments||[]).map(c=><div key={c.id} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',marginBottom:6}}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
          <span style={{color:C.am,fontWeight:600,fontSize:12}}>👤 {c.userName}</span>
          <div style={{display:'flex',gap:5,alignItems:'center'}}>
            <span style={{color:C.mu,fontSize:10}}>{new Date(c.createdAt).toLocaleDateString()}</span>
            {sess&&(c.userId===sess.id||sess.isAdmin)&&<button onClick={()=>dC(c.id)} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:12,padding:0}}>✕</button>}
          </div>
        </div>
        <div style={{fontSize:13,lineHeight:1.6,color:C.tx}}>{c.text}</div>
      </div>)}
      {sess?<div style={{display:'flex',gap:6,marginTop:3}}>
        <input value={cmt} onChange={e=>setCmt(e.target.value)} onKeyDown={e=>e.key==='Enter'&&doC()} placeholder={t.addC} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'7px 10px',fontSize:13,fontFamily:FB,outline:'none'}}/>
        <button onClick={doC} disabled={!cmt.trim()} style={{background:cmt.trim()?C.am:C.dim,color:cmt.trim()?'#000':C.mu,border:'none',borderRadius:8,padding:'7px 13px',cursor:cmt.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{t.snd}</button>
      </div>:<div style={{color:C.mu,fontSize:12,textAlign:'center',padding:'7px 0'}}>{t.lInt}</div>}
      {/* Similar recipes section */}
      {pub&&pub.length>1&&(()=>{
        const similar=(pub||[]).filter(x=>x.id!==r.id&&(x.meatType===r.meatType||(x.tags||[]).some(tg=>(r.tags||[]).includes(tg))));
        const visible=similar.slice(0,6);
        const blurred=similar.slice(6,12);
        if(visible.length===0&&blurred.length===0)return null;
        return(<div style={{marginTop:20}}>
          <Dv C={C}/>
          <h3 style={{fontFamily:FT,fontSize:14,color:C.am,margin:'0 0 12px'}}>Podobne przepisy społeczności 👨‍🍳</h3>
          <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:8,marginBottom:10}}>
            {visible.map(sr=>(
              <div key={sr.id} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:10,overflow:'hidden',cursor:'pointer'}} onClick={()=>{}}>
                <div style={{height:80,background:C.card,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                  {sr.photo?<img src={sr.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:28}}>{ME[sr.meatType]||'🍽️'}</span>}
                </div>
                <div style={{padding:'6px 8px'}}>
                  <div style={{fontWeight:600,fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',lineHeight:1.3}}>{sr.title}</div>
                  <Tag c={C.am} sm>⏱{sr.timeMinutes}{t.min}</Tag>
                </div>
              </div>
            ))}
          </div>
          {blurred.length>0&&(
            <div style={{position:'relative'}}>
              <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:8,filter:'blur(4px)',opacity:0.5,pointerEvents:'none'}}>
                {blurred.map(sr=>(
                  <div key={sr.id} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:10,overflow:'hidden'}}>
                    <div style={{height:80,background:C.card,display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
                      {sr.photo?<img src={sr.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:28}}>{ME[sr.meatType]||'🍽️'}</span>}
                    </div>
                    <div style={{padding:'6px 8px'}}>
                      <div style={{fontWeight:600,fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',lineHeight:1.3}}>{sr.title}</div>
                      <Tag c={C.am} sm>⏱{sr.timeMinutes}{t.min}</Tag>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8}}>
                <div style={{color:C.tx,fontWeight:700,fontSize:13,textAlign:'center',textShadow:'0 2px 8px rgba(0,0,0,0.8)'}}>🔒 Sprawdź więcej z Basic+</div>
                <button onClick={onUpgrade} style={{background:C.am,color:'#000',border:'none',borderRadius:8,padding:'7px 18px',cursor:'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>Odblokuj</button>
              </div>
            </div>
          )}
        </div>);
      })()}
    </div>
  </div>);
}

/* ── AUTH MODAL ─────────────────────────────────────────────── */
const PENDING_SIGNUP_KEY='kai_pending_signup_verify';
const LOGOUT_ON_RELOAD_KEY='kai_logout_on_reload';
const RESEND_COOLDOWN_MS=60000;
const getPendingSignup=()=>{
  try{
    const raw=localStorage.getItem(PENDING_SIGNUP_KEY);
    if(!raw)return null;
    const parsed=JSON.parse(raw);
    const email=String(parsed?.email||'').trim().toLowerCase();
    if(!email)return null;
    const resendAt=Math.max(0,Number(parsed?.resendAt||0));
    return {email,resendAt};
  }catch{
    return null;
  }
};
const setPendingSignup=(email,resendAt=0)=>{
  try{localStorage.setItem(PENDING_SIGNUP_KEY,JSON.stringify({email,ts:Date.now(),resendAt:Number(resendAt)||0}));}catch{}
};
const clearPendingSignup=()=>{
  try{localStorage.removeItem(PENDING_SIGNUP_KEY);}catch{}
};

function AuthMdl({C,t,mode,onSw,onCl,onLg}){
  const isPL=t.loginBtn==='Zaloguj';
  const [step,setStep]=useState('form');const [un,setUn]=useState('');const [em,setEm]=useState('');const [pw,setPw]=useState('');const [pw2,setPw2]=useState('');const [otp,setOtp]=useState('');const [nl,setNl]=useState(true);
  const [remember,setRemember]=useState(true);
  const [err,setErr]=useState('');const [inf,setInf]=useState('');const [busy,setBusy]=useState(false);const [pend,setPend]=useState(null);
  const [resendAt,setResendAt]=useState(0);
  const [nowTs,setNowTs]=useState(Date.now());
  useEffect(()=>{
    if(mode==='login'){
      clearPendingSignup();
      setPend(null);
      setResendAt(0);
      setOtp('');
      setInf('');
      setErr('');
      setStep('form');
      return;
    }
    const saved=getPendingSignup();
    if(saved&&mode==='register'){
      setPend(saved);
      setResendAt(Number(saved.resendAt||0));
      setStep('verify');
      setInf(t.ok);
      setEm(saved.email);
      return;
    }
    setResendAt(0);
    setStep('form');
  },[mode,t.ok]);
  useEffect(()=>{
    if(step!=='verify')return;
    const id=setInterval(()=>setNowTs(Date.now()),500);
    return()=>clearInterval(id);
  },[step]);
  const resendLeftSec=Math.max(0,Math.ceil((resendAt-nowTs)/1000));
  const canResend=resendLeftSec===0;
  const submit=async()=>{
    setErr('');setInf('');if(busy)return;
    if(mode==='login'&&(!em.trim()||!pw.trim())){setErr(t.fReq);return;}
    if(mode==='register'&&(!un.trim()||!em.trim()||!pw.trim()||!pw2.trim())){setErr(t.fReq);return;}
    if(mode==='register'&&pw!==pw2){setErr(t.pwdMM);return;}
    if(mode==='register'&&pw.length<4){setErr(t.pwdSh);return;}
    setBusy(true);
    try{
      if(mode==='login'){
        const loginId=em.trim();
        await signIn(loginId.includes('@')?loginId.toLowerCase():loginId,pw);
        const current=await getCurrentUser();
        if(!current){
          const stillSess=await getSession();
          setErr(stillSess ? (t.loginProfileMissing||t.loginErr) : t.loginErr);
          setBusy(false);
          return;
        }
        if(current.isBanned){setErr('🚫 '+t.bnd);setBusy(false);return;}
        clearPendingSignup();
        onLg(current,{remember});
      }else{
        const email=em.trim().toLowerCase();
        const res=await signUp(email,un.trim(),pw,nl);
        if(res?.session){
          const current=await getCurrentUser();
          if(current){clearPendingSignup();onLg(current,{remember});setBusy(false);return;}
        }
        setPend({email});
        setPendingSignup(email);
        setStep('verify');
        setInf(t.ok);
      }
    }catch(e){
      const msg=String(e?.message||'');
      const lower=msg.toLowerCase();
      if(mode==='login'){
        if(msg==='login_not_found'||lower.includes('login_not_found')){
          setErr(`⚠️ ${t.loginNotFoundNick||t.loginErr}`);
        }else{
        const code=String(e?.code||e?.cause?.code||'').trim();
        const status=Number(e?.status||e?.cause?.status||0)||null;
        const name=String(e?.name||'').trim();
        const authType=String(e?.__isAuthError||'').trim();
        const suffix=[
          code?`code=${code}`:'',
          status?`status=${status}`:'',
          name?`name=${name}`:'',
          authType?`auth=${authType}`:'',
        ].filter(Boolean).join(', ');
        setErr(`⚠️ ${msg||t.loginErr}${suffix?` (${suffix})`:''}`);
        }
      }
      else if(lower.includes('already')||lower.includes('exists')||lower.includes('email_exists'))setErr(t.emailExists);
      else if(lower.includes('email signups are disabled')||lower.includes('email logins are disabled'))setErr(`⚠️ ${t.authEmailDisabled||'Email auth is disabled in Supabase.'}`);
      else if(lower.includes('invalid api key')||lower.includes('jwt')||lower.includes('unauthorized'))setErr(`⚠️ ${t.authCfgErr||'Invalid SUPABASE URL/ANON KEY configuration.'}`);
      else if(lower.includes('network')||lower.includes('fetch'))setErr(`⚠️ ${t.authNetworkErr||'No connection to Supabase.'}`);
      else setErr(`⚠️ ${msg||t.authSignupErr||'Registration failed.'}`);
    }
    setBusy(false);
  };
  const verify=async()=>{
    setErr('');if(busy)return;if(!otp.trim()){setErr(t.fReq);return;}
    setBusy(true);
    try{
      await verifyOtp(pend.email,otp.trim());
      const current=await getCurrentUser();
      if(!current){setErr(t.otpErr);setBusy(false);return;}
      clearPendingSignup();
      onLg(current,{remember});
    }catch{
      setErr(t.otpErr);
    }
    setBusy(false);
  };
  const resend=async()=>{
    if(!pend?.email){setErr(t.fReq);return;}
    if(!canResend){setErr(`⚠️ ${t.resendWait?t.resendWait(resendLeftSec):`Wait ${resendLeftSec}s before resend.`}`);return;}
    setBusy(true);setErr('');setInf('');
    try{
      await resendOtp(String(pend.email||'').trim().toLowerCase());
      const nextResendAt=Date.now()+RESEND_COOLDOWN_MS;
      setResendAt(nextResendAt);
      setPendingSignup(pend.email,nextResendAt);
      setInf(t.otpResent||t.ok);
    }catch(e){
      const msg=String(e?.message||'').trim();
      setErr(`⚠️ ${msg||t.authResendErr||'Could not resend activation code.'}`);
    }
    setBusy(false);
  };
  if(step==='verify')return(<Mdl C={C} o={onCl} ti={t.otpT}><div style={{padding:18}}>
    <div style={{color:C.mu,fontSize:13,marginBottom:13,lineHeight:1.6}}>{t.otpSent}<strong style={{color:C.tx}}>{pend?.email}</strong></div>
    <Ip C={C} v={otp} o={e=>setOtp(e.target.value)} p={t.otpL} s={{textAlign:'center',fontSize:20,letterSpacing:'0.3em',marginBottom:10}}/>
    {err&&<div style={{color:C.rd,fontSize:12,marginBottom:9,padding:'5px 9px',background:`${C.rd}15`,borderRadius:6}}>{err}</div>}
    {inf&&<div style={{color:C.gr,fontSize:12,marginBottom:9,padding:'5px 9px',background:`${C.gr}15`,borderRadius:6}}>{inf}</div>}
    <Btn C={C} ch={busy?'...':t.verify} o={verify} d={busy} s={{width:'100%',marginBottom:8}}/>
    <Btn C={C} ch={canResend?t.resend:(t.resendIn?t.resendIn(resendLeftSec):`${t.resend} (${resendLeftSec}s)`)} o={resend} d={busy||!canResend} bg={C.dim} fg={C.mu} s={{width:'100%'}}/>
  </div></Mdl>);
  return(<Mdl C={C} o={onCl} ti={mode==='login'?t.login:t.reg}><div style={{padding:18,display:'flex',flexDirection:'column',gap:9}}>
    {mode==='login'
      ?<Ip C={C} v={em} o={e=>setEm(e.target.value)} p={t.email} t="email"/>
      :<Ip C={C} v={un} o={e=>setUn(e.target.value)} p={t.uname}/>}
    {mode==='register'&&<Ip C={C} v={em} o={e=>setEm(e.target.value)} p={t.email} t="email"/>}
    <Ip C={C} v={pw} o={e=>setPw(e.target.value)} p={t.pwd} t="password"/>
    {mode==='register'&&<Ip C={C} v={pw2} o={e=>setPw2(e.target.value)} p={t.pwd2} t="password"/>}
    {mode==='register'&&<label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',padding:'8px 10px',background:nl?`${C.bl}15`:C.dim,borderRadius:8,border:`1px solid ${nl?C.bl+'44':C.bd}`}}>
      <input type="checkbox" checked={nl} onChange={e=>setNl(e.target.checked)} style={{accentColor:C.bl,width:16,height:16}}/>
      <span style={{color:C.tx,fontSize:13}}>{isPL?'Dołączam do Klubu KuchniAI — chcę dostawać inspiracje, poradniki i bonusy dla użytkowników.':'I want to join the KuchniAI Club — send me inspiration, guides, and member bonuses.'}</span>
    </label>}
    {mode==='register'&&<div style={{color:C.mu,fontSize:11,lineHeight:1.5,marginTop:-4}}>{isPL?'Możesz zrezygnować w każdej chwili jednym kliknięciem w profilu.':'You can unsubscribe anytime with one click in your profile.'}</div>}
    {mode==='login'&&<label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',padding:'8px 10px',background:remember?`${C.gr}12`:C.dim,borderRadius:8,border:`1px solid ${remember?C.gr+'33':C.bd}`}}>
      <input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)} style={{accentColor:C.gr,width:16,height:16}}/>
      <span style={{color:C.tx,fontSize:13}}>{t.stayLoggedIn||'Stay logged in'}</span>
    </label>}
    {err&&<div style={{color:C.rd,fontSize:12,padding:'5px 9px',background:`${C.rd}15`,borderRadius:6}}>{err}</div>}
    {mode==='register'&&<div style={{color:C.mu,fontSize:11,lineHeight:1.5}}>{t.fAdm}</div>}
    <Btn C={C} ch={busy?(mode==='register'?t.sending:'...'):(mode==='login'?t.loginBtn:t.regBtn)} o={submit} d={busy} s={{width:'100%'}}/>
    <button onClick={()=>{onSw(mode==='login'?'register':'login');setErr('');}} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:12,fontFamily:FB,textDecoration:'underline'}}>{mode==='login'?t.toReg:t.toLogin}</button>
  </div></Mdl>);
}

/* ── ONBOARDING MODAL ───────────────────────────────────────── */
function OnboardingMdl({C,t,lang,sess,onClose,onShowShop}){
  const [step,setStep]=useState(0);
  const tier=getTier(sess);
  const isProTier=tier==='pro';
  const superUnlock=!!sess?.isAdmin||tier==='family';
  const tl=tierOf(tier,TIERS);
  const steps=[
    {icon:'👋',title:lang==='pl'?`Witaj, ${sess?.username}!`:`Welcome, ${sess?.username}!`,body:lang==='pl'?`Twój aktualny plan: ${TIERS[tier]?.label}. Masz ${tl.aiDay} generowań AI dziennie${tl.ads?' i wyświetlamy reklamy':' bez reklam'}.`:`Your current plan: ${TIERS[tier]?.label}. You have ${tl.aiDay} AI generations per day${tl.ads?' and see ads':' without ads'}.`},
    {icon:'✨',title:lang==='pl'?'Co możesz zrobić?':'What can you do?',body:lang==='pl'?`• Generuj przepisy przez AI\n• Korzystaj z tygodniowego planera${!tl.planner?' (od Newsletter wzwyż)':''}\n• Zbieraj odznaki i buduj streak gotowania\n• Dziel się przepisami ze społecznością`:`• Generate recipes with AI\n• Use the weekly planner${!tl.planner?' (Newsletter+ only)':''}\n• Collect badges and build cooking streak\n• Share recipes with the community`},
    {icon:'🛒',title:lang==='pl'?'Odkryj Sklep z Perkami':'Discover the Perk Shop',body:lang==='pl'?"Kup jednorazowe perki — nowe avatary, efekty nicku, tematy aplikacji i sloty badge'y. Ceny już od 3 zł!":'Buy one-time perks — new avatars, username effects, app themes, and badge slots. Starting from just 3 PLN!'},
  ];
  const cur=steps[step];
  return(<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.8)',zIndex:3000,display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
    <div style={{background:C.card,borderRadius:16,padding:'28px 28px 20px',maxWidth:400,width:'100%',border:`1px solid ${C.bd}`,boxShadow:'0 20px 60px rgba(0,0,0,0.5)'}}>
      <div style={{textAlign:'center',marginBottom:16}}>
        <div style={{fontSize:52,marginBottom:8}}>{cur.icon}</div>
        <div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:20,fontWeight:700,color:C.tx,marginBottom:10}}>{cur.title}</div>
        <div style={{fontSize:13,color:C.mu,lineHeight:1.7,whiteSpace:'pre-line'}}>{cur.body}</div>
      </div>
      <div style={{display:'flex',justifyContent:'center',gap:6,marginBottom:18}}>
        {steps.map((_,i)=><div key={i} style={{width:7,height:7,borderRadius:'50%',background:i===step?C.am:C.bd,transition:'background .2s'}}/>)}
      </div>
      <div style={{display:'flex',gap:8}}>
        {step>0&&<button onClick={()=>setStep(s=>s-1)} style={{flex:1,background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:9,padding:'9px',cursor:'pointer',fontFamily:FB,fontSize:13}}>← Wróć</button>}
        {step<steps.length-1
          ?<button onClick={()=>setStep(s=>s+1)} style={{flex:2,background:C.am,color:'#000',border:'none',borderRadius:9,padding:'9px',cursor:'pointer',fontWeight:700,fontFamily:FB,fontSize:13}}>Dalej →</button>
          :<><button onClick={()=>{setOnboarded();onShowShop&&onShowShop();onClose();}} style={{flex:2,background:C.am,color:'#000',border:'none',borderRadius:9,padding:'9px',cursor:'pointer',fontWeight:700,fontFamily:FB,fontSize:13}}>🛒 Sprawdź sklep</button>
            <button onClick={()=>{setOnboarded();onClose();}} style={{flex:1,background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:9,padding:'9px',cursor:'pointer',fontFamily:FB,fontSize:13}}>Pomijam</button></>}
      </div>
    </div>
  </div>);
}

/* ── REPORT MODAL ────────────────────────────────────────────── */
function ReportMdl({C,t,lang,type,targetId,targetName,reporterSess,onClose}){
  const [reason,setReason]=useState('');const [sent,setSent]=useState(false);const [err,setErr]=useState('');const [busy,setBusy]=useState(false);
  const types={recipe:lang==='pl'?'Przepis':'Recipe',comment:lang==='pl'?'Komentarz':'Comment',user:lang==='pl'?'Użytkownik':'User',bug:lang==='pl'?'Błąd':'Bug'};
  const reasons=lang==='pl'?['Nieodpowiednia treść','Spam','Naruszenie praw autorskich','Błąd w przepisie','Inne']:['Inappropriate content','Spam','Copyright violation','Recipe error','Other'];
  const send=async()=>{
    if(!reason||busy)return;
    setBusy(true);setErr('');
    const payload={type,targetId,targetName,reason,reporterId:reporterSess?.id,reporterName:reporterSess?.username};
    try{
      const ok=await createReport(payload);
      if(!ok){
        const r={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
        saveReportsLocal([r,...getReportsLocal()]);
      }
    }catch{
      const r={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
      saveReportsLocal([r,...getReportsLocal()]);
      setErr(lang==='pl'?'Brak połączenia - zapisano lokalnie i wyślemy po odzyskaniu dostępu.':'Offline mode - saved locally and will sync when available.');
    }
    setBusy(false);setSent(true);
  };
  if(sent)return(<Mdl C={C} o={onClose} ti="✓ Zgłoszono" mW={340}><div style={{padding:'18px 20px',textAlign:'center'}}>
    <div style={{fontSize:40,marginBottom:8}}>✅</div>
    <div style={{fontSize:14,color:C.tx,marginBottom:4}}>{lang==='pl'?'Zgłoszenie wysłane!':'Report sent!'}</div>
    <div style={{fontSize:12,color:C.mu}}>{lang==='pl'?'Rozpatrzymy je jak najszybciej.':'We will review it as soon as possible.'}</div>
    <button onClick={onClose} style={{marginTop:14,background:C.am,color:'#000',border:'none',borderRadius:8,padding:'8px 20px',cursor:'pointer',fontWeight:700,fontFamily:FB}}>OK</button>
  </div></Mdl>);
  return(<Mdl C={C} o={onClose} ti={`🚩 ${lang==='pl'?'Zgłoś':'Report'}: ${types[type]||type}`} mW={360}><div style={{padding:'14px 16px'}}>
    <div style={{background:C.dim,borderRadius:7,padding:'7px 10px',marginBottom:12,fontSize:12,color:C.mu}}>«{targetName||targetId}»</div>
    <div style={{fontSize:11,color:C.mu,marginBottom:7}}>{lang==='pl'?'Powód zgłoszenia:':'Reason:'}</div>
    <div style={{display:'flex',flexDirection:'column',gap:5,marginBottom:14}}>
      {reasons.map(r=><button key={r} onClick={()=>setReason(r)} style={{background:reason===r?`${C.am}22`:C.dim,color:reason===r?C.am:C.tx,border:`1px solid ${reason===r?C.am+'44':C.bd}`,borderRadius:7,padding:'7px 12px',cursor:'pointer',fontSize:12,textAlign:'left',fontFamily:FB}}>{r}</button>)}
    </div>
    {!!err&&<div style={{fontSize:11,color:C.mu,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 8px',marginBottom:10}}>{err}</div>}
    <button disabled={!reason||busy} onClick={send} style={{width:'100%',background:reason&&!busy?C.rd:C.dim,color:reason&&!busy?'#fff':C.mu,border:'none',borderRadius:8,padding:'9px',cursor:reason&&!busy?'pointer':'default',fontWeight:700,fontSize:13,fontFamily:FB}}>🚩 {busy?(lang==='pl'?'Wysyłanie...':'Sending...'):(lang==='pl'?'Wyślij zgłoszenie':'Send report')}</button>
  </div></Mdl>);
}

/* ── DRAGGABLE FAB ───────────────────────────────────────────── */
function FABBtn({C,t,onClick}){
  const sz=54,mg=20;
  // pozycja startowa: lewy środek ekranu
  const [pos,setPos]=useState(()=>({x:mg,y:Math.round(window.innerHeight/2)-Math.round(sz/2)}));
  const [dragging,setDragging]=useState(false);
  const start=useRef(null);const moved=useRef(false);

  // przyciąga do najbliższej krawędzi po puszczeniu
  const snapToEdge=(x,y)=>{
    const W=window.innerWidth,H=window.innerHeight;
    const d=[x,W-x-sz,y,H-y-sz];
    const m=Math.min(...d);
    if(m===d[0])return{x:mg,y:Math.max(mg,Math.min(H-sz-mg,y))};
    if(m===d[1])return{x:W-sz-mg,y:Math.max(mg,Math.min(H-sz-mg,y))};
    if(m===d[2])return{x:Math.max(mg,Math.min(W-sz-mg,x)),y:mg};
    return{x:Math.max(mg,Math.min(W-sz-mg,x)),y:H-sz-mg};
  };

  useEffect(()=>{
    const onMove=e=>{
      if(!start.current)return;
      moved.current=true;
      const cx=e.touches?e.touches[0].clientX:e.clientX;
      const cy=e.touches?e.touches[0].clientY:e.clientY;
      setPos({
        x:Math.max(0,Math.min(window.innerWidth-sz,start.current.ix+cx-start.current.sx)),
        y:Math.max(0,Math.min(window.innerHeight-sz,start.current.iy+cy-start.current.sy)),
      });
    };
    const onUp=()=>{
      // klik tylko gdy FAB był źródłem mousedown (start.current ustawione)
      if(start.current){
        if(!moved.current)onClick&&onClick();
        else setPos(p=>snapToEdge(p.x,p.y));
      }
      setDragging(false);
      start.current=null;
    };
    window.addEventListener('mousemove',onMove);
    window.addEventListener('mouseup',onUp);
    window.addEventListener('touchmove',onMove,{passive:true});
    window.addEventListener('touchend',onUp);
    return()=>{
      window.removeEventListener('mousemove',onMove);
      window.removeEventListener('mouseup',onUp);
      window.removeEventListener('touchmove',onMove);
      window.removeEventListener('touchend',onUp);
    };
  },[]);// puste deps — onUp odczytuje start.current przez domknięcie

  const onDown=e=>{
    const cx=e.touches?e.touches[0].clientX:e.clientX;
    const cy=e.touches?e.touches[0].clientY:e.clientY;
    moved.current=false;
    start.current={sx:cx,sy:cy,ix:pos.x,iy:pos.y};
    setDragging(true);
  };

  return(
    <div onMouseDown={onDown} onTouchStart={onDown}
      data-testid="e2e-fab-add"
      style={{position:'fixed',left:pos.x,top:pos.y,zIndex:999,
        background:C.am,color:'#000',borderRadius:'50%',width:sz,height:sz,
        display:'flex',alignItems:'center',justifyContent:'center',fontSize:26,
        cursor:dragging?'grabbing':'grab',boxShadow:'0 4px 24px rgba(0,0,0,0.45)',
        userSelect:'none',fontWeight:700,border:`3px solid ${C.card}`,
        transition:dragging?'none':'left 0.3s cubic-bezier(.25,.8,.25,1),top 0.3s cubic-bezier(.25,.8,.25,1)',
      }} title={t.add}>+</div>
  );
}

/* ── ADD CHOICE ─────────────────────────────────────────────── */
const ADD_CATEGORIES_BY_LANG={
  pl:[
    {icon:'🥩',label:'Mięsne'},
    {icon:'🥗',label:'Wege / Wegańskie'},
    {icon:'🫕',label:'Z piekarnika'},
    {icon:'💨',label:'Airfryer'},
    {icon:'🍲',label:'Zupy / Jednogarnkowe'},
    {icon:'🍳',label:'Śniadania'},
    {icon:'🍰',label:'Desery'},
    {icon:'⚡',label:'Szybkie (< 30 min)'},
    {icon:'💪',label:'Fit / Healthy'},
    {icon:'✏️',label:'Inne'},
  ],
  en:[
    {icon:'🥩',label:'Meat'},
    {icon:'🥗',label:'Veggie / Vegan'},
    {icon:'🫕',label:'Oven-baked'},
    {icon:'💨',label:'Air fryer'},
    {icon:'🍲',label:'Soups / One-pot'},
    {icon:'🍳',label:'Breakfast'},
    {icon:'🍰',label:'Desserts'},
    {icon:'⚡',label:'Quick (< 30 min)'},
    {icon:'💪',label:'Fit / Healthy'},
    {icon:'✏️',label:'Other'},
  ],
};
function AddChoiceMdl({C,t,lang,onAI,onM,onCl}){
  const [selCat,setSelCat]=useState(null);
  const addCategories=ADD_CATEGORIES_BY_LANG[lang]||ADD_CATEGORIES_BY_LANG.pl;
  const addHeader=lang==='pl'?'Na co masz dziś ochotę? 🍽️':'What are you in the mood for today? 🍽️';
  const addSub=lang==='pl'?'Wybierz kategorię, a formularz dopasuje się automatycznie':'Choose a category and the form will auto-adjust';
  const addGen=lang==='pl'?'Generuj z AI 🤖':'Generate with AI 🤖';
  const addManual=lang==='pl'?'Dodaj ręcznie ✏️':'Add manually ✏️';
  const openAIFromChoice=()=>{
    onAI(selCat);
  };
  return(<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:3000,padding:'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))'}} onClick={e=>{if(e.target===e.currentTarget)onCl();}}>
    <div style={{background:C.card,borderRadius:14,width:'100%',maxWidth:480,border:`1px solid ${C.bd}`,overflow:'hidden',boxShadow:'0 24px 60px rgba(0,0,0,0.5)',maxHeight:'92vh',display:'flex',flexDirection:'column'}}>
      <div style={{padding:'20px 20px 10px',flexShrink:0}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:6}}>
          <div>
            <div style={{fontFamily:FT,fontSize:18,color:C.am,marginBottom:4}}>{addHeader}</div>
            <div style={{fontSize:12,color:C.mu,lineHeight:1.5}}>{addSub}</div>
          </div>
          <button onClick={onCl} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:20,lineHeight:1,flexShrink:0,marginLeft:10,minWidth:40,minHeight:40}}>✕</button>
        </div>
      </div>
      <div style={{overflowY:'auto',flex:1,padding:'0 20px 10px'}}>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(140px, 1fr))',gap:8,marginBottom:14}}>
          {addCategories.map(cat=>{
            const active=selCat===cat.label;
            return(<button key={cat.label} onClick={()=>setSelCat(active?null:cat.label)}
              style={{background:active?`${C.am}22`:C.card,border:`1px solid ${active?C.am+'88':C.bd}`,borderRadius:12,padding:'18px 12px',cursor:'pointer',display:'flex',flexDirection:'column',alignItems:'center',gap:6,transition:'all .15s',boxShadow:active?`0 0 0 2px ${C.am}55`:'none'}}
              onMouseEnter={e=>{if(!active)e.currentTarget.style.background=C.hov;}}
              onMouseLeave={e=>{if(!active)e.currentTarget.style.background=C.card;}}>
              <span style={{fontSize:32}}>{cat.icon}</span>
              <span style={{fontSize:12,fontWeight:600,color:active?C.am:C.tx,textAlign:'center',lineHeight:1.3}}>{cat.label}</span>
            </button>);
          })}
        </div>
      </div>
      <div style={{padding:'12px 20px 20px',borderTop:`1px solid ${C.bd}`,flexShrink:0,display:'flex',gap:10}}>
        <button onClick={openAIFromChoice} style={{flex:1,background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:10,padding:'12px',cursor:'pointer',fontSize:13,fontFamily:FB,fontWeight:600}}>{addGen}</button>
        <button onClick={()=>onM(selCat)} style={{flex:1,background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:10,padding:'12px',cursor:'pointer',fontSize:13,fontFamily:FB,fontWeight:600}}>{addManual}</button>
      </div>
    </div>
  </div>);
}

/* ── MANUAL MODAL ───────────────────────────────────────────── */
function ManMdl({C,t,lang,onCl,onSv,category}){
  const manDraft=()=>{try{return JSON.parse(sessionStorage.getItem('kai_man_draft')||'null');}catch{return null;}};
  const d0=manDraft()||{};
  const [ti,setTi]=useState(d0.ti||'');const [mt,setMt]=useState(d0.mt||'chicken');const [fl,setFl]=useState(d0.fl||'mixed');const [tm,setTm]=useState(d0.tm||30);const [po,setPo]=useState(d0.po||3);const [ca,setCa]=useState(d0.ca||'');const [pr,setPr]=useState(d0.pr||'');const [cr,setCr]=useState(d0.cr||'');const [ft,setFt]=useState(d0.ft||'');const [ph,setPh]=useState(d0.ph||null);const [tags,setTags]=useState(d0.tags||[]);const [ctg,setCtg]=useState('');const [ings,setIngs]=useState(d0.ings||[{name:'',amount:'',unit:'g'}]);const [stps,setStps]=useState(d0.stps||['']);const [err,setErr]=useState('');
  const fRef=useRef();const IG=ING[lang]||ING.pl;
  const cat = (category||'').toLowerCase();
  const hideMacros = /zup|śniad|deser|fit|healthy|szybkie/.test(cat);
  const lockMeat = /wege|wega/.test(cat);
  useEffect(()=>{sessionStorage.setItem('kai_man_draft',JSON.stringify({ti,mt,fl,tm,po,ca,pr,cr,ft,ph,tags,ings,stps}));},[ti,mt,fl,tm,po,ca,pr,cr,ft,ph,tags,ings,stps]);
  const togT=tag=>setTags(ts=>ts.includes(tag)?ts.filter(x=>x!==tag):[...ts,tag]);
  const addCT=()=>{const v=ctg.trim();if(v){const tg=v.startsWith('#')?v:'#'+v;if(!tags.includes(tg))setTags(ts=>[...ts,tg]);setCtg('');}};
  const pickI=nm=>{if(!ings.some(i=>i.name===nm))setIngs(ii=>[...ii,{name:nm,amount:'',unit:'g'}]);};
  const updI=(idx,f,v)=>setIngs(ii=>ii.map((i,n)=>n===idx?{...i,[f]:v}:i));const delI=idx=>setIngs(ii=>ii.filter((_,n)=>n!==idx));
  const updS=(idx,v)=>setStps(ss=>ss.map((s,n)=>n===idx?v:s));const delS=idx=>setStps(ss=>ss.filter((_,n)=>n!==idx));
  useEffect(()=>{setTags([]);},[lang]);
  const save=async()=>{setErr('');if(!ti.trim()){setErr(t.fReq);return;}const is=ings.filter(i=>i.name.trim()&&i.amount);const ss=stps.filter(s=>s.trim());if(!is.length){setErr(t.fReq);return;}const titlePL=ti.trim();const titleEN=await myMemoryTranslate(titlePL,'pl','en');sessionStorage.removeItem('kai_man_draft');onSv({title:titlePL,titleEN,meatType:lockMeat?'tofu':mt,flavor:fl,timeMinutes:+tm,portions:+po,calories:hideMacros?null:(+ca||null),protein:hideMacros?null:(+pr||null),carbs:hideMacros?null:(+cr||null),fat:hideMacros?null:(+ft||null),photo:ph,tags,ingredients:is.map(i=>({name:i.name.trim(),amount:+i.amount,unit:i.unit})),steps:ss});};
  const sst={background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',fontSize:13,fontFamily:FB,cursor:'pointer'};
  return(<Mdl C={C} o={onCl} ti={t.mnT} mW={540}><div style={{padding:'14px 16px',display:'flex',flexDirection:'column',gap:9}}>
    {category&&<div style={{background:`${C.am}15`,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px 10px',fontSize:11,color:C.am,fontWeight:600}}>📂 {category}</div>}
    <Ip C={C} v={ti} o={e=>setTi(e.target.value)} p={lang==='en'?'Title':'Tytuł PL'}/>
    <div style={{display:'flex',gap:7}}><select value={lockMeat?'tofu':mt} onChange={e=>setMt(e.target.value)} disabled={lockMeat} style={{...sst,flex:1,opacity:lockMeat?0.65:1}}>{['chicken','beef','pork','fish','shrimp','eggs','tofu','other'].map(m=><option key={m} value={m}>{t[m]}</option>)}</select><select value={fl} onChange={e=>setFl(e.target.value)} style={{...sst,flex:1}}>{['spicy','sweet','savory','mixed'].map(f=><option key={f} value={f}>{t[f]}</option>)}</select></div>
    <div style={{display:'flex',gap:7}}>{[[tm,setTm,t.mTi],[po,setPo,t.mPo]].map(([v,sv,lb])=><div key={lb} style={{flex:1}}><div style={{color:C.mu,fontSize:11,marginBottom:3}}>{lb}</div><input type="number" value={v} onChange={e=>sv(e.target.value)} style={{...sst,width:'100%',boxSizing:'border-box'}}/></div>)}</div>
    {!hideMacros&&<div style={{display:'flex',gap:6}}>{[[ca,setCa,t.mCa],[pr,setPr,t.mPr],[cr,setCr,t.mCr],[ft,setFt,t.mFt]].map(([v,sv,lb])=><input key={lb} value={v} onChange={e=>sv(e.target.value)} placeholder={lb} type="number" style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 7px',fontSize:11,fontFamily:FB,minWidth:0,boxSizing:'border-box'}}/>)}</div>}
    <div style={{display:'flex',gap:8,alignItems:'center'}}>
      <button onClick={()=>fRef.current.click()} style={{background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 11px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{ph?(lang==='en'?'📷 Change':'📷 Zmień'):(lang==='en'?'📷 Photo':'📷 Zdjęcie')}</button>
      {ph&&<img src={ph} alt="" style={{width:42,height:42,borderRadius:7,objectFit:'cover'}}/>}
      <input ref={fRef} type="file" accept="image/*" style={{display:'none'}} onChange={async e=>{const f=e.target.files[0];if(f)setPh(await cmp(f));}}/>
    </div>
    <div>
      <Lb C={C} ch={t.mTg}/>
      <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:7}}>{t.TAGS.map(tg=>{const on=tags.includes(tg);return<button key={tg} onClick={()=>togT(tg)} style={{background:on?C.pu:C.dim,color:on?'#fff':C.mu,border:`1px solid ${on?C.pu:C.bd}`,borderRadius:20,padding:'2px 9px',fontSize:11,cursor:'pointer',fontFamily:FB}}>{tg}</button>;})}</div>
      <div style={{display:'flex',gap:6}}><Ip C={C} v={ctg} o={e=>setCtg(e.target.value)} p={t.tgC} s={{flex:1}} kd={e=>e.key==='Enter'&&addCT()}/><button onClick={addCT} style={{background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'0 12px',cursor:'pointer',fontSize:14,fontFamily:FB}}>+</button></div>
    </div>
    <div>
      <Lb C={C} ch={t.mI}/>
      <div style={{marginBottom:8}}><div style={{color:C.mu,fontSize:11,marginBottom:5}}>{t.mPk}</div>
        {IG.map(g=><div key={g.l} style={{marginBottom:7}}><div style={{color:C.mu,fontSize:10,marginBottom:3}}>{g.l}</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:4}}>{g.i.map(item=>{const on=ings.some(i=>i.name===item);return<button key={item} onClick={()=>on?delI(ings.findIndex(i=>i.name===item)):pickI(item)} style={{background:on?`${C.gr}22`:C.dim,color:on?C.gr:C.mu,border:`1px solid ${on?C.gr+'44':C.bd}`,borderRadius:20,padding:'2px 8px',fontSize:11,cursor:'pointer',fontFamily:FB}}>{item}</button>;})}</div>
        </div>)}
      </div>
      {ings.map((ig,i)=><div key={i} style={{display:'flex',gap:5,marginBottom:5,alignItems:'center'}}>
        <input value={ig.name} onChange={e=>updI(i,'name',e.target.value)} placeholder={t.mNm} style={{flex:2,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 8px',fontSize:12,fontFamily:FB}}/>
        <input value={ig.amount} onChange={e=>updI(i,'amount',e.target.value)} placeholder={t.mAm} type="number" style={{width:60,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 7px',fontSize:12,fontFamily:FB}}/>
        <select value={ig.unit} onChange={e=>updI(i,'unit',e.target.value)} style={{width:80,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 5px',fontSize:11,fontFamily:FB,cursor:'pointer'}}>{UN.map((u,idx)=><option key={u} value={u}>{lang==='en'?UN_EN[idx]:u}</option>)}</select>
        <button onClick={()=>delI(i)} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:16,padding:'0 3px'}}>✕</button>
      </div>)}
      <button onClick={()=>setIngs(ii=>[...ii,{name:'',amount:'',unit:'g'}])} style={{background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 11px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{t.mAC}</button>
    </div>
    <div>
      <Lb C={C} ch={t.mS}/>
      {stps.map((s,i)=><div key={i} style={{display:'flex',gap:5,marginBottom:6,alignItems:'flex-start'}}>
        <span style={{color:C.am,fontWeight:700,fontSize:13,marginTop:8,minWidth:18}}>{i+1}.</span>
        <textarea value={s} onChange={e=>updS(i,e.target.value)} placeholder={lang==='en'?`Step ${i+1}`:`Krok ${i+1}`} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:13,fontFamily:FB,resize:'vertical',minHeight:52,lineHeight:1.5,outline:'none'}}/>
        {stps.length>1&&<button onClick={()=>delS(i)} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:16,padding:'7px 3px'}}>✕</button>}
      </div>)}
      <button onClick={()=>setStps(ss=>[...ss,''])} style={{background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 11px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{t.mAS}</button>
    </div>
    {err&&<div style={{color:C.rd,fontSize:12,padding:'6px 9px',background:`${C.rd}15`,borderRadius:6}}>{err}</div>}
    <Btn C={C} ch={t.mSv} o={save} s={{width:'100%',marginTop:4}}/>
  </div></Mdl>);
}

/* ── GEN MODAL (with tier limits + reward ad) ───────────────── */
function GenMdl({C,t,lang,sess,onCl,onDn,onUpgrade,category}){
  const draft=()=>{try{return JSON.parse(sessionStorage.getItem('kai_gen_draft')||'null');}catch{return null;}};
  const [tab,setTab]=useState(()=>draft()?.tab||'d');const [prt,setPrt]=useState(()=>draft()?.prt||'');const [pk,setPk]=useState(()=>draft()?.pk||[]);const [busy,setBusy]=useState(false);const [err,setErr]=useState('');const [chefMsg,setChefMsg]=useState('');const [check,setCheck]=useState(null);const [rewardLeft,setRewardLeft]=useState(0);const [adCount,setAdCount]=useState(0);const [watching,setWatching]=useState(false);const [listening,setListening]=useState(false);
  const bRef=useRef(false);const recRef=useRef(null);const IG=ING[lang]||ING.pl;
  useEffect(()=>{sessionStorage.setItem('kai_gen_draft',JSON.stringify({tab,prt,pk}));},[tab,prt,pk]);
  useEffect(()=>{setChefMsg('');},[tab,prt,pk,lang,category]);
  const startVoice=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){setErr(t.voiceErr);return;}const rec=new SR();rec.lang=lang==='pl'?'pl-PL':'en-US';rec.interimResults=false;rec.onresult=e=>{const txt=e.results[0][0].transcript;setPrt(p=>(p?p+' ':'')+txt);};rec.onerror=()=>setListening(false);rec.onend=()=>setListening(false);recRef.current=rec;rec.start();setListening(true);};
  const stopVoice=()=>{recRef.current?.stop();setListening(false);};
  useEffect(()=>{(async()=>{const c=await canGenAI(sess);setCheck(c);const rl=await getRewardLeft(sess);setRewardLeft(rl);})();},[sess]);
  const catPrefix=category?`Kategoria: ${category}. `:'';
  const msg=()=>tab==='d'?catPrefix+(prt.trim()||'Zaproponuj pyszny przepis'):catPrefix+`Stwórz przepis z: ${pk.join(', ')||'popularnych składników'}`;
  const gen=async()=>{
    if(bRef.current)return;
    if(tab==='d'&&prt.length>MC){
      setErr(t.tL);return;
    }
    const c=await canGenAI(sess);
    setCheck(c);
    if(!c.can)return;
    bRef.current=true;setBusy(true);setErr('');setChefMsg('');
    try{
      const p=await generateRecipeViaEdge(msg());
      if(p?.mode==='chef_chat'&&typeof p?.message==='string'&&p.message.trim()){
        setChefMsg(p.message.trim());
        return;
      }
      if(['title','portions','timeMinutes','meatType','flavor','calories','protein','carbs','fat','ingredients','steps'].some(k=>p[k]==null)||!p.ingredients?.length||!p.steps?.length)throw new Error('ai_invalid_response');
      sessionStorage.removeItem('kai_gen_draft');
      onDn(p);
    }catch(e){
      const m=String(e?.message||'');
      const cid=e?.correlationId?` [cid: ${String(e.correlationId).slice(0,80)}]`:'';
      if(m.includes('not_food'))setChefMsg(t.eF);
      else if(m.includes('limit_daily'))setErr(t.limDaily);
      else if(m.includes('limit_hourly'))setErr(t.limHour);
      else if(m.includes('forbidden'))setErr(lang==='pl'?'🚫 Brak dostępu do AI (konto zablokowane lub problem z profilem). Wyloguj się i zaloguj ponownie — jeśli to nie pomoże, napisz do administratora.':'🚫 AI access denied (account blocked or profile issue). Sign out and sign in again — if it persists, contact support.');
      else if(m.includes('profile_query_failed'))setErr(lang==='pl'?'⚠️ Nie udało się odczytać profilu użytkownika w Edge Function. Sprawdź logi Supabase Functions.':'⚠️ Failed to read user profile inside Edge Function. Check Supabase Function logs.');
      else if(m.includes('profile_create_failed'))setErr(lang==='pl'?'⚠️ Edge Function nie mogła utworzyć brakującego profilu. Sprawdź tabelę `profiles` i logi Supabase.':'⚠️ Edge Function could not create a missing profile. Check `profiles` table and Supabase logs.');
      else if(m.includes('ai_transport_failed'))setErr(lang==='pl'?'❌ Serwer nie mógł połączyć się z Groq. Sprawdź status usługi i sieć po stronie Supabase.':'❌ Server could not reach Groq. Check Supabase-side network/service status.');
      else if(m.includes('ai_timeout'))setErr((lang==='pl'?'⏱️ Dostawca AI nie odpowiedział na czas. Spróbuj ponownie za chwilę.':'⏱️ The AI provider timed out. Please try again in a moment.')+cid);
      else if(m.includes('ai_usage_write_failed'))setErr(lang==='pl'?'⚠️ Przepis wygenerowany, ale zapis limitu AI się nie udał (`ai_usage`). Sprawdź uprawnienia tabeli.':'⚠️ Recipe generated but AI usage write failed (`ai_usage`). Check table permissions/policies.');
      else if(m.includes('edge_not_deployed'))setErr((lang==='pl'?'⚙️ AI jest chwilowo niedostępne. Sprawdź konfigurację i wdrożenie Edge Function w Supabase.':'⚙️ AI is temporarily unavailable. Check Supabase Edge Function configuration and deployment.')+cid);
      else if(m.includes('edge_http_error'))setErr((lang==='pl'?'⚙️ Serwer AI zwrócił nieoczekiwany błąd HTTP. Sprawdź logi Edge Function w Supabase.':'⚙️ The AI server returned an unexpected HTTP error. Check Edge Function logs in Supabase.')+cid);
      else if(m.includes('ai_not_configured'))setErr((lang==='pl'?'🔑 Brak klucza GROQ po stronie serwera. W Supabase: Project Settings → Edge Functions → Secrets — ustaw `GROQ_API_KEY`.':'🔑 Missing Groq API key on the server. In Supabase: Project Settings → Edge Functions → Secrets — set `GROQ_API_KEY`.')+cid);
      else if(m.includes('ai_request_failed'))setErr((lang==='pl'?'❌ Błąd po stronie Groq (to nie jest limit aplikacji KuchniAI). Sprawdź status/limit/klucz/model po stronie Groq.':'❌ Groq-side failure (this is not the KuchniAI app quota). Check Groq status/quota/key/model.')+cid);
      else if(m.includes('ai_parse_failed')||m.includes('ai_invalid_response'))setErr((lang==='pl'?'❌ Odpowiedź modelu była niepoprawna. Spróbuj ponownie za chwilę.':'❌ The model returned an invalid response. Try again in a moment.')+cid);
      else if(m.includes('401')||m.includes('invalid_api_key'))setErr(lang==='pl'?'🔑 Błąd autoryzacji AI po stronie serwera. Skontaktuj się z administratorem.':'🔑 AI authorization failed on the server side. Contact the administrator.');
      else setErr(t.eI+' ('+m.slice(0,60)+')'+cid);
    }finally{
      bRef.current=false;
      setBusy(false);
    }
  };
  const watchAd=()=>{
    if(rewardLeft<=0)return;
    setWatching(true);
    let i=5;
    const iv=setInterval(()=>{
      i--;
      setAdCount(i);
      if(i>0)return;
      clearInterval(iv);
      (async()=>{
        try{
          await recordReward(sess);
          const c=await canGenAI(sess);
          setCheck(c);
          setRewardLeft(r=>Math.max(0,r-1));
        }catch(_){}
        finally{
          setWatching(false);
          setAdCount(0);
        }
      })();
    },1000);
  };
  const co=tab==='d'&&prt.length>MC;
  const blocked=check&&!check.can;
  return(<Mdl C={C} o={onCl} ti={t.genT} mW={440}>
    {category&&<div style={{padding:'6px 14px',background:`${C.am}12`,borderBottom:`1px solid ${C.am}22`,fontSize:11,color:C.am,fontWeight:600}}>📂 {category}</div>}
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`}}>
      {[[t.tD,'d'],[t.tP,'p']].map(([lb,id])=><button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:'9px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:13,fontWeight:600,fontFamily:FB}}>{lb}</button>)}
    </div>
    <div style={{padding:16}}>
      {tab==='d'?(<><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:5}}><Lb C={C} ch={t.dL}/><button onClick={listening?stopVoice:startVoice} style={{background:listening?`${C.rd}22`:C.dim,color:listening?C.rd:C.mu,border:`1px solid ${listening?C.rd+'44':C.bd}`,borderRadius:7,padding:'3px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:listening?700:400,display:'flex',alignItems:'center',gap:4}}>{listening?<><span style={{display:'inline-block',width:7,height:7,borderRadius:'50%',background:C.rd,animation:'pulse 1s infinite'}}/>⏹ Stop</>:t.voiceStart}</button></div>
        <textarea value={prt} onChange={e=>setPrt(e.target.value)} maxLength={MC+20} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${listening?C.rd:co?C.rd:C.bd}`,borderRadius:8,padding:'8px 10px',fontSize:14,resize:'none',height:80,boxSizing:'border-box',fontFamily:FB,lineHeight:1.5,outline:'none'}} placeholder={listening?'🔴 Nagrywanie...':t.dH}/>
        <div style={{textAlign:'right',fontSize:11,color:co?C.rd:C.mu,marginTop:2}}>{t.tL.replace('Maks. ','').replace('Max ','')}: {prt.length}/{MC}</div></>)
      :(<><Lb C={C} ch={t.pL}/><div style={{maxHeight:220,overflowY:'auto'}}>
          {IG.map(g=><div key={g.l} style={{marginBottom:9}}><div style={{color:C.mu,fontSize:11,marginBottom:4}}>{g.l}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:4}}>{g.i.map(item=>{const on=pk.includes(item);return<button key={item} onClick={()=>setPk(p=>on?p.filter(i=>i!==item):[...p,item])} style={{background:on?C.am:C.dim,color:on?'#000':C.mu,border:`1px solid ${on?C.am:C.bd}`,borderRadius:20,padding:'2px 9px',fontSize:12,cursor:'pointer',fontFamily:FB,fontWeight:on?600:400}}>{item}</button>;})}</div>
          </div>)}
        </div></>)}
      {check&&<div style={{textAlign:'right',fontSize:11,color:check.can?(check.count>=(check.max-1)?C.am:C.mu):C.rd,marginTop:7}}>
        {check.can?`${check.count||0}/${check.max} ${lang==='pl'?'dziś':'today'}`:(check.reason==='hourly'?`⏱ ${fmtC(check.msLeft)}`:(t.limDaily))}
      </div>}
      {err&&<div style={{color:C.rd,fontSize:12,marginTop:7,padding:'5px 9px',background:`${C.rd}15`,borderRadius:6}}>{err}</div>}
      {chefMsg&&<div style={{color:C.tx,fontSize:12,marginTop:7,padding:'8px 10px',background:`${C.am}15`,border:`1px solid ${C.am}33`,borderRadius:8,lineHeight:1.5}}><b>{t.chefReply}:</b> {chefMsg}</div>}
      {blocked&&tierOf(getTier(sess),TIERS).ads&&rewardLeft>0&&!watching&&(
        <button onClick={watchAd} style={{width:'100%',marginTop:10,background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:8,padding:'10px',cursor:'pointer',fontWeight:600,fontSize:13,fontFamily:FB}}>{t.watchAd} ({t.adLeft(rewardLeft)})</button>
      )}
      {watching&&<div style={{marginTop:10,background:C.dim,borderRadius:8,padding:'12px',textAlign:'center'}}>
        <div style={{color:C.mu,fontSize:12,marginBottom:6}}>{t.watching}</div>
        <div style={{background:`${C.am}22`,borderRadius:20,height:8,overflow:'hidden'}}><div style={{width:`${((5-adCount)/5)*100}%`,height:'100%',background:C.am,transition:'width 1s'}}/></div>
        <div style={{color:C.am,fontWeight:700,fontSize:18,marginTop:6}}>{adCount}</div>
      </div>}
      {blocked&&(!tierOf(getTier(sess),TIERS).ads||rewardLeft<=0)&&(
        <button onClick={onUpgrade} style={{width:'100%',marginTop:10,background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:8,padding:'10px',cursor:'pointer',fontWeight:600,fontSize:13,fontFamily:FB}}>⬆️ {t.upT} → {t.upS}</button>
      )}
      <Btn C={C} ch={busy?`⏳ ${t.genR}`:t.genB} o={gen} d={busy||co||blocked} s={{width:'100%',marginTop:12}}/>
    </div>
  </Mdl>);
}

/* ── SUBSCRIPTION MODAL ─────────────────────────────────────── */
function SubMdl({C,t,lang,sess,onCl,onUpgraded,embedded,onShellToast}){
  const [busy,setBusy]=useState(null);
  const [err,setErr]=useState('');
  const [previewTier,setPreviewTier]=useState('basic');
  const pl=lang==='pl';
  const cur=getTier(sess);
  const canSwitchToNewsletter=cur==='free'&&!sess?.newsletter;
  const cosmeticLines=tid=>{
    const b=getTierBenefitSummary(tid);
    return[
      pl?`Motyw aplikacji: ${b.appThemeIds.length} palet (w tym dark/light)`:`App theme palettes: ${b.appThemeIds.length} (incl. dark/light)`,
      pl?`Tła karty profilu: ${b.profileBgCount} dostępnych`:`Profile hero backgrounds: ${b.profileBgCount} unlocked`,
      pl?`Ramki profilu (plan+darmowe): ${b.frameCountIncluded}`:`Profile frames (plan+free): ${b.frameCountIncluded}`,
      pl?`Sloty badge na profilu: ${b.badgeSlots}`:`Profile badge slots: ${b.badgeSlots}`,
    ];
  };
  const plans=[
    {id:'free',name:t.subFree,price:'0',year:'0',features:[pl?'1 AI/dzień':'1 AI/day',pl?'5 ulubionych':'5 favorites',pl?'Reklamy':'Ads',...cosmeticLines('free')],color:C.mu,tier:'free'},
    {id:'newsletter',name:t.subNL,price:'0',year:'0',features:[pl?'2 AI/dzień':'2 AI/day',pl?'10 ulubionych':'10 favorites',pl?'Planer + Cele':'Planner + Goals','Newsletter',...cosmeticLines('newsletter')],color:C.bl,tier:'newsletter'},
    {id:'basic',name:t.subBasic,price:'9 zł',year:'89 zł',features:[pl?'5 AI/dzień (1/h)':'5 AI/day (1/h)',pl?'25 ulubionych':'25 favorites',pl?'Planer + Cele':'Planner + Goals',pl?'Bez reklam':'No ads',...cosmeticLines('basic')],color:C.gr,best:false,tier:'basic'},
    {id:'premium',name:t.subPrem,price:'19 zł',year:'189 zł',features:[pl?'12 AI/dzień':'12 AI/day',pl?'Nielimitowane':'Unlimited',pl?'Bez reklam':'No ads','Export PDF',pl?'Grupy do 500':'Groups up to 500',...cosmeticLines('premium')],color:C.am,best:true,tier:'premium'},
    {id:'pro',name:t.subPro,price:'35 zł',year:'349 zł',features:[pl?'25+ AI (priorytet)':'25+ AI (priority)',pl?'Nielimitowane':'Unlimited',pl?'Bez reklam':'No ads',pl?'Grupy bez limitu':'Unlimited groups',pl?'3 badge\'e na profilu':'3 profile badges',...cosmeticLines('pro')],color:C.pu,best:true,tier:'pro'},
  ];
  const doNewsletterOptIn=async()=>{
    if(!canSwitchToNewsletter||busy)return;
    setErr('');
    setBusy('newsletter_optin');
    try{
      await subscribeNewsletter(sess.id);
      const next=await getCurrentUser();
      if(next){
        onUpgraded&&onUpgraded(next);
        onShellToast?.({type:'ok',text:pl?'✅ Przełączono na plan Newsletter.':'✅ Switched to Newsletter plan.'});
        return;
      }
      setErr(pl?'Nie udało się odświeżyć sesji po zapisie do newslettera.':'Could not refresh session after newsletter opt-in.');
    }catch{
      setErr(pl?'Nie udało się włączyć newslettera. Spróbuj ponownie.':'Could not enable newsletter. Please try again.');
    }finally{
      setBusy(null);
    }
  };
  const doUpgrade=async(tier)=>{if(tier==='free'||tier==='newsletter')return;setErr('');setBusy(tier);await new Promise(r=>setTimeout(r,300));
    try{
      const checkoutUrl=await createStripeCheckout(tier,'monthly');
      if(checkoutUrl){
        window.location.href=checkoutUrl;
        return;
      }
      setErr(pl?'Nie udało się utworzyć checkoutu.':'Could not create checkout session.');
    }catch(e){
      const msg=String(e?.message||'');
      setErr(
        msg.includes('invalid_tier')
          ?(pl?'Nieprawidłowy plan.':'Invalid plan selected.')
          :(pl?'Nie udało się przejść do płatności. Spróbuj ponownie.':'Could not start checkout. Please try again.')
      );
    }finally{
      setBusy(null);
    }
  };
  const inner=(<div style={{padding:embedded?'12px 0':18}}>
    <div style={{display:'flex',gap:8,marginBottom:12,flexWrap:'wrap'}}>
      {plans.map(p=>{const isCur=cur===p.id;return(<div key={p.id} style={{flex:1,background:isCur?`${p.color}15`:C.dim,border:`2px solid ${isCur?p.color:C.bd}`,borderRadius:10,padding:'12px 10px',position:'relative'}}>
        {p.best&&<div style={{position:'absolute',top:-10,left:'50%',transform:'translateX(-50%)',background:C.am,color:'#000',borderRadius:20,padding:'2px 10px',fontSize:10,fontWeight:800,whiteSpace:'nowrap'}}>{t.subBest}</div>}
        <div style={{fontFamily:FT,fontSize:15,color:p.color,marginBottom:4,fontWeight:700}}>{p.name}</div>
        <div style={{fontSize:18,fontWeight:800,color:C.tx,marginBottom:2}}>{p.price}<span style={{fontSize:11,color:C.mu}}>/{t.subMonth}</span></div>
        {p.year!=='0'&&<div style={{fontSize:10,color:C.mu,marginBottom:8}}>{p.year}/{t.subYear}</div>}
        <ul style={{margin:'0 0 10px',padding:'0 0 0 14px'}}>
          {p.features.map(f=><li key={f} style={{fontSize:11,color:C.tx,marginBottom:3,lineHeight:1.4}}>{f}</li>)}
        </ul>
        {isCur?<div style={{background:`${p.color}22`,color:p.color,borderRadius:6,padding:'5px',textAlign:'center',fontSize:11,fontWeight:700}}>{t.subCurrent}</div>
          :(p.id==='newsletter'
            ?(canSwitchToNewsletter
              ?<button onClick={doNewsletterOptIn} disabled={!!busy} style={{width:'100%',background:busy==='newsletter_optin'?C.dim:p.color,color:busy==='newsletter_optin'?C.mu:'#000',border:'none',borderRadius:6,padding:'6px',cursor:busy?'wait':'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>{busy==='newsletter_optin'?(pl?'Zapisywanie...':'Saving...'):(pl?'Włącz newsletter':'Enable newsletter')}</button>
              :<div style={{color:C.mu,fontSize:10,textAlign:'center'}}>{pl?'Dostępne dla planu Free':'Available for Free plan'}</div>)
          :<button onClick={()=>doUpgrade(p.tier)} disabled={!!busy} style={{width:'100%',background:busy===p.tier?C.dim:p.color,color:busy===p.tier?C.mu:'#000',border:'none',borderRadius:6,padding:'6px',cursor:busy?'wait':'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>{busy===p.tier?'...':t.subUpgrade}</button>)}
      </div>);})}
    </div>
    {err&&<div style={{color:C.rd,fontSize:12,textAlign:'center',padding:'8px',background:`${C.rd}12`,border:`1px solid ${C.rd}33`,borderRadius:7,marginBottom:8}}>{err}</div>}
    <div style={{marginTop:14,paddingTop:12,borderTop:`1px solid ${C.bd}`}}>
      <div style={{fontSize:11,color:C.mu,marginBottom:8,textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:800}}>{pl?'Podgląd (nie zapisuje się)':'Live preview (not saved)'}</div>
      <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:10}}>
        {['basic','premium','pro'].map(tid=>(
          <button key={tid} type="button" onClick={()=>setPreviewTier(tid)} style={{background:previewTier===tid?`${C.am}22`:C.dim,color:previewTier===tid?C.am:C.mu,border:`1px solid ${previewTier===tid?C.am+'55':C.bd}`,borderRadius:8,padding:'5px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>
            {TIERS[tid]?.label||tid}
          </button>
        ))}
      </div>
      {(()=>{
        const sum=getTierBenefitSummary(previewTier);
        const appId=pickTierPreviewAppPaletteId(previewTier,sum.appThemeIds);
        const pal=THEME_PALETTES[appId]||THEME_PALETTES.light;
        const palProLight=THEME_PALETTES.champagne;
        const palProDark=THEME_PALETTES.pro_ink;
        const demo=normalizeProfileMeta({
          profileTheme:previewTier==='pro'?'chefroyale':previewTier==='premium'?'mist':'ocean',
          frameStyle:previewTier==='pro'?'chrono_gold':previewTier==='premium'?'rose_luxe':'chef_bronze',
          accentStyle:'none',
          profileEmblem:'none',
          animation:'glow',
          color:pal.am,
        });
        return(
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            <div style={{fontSize:10,color:C.mu}}>{pl?'Pasek: kolory aplikacji dla tego planu (nie mylić z tłem profilu).':'Bar: app colors for this tier (not the profile hero background).'}</div>
            {previewTier==='pro'&&sum.appThemeIds.includes('champagne')&&sum.appThemeIds.includes('pro_ink')?(
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                <div style={{fontSize:10,color:C.mu}}>{pl?'PRO — jasny':'PRO — light'}</div>
                <div style={{display:'flex',borderRadius:10,overflow:'hidden',border:`1px solid ${palProLight.bd}`}}>
                  {['bg','card','am','bl'].map(k=><div key={k} style={{flex:1,height:26,background:palProLight[k]}}/>)}
                </div>
                <div style={{fontSize:10,color:C.mu}}>{pl?'PRO — ciemny':'PRO — dark'}</div>
                <div style={{display:'flex',borderRadius:10,overflow:'hidden',border:`1px solid ${palProDark.bd}`}}>
                  {['bg','card','am','bl'].map(k=><div key={k} style={{flex:1,height:26,background:palProDark[k]}}/>)}
                </div>
              </div>
            ):(
              <div style={{display:'flex',borderRadius:10,overflow:'hidden',border:`1px solid ${pal.bd}`}}>
                {['bg','card','am','bl'].map(k=><div key={k} style={{flex:1,height:28,background:pal[k]}}/>)}
              </div>
            )}
            <div style={{fontSize:10,color:C.mu}}>{pl?'Karta: przykładowy wygląd profilu na tym planie.':'Card: sample profile look on this tier.'}</div>
            <div style={{borderRadius:12,overflow:'hidden',border:`1px solid ${C.bd}`,background:C.card}}>
              <ProfileHeroCard C={{...C,...pal}} lang={lang} username="Chef Demo" profile={demo} compact tierLabel={TIERS[previewTier]?.label} tierColor={TIERS[previewTier]?.color} followerCount={128} stats={{recipes:12,likes:48,rating:'4.8'}}/>
            </div>
          </div>
        );
      })()}
    </div>
    <div style={{color:C.mu,fontSize:11,textAlign:'center',padding:'8px',background:C.dim,borderRadius:7}}>{pl?'Płatności przechodzą przez Stripe checkout.':'Payments are handled via Stripe checkout.'}</div>
  </div>);
  return embedded?inner:<Mdl C={C} o={onCl} ti={t.subTitle} mW={720}>{inner}</Mdl>;
}


/* ── SMALLER MODALS ─────────────────────────────────────────── */
function NotifMdl({C,t,sess,pub,ns,onCl,onClr}){
  const unreadCount=refreshMyCommentsCount(pub,sess,ns);
  const my=pub.filter(r=>r.authorId===sess?.id);const nc=my.flatMap(r=>(r.comments||[]).filter(c=>c.userId!==sess?.id&&new Date(c.createdAt).getTime()>ns).map(c=>({...c,rt:r.title}))).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  return(<Mdl C={C} o={onCl} ti={t.nT} mW={400}><div style={{padding:14}}>
    {unreadCount===0?<div style={{textAlign:'center',color:C.mu,padding:18}}>{t.nE}</div>:nc.map(c=><div key={c.id} style={{background:C.dim,borderRadius:8,padding:'9px 11px',marginBottom:6}}><div style={{fontSize:11,color:C.am,marginBottom:2}}>💬 <strong>{c.userName}</strong> → <em>{c.rt}</em></div><div style={{fontSize:13,color:C.tx,lineHeight:1.5}}>{c.text}</div><div style={{fontSize:10,color:C.mu,marginTop:2}}>{new Date(c.createdAt).toLocaleString()}</div></div>)}
    <button onClick={onClr} style={{width:'100%',marginTop:8,background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px',cursor:'pointer',fontSize:12,fontFamily:FB}}>✓ {t.nMr}</button>
  </div></Mdl>);
}
function HistMdl({C,t,hist,onCl,onSel}){
  return(<Mdl C={C} o={onCl} ti={t.hT} mW={360}><div style={{padding:13}}>
    {hist.length===0?<div style={{textAlign:'center',color:C.mu,padding:18}}>{t.hE}</div>:hist.map(h=><div key={h.id} onClick={()=>onSel(h.id)} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 10px',background:C.dim,borderRadius:7,marginBottom:5,cursor:'pointer'}}><div><div style={{fontWeight:600,fontSize:13,color:C.tx}}>{h.title}</div><div style={{fontSize:11,color:C.mu}}>{new Date(h.createdAt).toLocaleDateString()}</div></div><span style={{color:C.am,fontSize:18}}>→</span></div>)}
  </div></Mdl>);
}

/* ── UPGRADE PROMPT ─────────────────────────────────────────── */
function UpgradeMdl({C,t,reason,onCl,onSub,sess}){
  return(<Mdl C={C} o={onCl} ti={t.upT} mW={360}><div style={{padding:20,textAlign:'center'}}>
    <div style={{fontSize:48,marginBottom:12}}>⬆️</div>
    <div style={{fontFamily:FT,fontSize:18,color:C.am,marginBottom:8}}>{t.upS}</div>
    <div style={{color:C.mu,fontSize:13,marginBottom:18,lineHeight:1.6}}>{reason==='daily'?t.limDaily:reason==='hourly'?t.limHour:t.limFav}</div>
    <Btn C={C} ch="Zobacz plany →" o={()=>{onCl();onSub();}} s={{width:'100%',marginBottom:8}}/>
    {tierOf(getTier(sess||{tier:'free'}),TIERS).ads&&<div style={{color:C.mu,fontSize:11}}>{t.watchAd}</div>}
  </div></Mdl>);
}

/* ── UNIFIED SHOP MODAL (perki + subskrypcje) ───────────────── */
function UnifiedShopMdl({C,t,lang,sess,onClose,onBought,onUpgraded,onShellToast,onPreviewPerkChange,onPreviewPackageChange}){
  const [tab,setTab]=useState('subs');
  const shopTitle=lang==='pl'?'🛒 Sklep':'🛒 Shop';
  const tabSubs=lang==='pl'?'💳 Subskrypcje':'💳 Subscriptions';
  const tabPerks=lang==='pl'?'✨ Perki':'✨ Perks';
  return(<Mdl C={C} o={onClose} ti={shopTitle} mW={700}>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,marginBottom:0}}>
      {[[tabSubs,'subs'],[tabPerks,'perks']].map(([lb,id])=>(
        <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:'10px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:FB}}>{lb}</button>
      ))}
    </div>
    {tab==='subs'?<SubMdl C={C} t={t} lang={lang} sess={sess} onCl={onClose} onUpgraded={onUpgraded} embedded onShellToast={onShellToast}/>
    :<PerkShopMdl C={C} t={t} lang={lang} sess={sess} onClose={onClose} onBought={onBought} embedded onPreviewPerkChange={onPreviewPerkChange} onPreviewPackageChange={onPreviewPackageChange}/>}
  </Mdl>);
}

/* ── PROFILE VIEW ───────────────────────────────────────────── */
const PROF_AVATAR_OPTIONS=['👨‍🍳','👩‍🍳','🧑‍🍳','🍳','🥗','🍕','🍜','🍱','🥩','🥞','🥪','🥘','🫕','🍲','🧆','🥧','🍰','🧁','🍩','🎂'];
const PROF_COLORS=['#f59e0b','#4ade80','#60a5fa','#a78bfa','#f87171','#fb923c','#34d399','#e879f9','#ffffff','#facc15'];

function ProfileView({ ui, data, actions }) {
  const { C, t, lang, setLang } = ui;
  const { sess, pub, priv, shopList } = data;
  const {
    onShowPerkShop,
    onSelRecipe,
    onAddPlannedToShopping,
    onSessionChange,
    onShellToast,
    shopPreviewPerkId,
    shopPreviewPackageId,
    onShopPreviewPerkChange,
    onShopPreviewPackageChange,
    clearShopPreview,
    appTheme: appThemePickerValue,
    onPickAppTheme,
    shopSnapshotThemes,
    onOpenProfileAdmin,
    setPub,
  } = actions;
  const [prof,setProf]=useState(()=>normalizeProfileMeta(getProfApp(sess?.id)));
  const [bioTmp,setBioTmp]=useState(prof.bio||'');
  const [proIntroTmp,setProIntroTmp]=useState(prof.proIntro||'');
  const [socialTmp,setSocialTmp]=useState(()=>normalizeProfileMeta(prof).socialLinks);
  const [saveErr,setSaveErr]=useState('');
  const [tmpColor,setTmpColor]=useState(prof.color||PROF_COLORS[0]);
  const [tmpAnim,setTmpAnim]=useState(prof.animation||'none');
  const [tmpBg,setTmpBg]=useState(prof.profileTheme||'none');
  const [tmpFrame,setTmpFrame]=useState(prof.frameStyle||'none');
  const [tmpAccent,setTmpAccent]=useState(prof.accentStyle||'none');
  const [tmpEmblem,setTmpEmblem]=useState(prof.profileEmblem||'none');
  const [settingsPwdNew,setSettingsPwdNew]=useState('');
  const [settingsPwd2,setSettingsPwd2]=useState('');
  const [settingsPwdBusy,setSettingsPwdBusy]=useState(false);
  const [settingsPwdMsg,setSettingsPwdMsg]=useState('');
  const [editTab,setEditTab]=useState('identity');
  const [aiHist,setAiHist]=useState([]);
  const [localCols,setLocalCols]=useState(getLocalCols);
  const [battleSubs,setBattleSubs]=useState(getBattleSubs);
  const [battleSubsLoading,setBattleSubsLoading]=useState(false);
  const [unameNew,setUnameNew]=useState('');
  const [unameSaving,setUnameSaving]=useState(false);
  const [unameMsg,setUnameMsg]=useState('');
  const [unameCnt,setUnameCnt]=useState(getUnameCnt);
  const [newsletterBusy,setNewsletterBusy]=useState(false);
  const [newsletterMsg,setNewsletterMsg]=useState('');
  const [newsletterDialogMode,setNewsletterDialogMode]=useState(null);
  const [newsletterToast,setNewsletterToast]=useState(null);
  const [profileSaveState,setProfileSaveState]=useState('idle');
  const [editTabAnimating,setEditTabAnimating]=useState(false);
  const [activeMainTool,setActiveMainTool]=useState(null);
  const [blocksList,setBlocksList]=useState([]);
  const [blocksLoading,setBlocksLoading]=useState(false);
  const [blockUsernameInput,setBlockUsernameInput]=useState('');
  const [settingsExtraMsg,setSettingsExtraMsg]=useState('');
  const [signOutAllBusy,setSignOutAllBusy]=useState(false);
  const [dataExportBusy,setDataExportBusy]=useState(false);
  const [dataDeleteBusy,setDataDeleteBusy]=useState(false);
  const [setHomePlaceStr,setSetHomePlaceStr]=useState('');
  const [setHomeLatStr,setSetHomeLatStr]=useState('');
  const [setHomeLngStr,setSetHomeLngStr]=useState('');
  const [setHomeGeoAdvanced,setSetHomeGeoAdvanced]=useState(false);
  const [setHomeDisc,setSetHomeDisc]=useState(true);
  const [setHomeConsent,setSetHomeConsent]=useState(false);
  const [setHomeBusy,setSetHomeBusy]=useState(false);
  const [isMobileProfile,setIsMobileProfile]=useState(()=>typeof window!=='undefined'&&window.innerWidth<BREAKPOINTS.md);
  const [isEditingProfile,setIsEditingProfile]=useState(false);
  const profileRootRef=useRef(null);
  const previewReducedMotion=usePrefersReducedMotion();
  useEffect(()=>{
    const onResize=()=>setIsMobileProfile(window.innerWidth<BREAKPOINTS.md);
    window.addEventListener('resize',onResize);
    return()=>window.removeEventListener('resize',onResize);
  },[]);
  useEffect(()=>{
    if(activeMainTool!=='settings'||!sess?.id)return undefined;
    let ok=true;
    setBlocksLoading(true);
    listMyBlocksDetailed().then(rows=>{if(ok)setBlocksList(rows||[]);}).catch(()=>{if(ok)setBlocksList([]);}).finally(()=>{if(ok)setBlocksLoading(false);});
    return()=>{ok=false;};
  },[activeMainTool,sess?.id]);
  useEffect(()=>{if(sess)(async()=>{try{const h=await getAiHistory(sess.id);setAiHist(h||[]);}catch{setAiHist([]);}})();},[sess]);
  useEffect(()=>{setLocalCols(getLocalCols(sess?.id));},[sess?.id]);
  useEffect(()=>{
    if(!sess?.id)return;
    let mounted=true;
    setBattleSubsLoading(true);
    getBattleSubmissions()
      .then(rows=>{if(!mounted)return;setBattleSubs(rows||[]);})
      .catch(()=>{if(!mounted)return;setBattleSubs(getBattleSubs());})
      .finally(()=>{if(mounted)setBattleSubsLoading(false);});
    return()=>{mounted=false;};
  },[sess?.id]);
  useEffect(()=>{
    if(!sess?.id)return;
    (async()=>{
      try{
        const merged=await syncProfileMetaToLocal(sess.id);
        setProf(merged);
        patchOwnRecipesAuthorCardMeta(setPub, sess.id, merged);
      }catch{/* keep existing prof */}
    })();
  },[sess?.id,setPub]);
  useEffect(()=>{
    if(!sess?.id)return undefined;
    const onRemote=e=>{
      const d=e?.detail;
      if(!d||String(d.userId)!==String(sess.id))return;
      setProf(normalizeProfileMeta(d.meta||{}));
    };
    window.addEventListener(KAI_PROFILE_META_REMOTE_EVENT,onRemote);
    return()=>window.removeEventListener(KAI_PROFILE_META_REMOTE_EVENT,onRemote);
  },[sess?.id]);
  const save=async(p)=>{
    const np=sanitizeProfileMetaForStorage({...prof,...p});
    saveProfApp(np,sess?.id);
    setProf(np);
    setSaveErr('');
    if(!sess?.id)return;
    try{
      await updateProfileMeta(sess.id,np);
      patchOwnRecipesAuthorCardMeta(setPub, sess.id, np);
      emitProfileMetaRemote(sess.id, np);
    }catch{
      setSaveErr(lang==='pl'?'Nie udało się zsynchronizować zmian z serwerem.':'Could not sync profile changes to server.');
    }
  };
  const refreshSessionAfterNewsletterChange=async()=>{
    const next=await getCurrentUser();
    if(next&&onSessionChange)onSessionChange(next);
    return next;
  };
  const doNewsletterOptIn=async()=>{
    if(newsletterBusy||!sess?.id)return;
    setNewsletterBusy(true);
    setNewsletterMsg('');
    try{
      await subscribeNewsletter(sess.id);
      const next=await refreshSessionAfterNewsletterChange();
      if(!next)throw new Error('session_refresh_failed');
      const msg=lang==='pl'?'✅ Biuletyn włączony. Będziesz otrzymywać aktualizacje i bonusy.':'✅ Newsletter enabled. You will receive updates and bonuses.';
      setNewsletterMsg(msg);
      setNewsletterToast({type:'ok',text:msg});
    }catch{
      const msg=lang==='pl'?'⚠️ Nie udało się zapisać do newslettera. Spróbuj ponownie.':'⚠️ Could not enable newsletter. Please try again.';
      setNewsletterMsg(msg);
      setNewsletterToast({type:'err',text:msg});
    }finally{
      setNewsletterBusy(false);
    }
  };
  const doNewsletterOptOut=async()=>{
    if(newsletterBusy||!sess?.id)return;
    setNewsletterBusy(true);
    setNewsletterMsg('');
    try{
      await unsubscribeNewsletter(sess.id);
      const next=await refreshSessionAfterNewsletterChange();
      if(!next)throw new Error('session_refresh_failed');
      const msg=lang==='pl'?'✅ Biuletyn wyłączony. Nie będziemy już wysyłać tych wiadomości.':'✅ Newsletter disabled. These emails will no longer be sent.';
      setNewsletterMsg(msg);
      setNewsletterToast({type:'ok',text:msg});
      setNewsletterDialogMode(null);
    }catch{
      const msg=lang==='pl'?'⚠️ Nie udało się wyłączyć newslettera. Spróbuj ponownie.':'⚠️ Could not disable newsletter. Please try again.';
      setNewsletterMsg(msg);
      setNewsletterToast({type:'err',text:msg});
    }finally{
      setNewsletterBusy(false);
    }
  };
  useEffect(()=>{
    if(!newsletterToast)return;
    const id=setTimeout(()=>setNewsletterToast(null),2600);
    return()=>clearTimeout(id);
  },[newsletterToast]);
  useEffect(()=>{
    setEditTabAnimating(true);
    const id=setTimeout(()=>setEditTabAnimating(false),180);
    return()=>clearTimeout(id);
  },[editTab]);
  const myPub=pub.filter(r=>r.authorId===sess?.id);
  const totalLikes=myPub.reduce((s,r)=>s+(r.likes?.length||0),0);
  const weekAgoTs=Date.now()-7*24*60*60*1000;
  const weeklyPublished=myPub.filter(r=>new Date(r.createdAt||r.publishedAt||0).getTime()>=weekAgoTs).length;
  const weeklyLikes=myPub.filter(r=>new Date(r.createdAt||r.publishedAt||0).getTime()>=weekAgoTs).reduce((s,r)=>s+(r.likes?.length||0),0);
  const league=getLeagueForLikes(totalLikes,LEAGUES)||LEAGUES[LEAGUES.length-1];
  const heroStreak=(()=>{try{return Number(getGam()?.streak||0);}catch{return 0;}})();
  const heroSeasonRankLabel=league?.name?(league.name[lang]||league.name.pl):'';
  const perkBadges=(prof.unlockedBadges||[]).map(k=>PERK_BADGES.find(b=>b.unlockKey===k)).filter(Boolean);
  const availableBadges=[...BADGES.filter(b=>(getGam().badges||[]).includes(b.id)),...perkBadges];
  const avgRatingVals=myPub.flatMap(r=>Object.values(r.ratings||{}));
  const avgRating=avgRatingVals.length?(avgRatingVals.reduce((a,b)=>a+b,0)/avgRatingVals.length).toFixed(1):null;
  const tier=getTier(sess);
  const isProTier=tier==='pro';
  const superUnlock=!!sess?.isAdmin||tier==='family';
  const openUpgrade=()=>onShowPerkShop&&onShowPerkShop();
  const profileMeta=normalizeProfileMeta(prof);
  const mergeShopPerkIntoProfile=(next,perk)=>{
    if(!perk)return;
    if(perk.effect==='nick_color')next.color=perk.value;
    if(perk.effect==='nick_anim'||perk.effect==='nick_animation')next.animation=perk.value;
    if(perk.effect==='theme')next.profileTheme=perk.value;
    if(perk.effect==='avatar')next.avatar=perk.value;
    if(perk.effect==='profile_frame')next.frameStyle=perk.value;
    if(perk.effect==='profile_accent')next.accentStyle=perk.value;
    if(perk.effect==='emblem_unlock')next.profileEmblem=perk.value;
  };
  const applyShopPreviewPerk=(baseProfile,perkId)=>{
    const perk=PERKS.find(p=>p.id===perkId);
    if(!perk)return baseProfile;
    const next={...baseProfile};
    mergeShopPerkIntoProfile(next,perk);
    return normalizeProfileMeta(next);
  };
  const applyShopPreviewPerks=(baseProfile,perkIds)=>{
    const next={...baseProfile};
    for(const pid of perkIds||[]){
      const perk=PERKS.find(p=>p.id===pid);
      if(perk)mergeShopPerkIntoProfile(next,perk);
    }
    return normalizeProfileMeta(next);
  };
  const livePreviewProfileBase=isEditingProfile
    ?normalizeProfileMeta({
      ...prof,
      color:tmpColor,
      animation:tmpAnim,
      profileTheme:tmpBg,
      frameStyle:tmpFrame,
      accentStyle:tmpAccent,
      profileEmblem:tmpEmblem,
      bio:bioTmp,
      proIntro:proIntroTmp,
      socialLinks:{
        instagram:(socialTmp.instagram||'').trim(),
        tiktok:(socialTmp.tiktok||'').trim(),
        website:(socialTmp.website||'').trim(),
        youtube:(socialTmp.youtube||'').trim(),
        facebook:(socialTmp.facebook||'').trim(),
        x:(socialTmp.x||'').trim(),
      },
    })
    :profileMeta;
  const previewShopPkg=shopPreviewPackageId&&PERK_PACKAGES.find(p=>p.id===shopPreviewPackageId);
  const livePreviewProfile=previewShopPkg
    ?applyShopPreviewPerks(livePreviewProfileBase,previewShopPkg.perks)
    :shopPreviewPerkId
      ?applyShopPreviewPerk(livePreviewProfileBase,shopPreviewPerkId)
      :livePreviewProfileBase;
  const maxFeaturedSlots=Math.min(5,3+Math.max(0,Number(profileMeta.showcaseSlotsBonus||0)));
  const firstUnlockedFrame=(profileMeta.unlockedFrames||[])[0]||'none';
  const firstUnlockedAccent=(profileMeta.unlockedAccents||[])[0]||'none';
  const firstUnlockedEmblem=(profileMeta.unlockedEmblems||[])[0]||'none';
  const pendingPerkActivation=[
    profileMeta.frameStyle==='none'&&firstUnlockedFrame!=='none',
    profileMeta.accentStyle==='none'&&firstUnlockedAccent!=='none',
    profileMeta.profileEmblem==='none'&&firstUnlockedEmblem!=='none',
  ].filter(Boolean).length;
  const mutualFollowCount=useMemo(()=>{
    const fol=profileMeta.following||[];
    const fans=new Set(profileMeta.followers||[]);
    return fol.filter(id=>fans.has(id)).length;
  },[profileMeta.following,profileMeta.followers]);
  const tl2=tierOf(tier,TIERS);
  const isSelfModerator=(()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]').includes(sess?.id);}catch{return false;}})();
  const stickyTopOffset=isMobileProfile?(LAYOUT.headerHeight+6):12;
  const profileScrollLogAtRef=useRef(0);
  const openProfileEditor=(tab='identity')=>{
    setIsEditingProfile(true);
    setEditTab(tab);
    const nm=normalizeProfileMeta(prof);
    setTmpColor(prof.color||PROF_COLORS[0]);
    setTmpAnim(prof.animation||'none');
    setTmpBg(prof.profileTheme||'none');
    setTmpFrame(prof.frameStyle||'none');
    setTmpAccent(prof.accentStyle||'none');
    setTmpEmblem(prof.profileEmblem||'none');
    setBioTmp(prof.bio||'');
    setProIntroTmp(prof.proIntro||'');
    setSocialTmp(nm.socialLinks);
  };
  const logProfileScroll=e=>{
    const now=Date.now();
    if(now-profileScrollLogAtRef.current<300)return;
    profileScrollLogAtRef.current=now;
  };
  const hasDraftChanges=(
    tmpColor!==(prof.color||PROF_COLORS[0])||
    tmpAnim!==(prof.animation||'none')||
    tmpBg!==(prof.profileTheme||'none')||
    tmpFrame!==(prof.frameStyle||'none')||
    tmpAccent!==(prof.accentStyle||'none')||
    tmpEmblem!==(prof.profileEmblem||'none')||
    (bioTmp||'')!==(prof.bio||'')||
    (proIntroTmp||'')!==(prof.proIntro||'')||
    (socialTmp.instagram||'')!==((prof.socialLinks||{}).instagram||'')||
    (socialTmp.tiktok||'')!==((prof.socialLinks||{}).tiktok||'')||
    (socialTmp.website||'')!==((prof.socialLinks||{}).website||'')||
    (socialTmp.youtube||'')!==((prof.socialLinks||{}).youtube||'')||
    (socialTmp.facebook||'')!==((prof.socialLinks||{}).facebook||'')||
    (socialTmp.x||'')!==((prof.socialLinks||{}).x||'')
  );
  const saveProfileDraft=async()=>{
    if(!hasDraftChanges||profileSaveState==='saving')return;
    setProfileSaveState('saving');
    await save({
      color:tmpColor,
      animation:tmpAnim,
      profileTheme:tmpBg,
      frameStyle:tmpFrame,
      accentStyle:tmpAccent,
      profileEmblem:tmpEmblem,
      bio:(bioTmp||'').trim(),
      proIntro:(proIntroTmp||'').trim(),
      socialLinks:{
        instagram:(socialTmp.instagram||'').trim(),
        tiktok:(socialTmp.tiktok||'').trim(),
        website:(socialTmp.website||'').trim(),
        youtube:(socialTmp.youtube||'').trim(),
        facebook:(socialTmp.facebook||'').trim(),
        x:(socialTmp.x||'').trim(),
      },
    });
    setProfileSaveState('saved');
    setTimeout(()=>setProfileSaveState('idle'),1800);
  };
  useEffect(()=>{
    if(profileSaveState==='saving')return;
    if(hasDraftChanges)setProfileSaveState('dirty');
    else if(profileSaveState==='dirty')setProfileSaveState('idle');
  },[hasDraftChanges,profileSaveState]);
  const tabPaneFx={opacity:editTabAnimating?0.72:1,transform:editTabAnimating?'translateY(4px)':'translateY(0)',transition:'opacity .18s ease, transform .18s ease'};
  const discoveryMockRecipe=useMemo(()=>({
    id:'__profile_discovery_preview__',
    title:lang==='pl'?'Tiramisu z truskawkami':'Strawberry tiramisu',
    titleEN:'Strawberry tiramisu',
    meatType:'other',
    timeMinutes:28,
    likes:[1,2,3],
    ratings:{},
    authorId:sess?.id,
    authorName:sess?.username||'Chef',
    authorCardMeta:{
      profileTheme:livePreviewProfile.profileTheme,
      frameStyle:livePreviewProfile.frameStyle,
      accentStyle:livePreviewProfile.accentStyle,
      color:livePreviewProfile.color,
      animation:livePreviewProfile.animation,
      profileEmblem:livePreviewProfile.profileEmblem,
      avatar:livePreviewProfile.avatar,
    },
  }),[lang,sess?.id,sess?.username,livePreviewProfile]);
  const discoveryChefChrome=useMemo(
    ()=>
      getAuthorCardChrome({
        profileMeta:pickAuthorCardMeta({
          profileTheme:livePreviewProfile.profileTheme,
          frameStyle:livePreviewProfile.frameStyle,
          accentStyle:livePreviewProfile.accentStyle,
          color:livePreviewProfile.color,
          animation:livePreviewProfile.animation,
          profileEmblem:livePreviewProfile.profileEmblem,
          avatar:livePreviewProfile.avatar,
        }),
        C,
        density:'preview',
        reducedMotion:previewReducedMotion,
      }),
    [C,livePreviewProfile,previewReducedMotion],
  );
  return(<div ref={profileRootRef} style={{flex:1,minHeight:0,overflow:'hidden',WebkitOverflowScrolling:'touch',display:'flex',flexDirection:'column',gap:0,color:C.tx}} onScroll={isMobileProfile?logProfileScroll:undefined}>
    {/* RIGHT MAIN */}
    <div style={{flex:1,minHeight:0,overflowY:'auto',padding:isMobileProfile?'14px 12px':'20px 24px',display:'grid',gridAutoRows:'max-content',alignContent:'start',gap:20,background:C.bg}}>
      {!isEditingProfile&&(
      <div style={{maxWidth:820,width:'100%',marginLeft:'auto',marginRight:'auto'}}>
        <ProfileHeroCard C={C} lang={lang} username={sess?.username||'Chef'} profile={livePreviewProfile} tierLabel={tier==='family'?'':TIERS[tier]?.label} tierColor={TIERS[tier]?.color} isAdmin={!!sess?.isAdmin} isModerator={isSelfModerator} isFamily={tier==='family'} streak={heroStreak} seasonRankLabel={heroSeasonRankLabel} followerCount={(profileMeta.followers||[]).length} stats={{recipes:priv.length,likes:totalLikes,rating:avgRating||'—'}}/>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:8,marginTop:12}}>
          <div style={{fontSize:12,color:C.mu,textAlign:'center'}}>
            {lang==='pl'
              ?`${mutualFollowCount} wzajemnych obserwacji · ${(profileMeta.followers||[]).length} obserwujących · ${(profileMeta.following||[]).length} obserwowanych`
              :`${mutualFollowCount} mutual · ${(profileMeta.followers||[]).length} followers · ${(profileMeta.following||[]).length} following`}
          </div>
          <button type="button" onClick={()=>{
            try{
              const u=new URL(window.location.href);
              u.searchParams.set('user',encodeURIComponent(sess?.username||''));
              void navigator.clipboard.writeText(u.toString());
              onShellToast?.({type:'ok',text:lang==='pl'?'Skopiowano link do profilu.':'Profile link copied.'});
            }catch{onShellToast?.({type:'warn',text:lang==='pl'?'Nie udało się skopiować.':'Could not copy.'});}
          }} style={{background:`${C.bl}14`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:9,padding:'7px 14px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:700}}>
            {lang==='pl'?'Kopiuj link do profilu':'Copy profile link'}
          </button>
        </div>
      </div>
      )}
      {isEditingProfile&&(
      <>
      <div style={{display:'flex',flexDirection:isMobileProfile?'column':'row',gap:16,alignItems:'stretch',flexWrap:'wrap',maxWidth:920,width:'100%',marginLeft:'auto',marginRight:'auto'}}>
        <div style={{flex:isMobileProfile?'none':1,minWidth:0}}>
          <div style={{fontSize:10,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.07em',fontWeight:800}}>{lang==='pl'?'Układ na pełnym profilu':'Full profile layout'}</div>
          <ProfileHeroCard C={C} lang={lang} username={sess?.username||'Chef'} profile={livePreviewProfile} tierLabel={tier==='family'?'':TIERS[tier]?.label} tierColor={TIERS[tier]?.color} isAdmin={!!sess?.isAdmin} isModerator={isSelfModerator} isFamily={tier==='family'} streak={heroStreak} seasonRankLabel={heroSeasonRankLabel} followerCount={(profileMeta.followers||[]).length} stats={{recipes:priv.length,likes:totalLikes,rating:avgRating||'—'}}/>
        </div>
        <div style={{width:isMobileProfile?'100%':328,flexShrink:0,maxWidth:'100%'}}>
          <div style={{fontSize:10,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.07em',fontWeight:800}}>{lang==='pl'?'Podgląd na żywo':'Live preview'}</div>
          <ProfileHeroCard C={C} lang={lang} username={sess?.username||'Chef'} profile={livePreviewProfile} compact tierLabel={tier==='family'?'':TIERS[tier]?.label} tierColor={TIERS[tier]?.color} isAdmin={!!sess?.isAdmin} isModerator={isSelfModerator} isFamily={tier==='family'} streak={heroStreak} seasonRankLabel={heroSeasonRankLabel} followerCount={(profileMeta.followers||[]).length} stats={{recipes:priv.length,likes:totalLikes,rating:avgRating||'—'}}/>
        </div>
      </div>
      <div style={{maxWidth:920,width:'100%',marginLeft:'auto',marginRight:'auto'}} data-testid="profile-discovery-preview">
        <div style={{fontSize:10,color:C.mu,marginBottom:8,textTransform:'uppercase',letterSpacing:'0.07em',fontWeight:800}}>{lang==='pl'?'Karty w odkrywaniu':'Discovery cards'}</div>
        <div style={{display:'flex',flexDirection:isMobileProfile?'column':'row',gap:16,alignItems:'flex-start',flexWrap:'wrap'}}>
          <div style={{flex:isMobileProfile?'none':1,minWidth:0,width:isMobileProfile?'100%':280,maxWidth:'100%'}}>
            <RCard C={C} t={t} r={discoveryMockRecipe} lang={lang} isPub idx={0} showAd={false} dark={false} onClick={()=>{}} onViewUser={null} getRecipeTitleForLang={(rec,lng)=>(lng==='pl'?rec.title:rec.titleEN||rec.title)} themeDensity="preview"/>
          </div>
          <div style={{width:isMobileProfile?'100%':112,flexShrink:0}}>
            <div style={{fontSize:10,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:700}}>{lang==='pl'?'Top kucharz':'Top chef'}</div>
            <div style={{...discoveryChefChrome.shell,position:'relative',borderRadius:10,padding:'10px 8px',textAlign:'center'}}>
              {discoveryChefChrome.shellOverlay?<div style={{...discoveryChefChrome.shellOverlay,borderRadius:10}} aria-hidden/>:null}
              {discoveryChefChrome.glossOverlay?<div style={{...discoveryChefChrome.glossOverlay,borderRadius:10}} aria-hidden/>:null}
              <div style={{position:'relative',zIndex:1}}>
                <div style={{fontSize:24,marginBottom:4}}>🥇</div>
                <div style={{fontWeight:700,fontSize:11,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',...discoveryChefChrome.title}}>{sess?.username||'Chef'}</div>
                <div style={{fontSize:9,color:C.mu,marginTop:2}}>{priv.length} {lang==='pl'?'przepisów':'recipes'}</div>
                <div style={{fontSize:9,color:C.rd}}>❤️ {totalLikes}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
      {pendingPerkActivation>0&&<div style={{background:`${C.pu}12`,border:`1px solid ${C.pu}33`,borderRadius:12,padding:'10px 12px'}}>
        <div style={{fontSize:12,color:C.pu,fontWeight:700,marginBottom:8}}>
          {lang==='pl'
            ?`Masz ${pendingPerkActivation} now${pendingPerkActivation===1?'y perk':'e perki'} do aktywacji`
            :`You have ${pendingPerkActivation} new perk${pendingPerkActivation===1?'':'s'} to activate`}
        </div>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
          {profileMeta.frameStyle==='none'&&firstUnlockedFrame!=='none'&&<button onClick={()=>save({frameStyle:firstUnlockedFrame})} style={{background:C.dim,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{lang==='pl'?'Aktywuj ramkę':'Activate frame'}</button>}
          {profileMeta.accentStyle==='none'&&firstUnlockedAccent!=='none'&&<button onClick={()=>save({accentStyle:firstUnlockedAccent})} style={{background:C.dim,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{lang==='pl'?'Aktywuj akcent':'Activate accent'}</button>}
          {profileMeta.profileEmblem==='none'&&firstUnlockedEmblem!=='none'&&<button onClick={()=>save({profileEmblem:firstUnlockedEmblem})} style={{background:C.dim,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{lang==='pl'?'Aktywuj emblemat':'Activate emblem'}</button>}
          <button onClick={()=>openProfileEditor('visuals')} style={{background:`${C.am}22`,color:C.am,border:`1px solid ${C.am}55`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:700}}>{lang==='pl'?'Personalizacja':'Personalize'}</button>
        </div>
      </div>}
      {!isEditingProfile&&<div style={{display:'flex',flexDirection:'column',gap:10,width:'100%'}}>
        <button type="button" onClick={()=>openProfileEditor('identity')} style={{width:'100%',boxSizing:'border-box',background:`${C.bl}16`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:9,padding:'10px 12px',cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:FB}}>
          {lang==='pl'?'Edycja profilu':'Edit profile'}
        </button>
        <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
          {[
            {id:'app_theme',icon:'🎨',label:lang==='pl'?'Motyw aplikacji':'App theme',testId:'app-theme-picker'},
            {id:'collections',icon:'📚',label:lang==='pl'?'Kolekcje':'Collections'},
            {id:'planner',icon:'📅',label:lang==='pl'?'Planer':'Planner'},
            {id:'diet',icon:'🥗',label:lang==='pl'?'Dieta':'Diet'},
            {id:'goals',icon:'🎯',label:lang==='pl'?'Cele':'Goals'},
            {id:'achievements',icon:'🏆',label:lang==='pl'?'Osiągnięcia':'Achievements'},
            {id:'settings',icon:'⚙️',label:lang==='pl'?'Ustawienia':'Settings'},
            ...(sess?.isAdmin&&typeof onOpenProfileAdmin==='function'?[{id:'admin_panel',icon:'🛡️',label:lang==='pl'?'Panel admina':'Admin panel'}]:[]),
          ].map(tool=>(
            <button
              key={tool.id}
              type="button"
              data-testid={tool.testId}
              onClick={()=>{
                if(tool.id==='admin_panel'){onOpenProfileAdmin();return;}
                setActiveMainTool(cur=>cur===tool.id?null:tool.id);
              }}
              style={{background:activeMainTool===tool.id?`${C.am}20`:C.dim,color:activeMainTool===tool.id?C.am:C.tx,border:`1px solid ${activeMainTool===tool.id?C.am+'55':C.bd}`,borderRadius:9,padding:'8px 11px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:700}}
            >
              {tool.icon} {tool.label}
            </button>
          ))}
        </div>
        {activeMainTool==='app_theme'&&typeof onPickAppTheme==='function'&&appThemePickerValue!=null&&(
          <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px'}}>
            <AppThemePickerContent
              C={C}
              lang={lang}
              tier={tier}
              shopSnapshot={shopSnapshotThemes}
              appTheme={appThemePickerValue}
              variant="full"
              onPick={onPickAppTheme}
              contentTestId="app-theme-section-content"
            />
          </div>
        )}
        {activeMainTool==='collections'&&<CollectionsMdl embedded C={C} t={t} recipes={[...priv,...pub.filter(r=>r.authorId===sess?.id)].filter((r,i,arr)=>arr.findIndex(x=>x.id===r.id)===i)} lang={lang} onClose={()=>setActiveMainTool(null)} onSelect={r=>onSelRecipe&&onSelRecipe(r,priv.some(p=>p.id===r.id)?'pr':'pub')}/>}
        {activeMainTool==='planner'&&<MealPlannerMdl embedded C={C} t={t} lang={lang} recipes={[...priv,...pub]} shoppingRecipeIds={new Set((shopList||[]).map(r=>r.id))} onAddPlannedToShopping={onAddPlannedToShopping} onClose={()=>setActiveMainTool(null)} onSelectRecipe={r=>onSelRecipe&&onSelRecipe(r,priv.some(p=>p.id===r.id)?'pr':'pub')}/>}
        {activeMainTool==='diet'&&<DietPrefsMdl embedded C={C} t={t} lang={lang} onClose={()=>setActiveMainTool(null)}/>}
        {activeMainTool==='goals'&&<NutritionGoalsMdl embedded C={C} t={t} onClose={()=>setActiveMainTool(null)}/>}
        {activeMainTool==='achievements'&&<GamMdl embedded C={C} t={t} sess={sess} pub={pub} onClose={()=>setActiveMainTool(null)}/>}
        {activeMainTool==='settings'&&<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'12px 14px',display:'flex',flexDirection:'column',gap:12}}>
          <div style={{fontWeight:700,fontSize:14,color:C.tx}}>{lang==='pl'?'Ustawienia konta':'Account settings'}</div>
          <div style={{fontSize:12,color:C.mu,lineHeight:1.5}}>
            {lang==='pl'?'E-mail (logowanie):':'Sign-in email:'}{' '}
            <strong style={{color:C.tx}}>{sess?.email||'—'}</strong>
          </div>
          <div style={{borderBottom:`1px solid ${C.bd}`,paddingBottom:12}}>
            <Lb C={C} ch={lang==='pl'?'Biuletyn':'Newsletter'}/>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginTop:6,marginBottom:8}}>
              <span style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Status zapisu:':'Subscription status:'}</span>
              <span style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:11,color:sess?.newsletter?C.gr:C.mu,fontWeight:700,background:sess?.newsletter?`${C.gr}16`:C.dim,border:`1px solid ${sess?.newsletter?C.gr+'44':C.bd}`,borderRadius:999,padding:'3px 8px'}}>{sess?.newsletter?(lang==='pl'?'Aktywny':'Active'):(lang==='pl'?'Nieaktywny':'Inactive')}</span>
            </div>
            <div style={{fontSize:11,color:C.mu,lineHeight:1.5,marginBottom:8}}>{lang==='pl'?'Zapis na biuletyn: inspiracje, poradniki i bonusy dla użytkowników.':'Newsletter: inspiration, guides, and bonuses for members.'}</div>
            {!sess?.newsletter
              ?<button disabled={newsletterBusy} onClick={()=>setNewsletterDialogMode('enable')} style={{width:'100%',background:newsletterBusy?C.dim:`${C.gr}18`,color:newsletterBusy?C.mu:C.gr,border:`1px solid ${C.gr}44`,borderRadius:10,padding:'8px 11px',cursor:newsletterBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>{newsletterBusy?(lang==='pl'?'Zapisywanie...':'Saving...'):(lang==='pl'?'Włącz biuletyn':'Enable newsletter')}</button>
              :<button disabled={newsletterBusy} onClick={()=>setNewsletterDialogMode('disable')} style={{width:'100%',background:newsletterBusy?C.dim:`${C.rd}12`,color:newsletterBusy?C.mu:C.rd,border:`1px solid ${C.rd}44`,borderRadius:10,padding:'8px 11px',cursor:newsletterBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>{newsletterBusy?(lang==='pl'?'Wyłączanie...':'Disabling...'):(lang==='pl'?'Wyłącz biuletyn':'Disable newsletter')}</button>}
            {!!newsletterMsg&&<div style={{fontSize:11,color:newsletterMsg.startsWith('✅')?C.gr:C.rd,marginTop:7}}>{newsletterMsg}</div>}
          </div>
          <div>
            <Lb C={C} ch={lang==='pl'?'Prywatność':'Privacy'}/>
            <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:12,color:C.tx,marginTop:6}}>
              <input type="checkbox" checked={!!profileMeta.privacy?.ignoreFriendInvites} onChange={e=>save({privacy:{...profileMeta.privacy,ignoreFriendInvites:e.target.checked}})} style={{accentColor:C.am}}/>
              {lang==='pl'?'Ignoruj zaproszenia do znajomych / grup (nadchodzące)':'Ignore friend & group invites'}
            </label>
            <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:12,color:C.tx,marginTop:8}}>
              <input type="checkbox" checked={!!profileMeta.privacy?.ignoreDmFromStrangers} onChange={e=>save({privacy:{...profileMeta.privacy,ignoreDmFromStrangers:e.target.checked}})} style={{accentColor:C.am}}/>
              {lang==='pl'?'Blokuj PW od osób spoza listy znajomych':'Block DMs from people you do not follow'}
            </label>
            <div style={{fontSize:10,color:C.mu,marginTop:6,lineHeight:1.45}}>{lang==='pl'?'Flagi zapisane w profilu i synchronizowane z kontem.':'Stored in your profile and synced to your account.'}</div>
          </div>
          <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
            <Lb C={C} ch={lang==='pl'?'Zmiana hasła':'Change password'}/>
            <input type="password" value={settingsPwdNew} onChange={e=>setSettingsPwdNew(e.target.value)} autoComplete="new-password" placeholder={lang==='pl'?'Nowe hasło (min. 4 znaki)':'New password (min. 4 chars)'} style={{width:'100%',marginTop:6,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box'}}/>
            <input type="password" value={settingsPwd2} onChange={e=>setSettingsPwd2(e.target.value)} autoComplete="new-password" placeholder={lang==='pl'?'Powtórz hasło':'Repeat password'} style={{width:'100%',marginTop:6,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box'}}/>
            <button type="button" disabled={settingsPwdBusy||settingsPwdNew.length<4||settingsPwdNew!==settingsPwd2} onClick={async()=>{if(settingsPwdNew.length<4||settingsPwdNew!==settingsPwd2)return;setSettingsPwdBusy(true);setSettingsPwdMsg('');try{await updateAuthPassword(settingsPwdNew);setSettingsPwdMsg(lang==='pl'?'✓ Zapisano nowe hasło':'✓ Password saved');setSettingsPwdNew('');setSettingsPwd2('');}catch(err){setSettingsPwdMsg((lang==='pl'?'⚠️ ':'⚠️ ')+String(err?.message||err).slice(0,120));}finally{setSettingsPwdBusy(false);}}} style={{marginTop:8,background:settingsPwdNew.length>=4&&settingsPwdNew===settingsPwd2&&!settingsPwdBusy?C.gr:C.dim,color:settingsPwdNew.length>=4&&settingsPwdNew===settingsPwd2&&!settingsPwdBusy?'#000':C.mu,border:'none',borderRadius:8,padding:'8px 14px',cursor:settingsPwdNew.length>=4&&settingsPwdNew===settingsPwd2&&!settingsPwdBusy?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{settingsPwdBusy?(lang==='pl'?'Zapisywanie…':'Saving…'):(lang==='pl'?'Zapisz hasło':'Save password')}</button>
            {!!settingsPwdMsg&&<div style={{fontSize:11,color:settingsPwdMsg.startsWith('✓')?C.gr:C.rd,marginTop:6}}>{settingsPwdMsg}</div>}
          </div>
          <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
            <Lb C={C} ch={lang==='pl'?'Powiadomienia (preferencje)':'Notification preferences'}/>
            {['comments','dm','battle','groups'].map((key)=>(
              <label key={key} style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:12,color:C.tx,marginTop:6}}>
                <input type="checkbox" checked={profileMeta.notifications?.[key]!==false} onChange={e=>save({notifications:{...profileMeta.notifications,[key]:e.target.checked}})} style={{accentColor:C.am}}/>
                {key==='comments'?(lang==='pl'?'Komentarze do przepisów':'Recipe comments')
                  :key==='dm'?(lang==='pl'?'Prywatne wiadomości':'Direct messages')
                  :key==='battle'?(lang==='pl'?'Pojedynki / wyzwania':'Battles / challenges')
                  :(lang==='pl'?'Grupy społeczności':'Community groups')}
              </label>
            ))}
          </div>
          <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
            <Lb C={C} ch={lang==='pl'?'Sesje':'Sessions'}/>
            <button type="button" disabled={signOutAllBusy} onClick={async()=>{setSignOutAllBusy(true);setSettingsExtraMsg('');try{await signOutEverywhere();setSettingsExtraMsg(lang==='pl'?'Wylogowano na wszystkich urządzeniach.':'Signed out everywhere.');onSessionChange&&onSessionChange(null);}catch(e){setSettingsExtraMsg(String(e?.message||e).slice(0,120));}finally{setSignOutAllBusy(false);}}} style={{marginTop:8,background:signOutAllBusy?C.dim:`${C.rd}14`,color:signOutAllBusy?C.mu:C.rd,border:`1px solid ${C.rd}44`,borderRadius:8,padding:'8px 12px',cursor:signOutAllBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB,width:'100%'}}>
              {signOutAllBusy?(lang==='pl'?'Wylogowywanie…':'Signing out…'):(lang==='pl'?'Wyloguj wszędzie':'Sign out everywhere')}
            </button>
            <div style={{fontSize:10,color:C.mu,marginTop:6,lineHeight:1.45}}>{lang==='pl'?'Kończy sesje na innych urządzeniach; możesz też zmienić hasło powyżej.':'Ends other device sessions; you can also change password above.'}</div>
          </div>
          <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
            <Lb C={C} ch={lang==='pl'?'Zablokowani użytkownicy':'Blocked users'}/>
            {blocksLoading?<div style={{fontSize:11,color:C.mu}}>…</div>:(
              (blocksList||[]).length===0
                ?<div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Lista pusta.':'No blocks.'}</div>
                :<div style={{display:'flex',flexDirection:'column',gap:5}}>{blocksList.map(b=>(
                  <div key={b.blockedId} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
                    <span style={{fontSize:12,color:C.tx}}>{b.username||b.blockedId}</span>
                    <button type="button" onClick={async()=>{try{await unblockUser(b.blockedId);setBlocksList(prev=>prev.filter(x=>x.blockedId!==b.blockedId));onShellToast?.({type:'ok',text:lang==='pl'?'Odblokowano.':'Unblocked.'});}catch{onShellToast?.({type:'warn',text:lang==='pl'?'Nie udało się odblokować.':'Unblock failed.'});}}} style={{background:`${C.gr}14`,color:C.gr,border:`1px solid ${C.gr}44`,borderRadius:6,padding:'4px 8px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{lang==='pl'?'Odblokuj':'Unblock'}</button>
                  </div>
                ))}</div>
            )}
            <div style={{display:'flex',gap:6,marginTop:8,flexWrap:'wrap'}}>
              <input value={blockUsernameInput} onChange={e=>setBlockUsernameInput(e.target.value)} placeholder={lang==='pl'?'Nick do zablokowania…':'Username to block…'} style={{flex:1,minWidth:120,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 8px',fontSize:12,fontFamily:FB,outline:'none'}}/>
              <button type="button" onClick={async()=>{
                const q=blockUsernameInput.trim();
                if(q.length<2)return;
                try{
                  const rows=await getPublicProfilesByUsernames([q]);
                  const hit=rows?.[0];
                  if(!hit?.id){setSettingsExtraMsg(lang==='pl'?'Nie znaleziono użytkownika.':'User not found.');return;}
                  if(hit.id===sess?.id)return;
                  await blockUser(hit.id);
                  setBlocksList(prev=>{if(prev.some(p=>p.blockedId===hit.id))return prev;return [...prev,{blockedId:hit.id,username:hit.username}];});
                  setBlockUsernameInput('');
                  setSettingsExtraMsg(lang==='pl'?'Zablokowano.':'Blocked.');
                }catch{setSettingsExtraMsg(lang==='pl'?'Nie udało się zablokować.':'Block failed.');}
              }} style={{background:`${C.rd}14`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'6px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:700}}>{lang==='pl'?'Blokuj':'Block'}</button>
            </div>
          </div>
          <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
            <Lb C={C} ch={lang==='pl'?'Lokalizacja „domu” (okolica)':'Home location (nearby)'}/>
            <div style={{fontSize:11,color:C.mu,marginBottom:8,lineHeight:1.5}}>
              {lang==='pl'
                ?'Wpisz miasto albo kraj (np. Kraków, Białystok, Kair). Aplikacja zamieni to na punkt mapy do „kucharzy w okolicy”. Zmiana zapisu: co 7 dni (admin bez limitu).'
                :'Type a city or country; we turn it into a map point for “chefs nearby”. Re-save: once per 7 days (admins exempt).'}
            </div>
            {!setHomeGeoAdvanced?(
              <input value={setHomePlaceStr} onChange={e=>setSetHomePlaceStr(e.target.value)} placeholder={lang==='pl'?'np. Kraków, Warszawa, Kair…':'e.g. Kraków, Cairo, London…'} style={{width:'100%',boxSizing:'border-box',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'8px 10px',fontSize:13,fontFamily:FB,marginBottom:8}}/>
            ):(
              <div style={{display:'flex',flexWrap:'wrap',gap:8,marginBottom:8,alignItems:'flex-end'}}>
                <label style={{display:'flex',flexDirection:'column',gap:4,flex:'1 1 120px',fontSize:11,color:C.mu}}>
                  {lang==='pl'?'Szer. (lat)':'Lat'}
                  <input value={setHomeLatStr} onChange={e=>setSetHomeLatStr(e.target.value)} placeholder="52.23" inputMode="decimal" style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'6px 8px',fontSize:12,fontFamily:FB}}/>
                </label>
                <label style={{display:'flex',flexDirection:'column',gap:4,flex:'1 1 120px',fontSize:11,color:C.mu}}>
                  {lang==='pl'?'Dł. (lng)':'Lng'}
                  <input value={setHomeLngStr} onChange={e=>setSetHomeLngStr(e.target.value)} placeholder="21.01" inputMode="decimal" style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'6px 8px',fontSize:12,fontFamily:FB}}/>
                </label>
              </div>
            )}
            <button type="button" onClick={()=>setSetHomeGeoAdvanced(a=>!a)} style={{background:'transparent',color:C.bl,border:'none',cursor:'pointer',fontSize:11,fontFamily:FB,textDecoration:'underline',marginBottom:10,padding:0}}>
              {setHomeGeoAdvanced?(lang==='pl'?'← Wpisz nazwę miejsca':'← Use place name'):(lang==='pl'?'Zaawansowane: wpisz współrzędne ręcznie':'Advanced: enter coordinates')}
            </button>
            <label style={{display:'flex',alignItems:'flex-start',gap:8,cursor:'pointer',fontSize:12,color:C.tx,lineHeight:1.45}}>
              <input type="checkbox" checked={setHomeDisc} onChange={e=>setSetHomeDisc(e.target.checked)} style={{marginTop:3,accentColor:C.am}}/>
              <span>{lang==='pl'?'Pokazuj mnie na liście „kucharzy w okolicy”.':'Show me on the nearby chefs list.'}</span>
            </label>
            <label style={{display:'flex',alignItems:'flex-start',gap:8,cursor:'pointer',fontSize:12,color:C.tx,lineHeight:1.45,marginTop:8}}>
              <input type="checkbox" checked={setHomeConsent} onChange={e=>setSetHomeConsent(e.target.checked)} style={{marginTop:3,accentColor:C.am}}/>
              <span>{lang==='pl'?'Zgoda na zapis punktu na serwerze (wymagana przy pierwszym ustawieniu).':'Consent to save the map point on the server (required first time).'}</span>
            </label>
            <button type="button" disabled={setHomeBusy} onClick={async()=>{
              setSetHomeBusy(true);setSettingsExtraMsg('');
              try{
                let lat; let lng;
                if(!setHomeGeoAdvanced){
                  const q=setHomePlaceStr.trim();
                  if(q.length<2){setSettingsExtraMsg(lang==='pl'?'Wpisz co najmniej 2 znaki (np. miasto).':'Type at least 2 characters.');return;}
                  const g=await geocodePlaceName(q,{lang});
                  lat=g.lat; lng=g.lng;
                }else{
                  lat=parseFloat(setHomeLatStr); lng=parseFloat(setHomeLngStr);
                }
                if(!Number.isFinite(lat)||!Number.isFinite(lng)){setSettingsExtraMsg(lang==='pl'?'Nieprawidłowe współrzędne.':'Invalid coordinates.');return;}
                await profileSetHomeLocation({lat,lng,discoverable:setHomeDisc,consent:setHomeConsent});
                setSettingsExtraMsg(lang==='pl'?'✓ Zapisano lokalizację.':'✓ Location saved.');
              }catch(e){
                const c=e?.code;
                if(c==='location_cooldown')setSettingsExtraMsg(lang==='pl'?'Możesz zmienić punkt za max. 7 dni.':'Pin change allowed once per 7 days.');
                else if(c==='not_found')setSettingsExtraMsg(lang==='pl'?'Nie znaleziono miejsca — sprawdź pisownię lub użyj trybu zaawansowanego.':'Place not found — check spelling or use advanced.');
                else if(c==='query_too_short')setSettingsExtraMsg(lang==='pl'?'Zbyt krótka nazwa.':'Query too short.');
                else if(c==='geocoder_http')setSettingsExtraMsg(lang==='pl'?'Usługa geokodowania chwilowo niedostępna — spróbuj za chwilę lub wpisz współrzędne.':'Geocoder unavailable — try again or use advanced.');
                else setSettingsExtraMsg(String(e?.message||e).slice(0,120));
              }finally{setSetHomeBusy(false);}
            }} style={{marginTop:8,background:setHomeBusy?C.dim:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:8,padding:'8px 12px',cursor:setHomeBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB,width:'100%'}}>
              {setHomeBusy?(lang==='pl'?'Zapisywanie…':'Saving…'):(lang==='pl'?'Zapisz lokalizację':'Save location')}
            </button>
          </div>
          <div style={{borderTop:`1px solid ${C.bd}`,paddingTop:12}}>
            <Lb C={C} ch={lang==='pl'?'Dane i konto':'Data & account'}/>
            <button type="button" disabled={dataExportBusy} onClick={async()=>{setDataExportBusy(true);setSettingsExtraMsg('');try{const data=await exportUserDataViaEdge();const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`kuchniai-export-${sess?.id?.slice(0,8)||'data'}.json`;a.click();URL.revokeObjectURL(a.href);setSettingsExtraMsg(lang==='pl'?'✓ Pobrano eksport.':'✓ Export downloaded.');}catch{setSettingsExtraMsg(lang==='pl'?'Eksport wymaga wdrożonej funkcji Edge (export-user-data).':'Export needs deployed export-user-data Edge function.');}finally{setDataExportBusy(false);}}} style={{width:'100%',marginBottom:8,background:dataExportBusy?C.dim:`${C.bl}14`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:8,padding:'8px 12px',cursor:dataExportBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>
              {dataExportBusy?(lang==='pl'?'Generowanie…':'Working…'):(lang==='pl'?'Pobierz moje dane (JSON)':'Download my data (JSON)')}
            </button>
            <button type="button" disabled={dataDeleteBusy} onClick={async()=>{
              if(!window.confirm(lang==='pl'?'Na pewno usunąć konto? Tej operacji nie cofniesz.':'Permanently delete your account? This cannot be undone.'))return;
              setDataDeleteBusy(true);setSettingsExtraMsg('');
              try{
                await deleteAccountViaEdge();
                setSettingsExtraMsg(lang==='pl'?'Konto usunięte.':'Account deleted.');
                onSessionChange&&onSessionChange(null);
              }catch{setSettingsExtraMsg(lang==='pl'?'Usuwanie wymaga funkcji Edge i klucza service role.':'Deletion needs Edge function + service role.');}
              finally{setDataDeleteBusy(false);}
            }} style={{width:'100%',background:dataDeleteBusy?C.dim:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:8,padding:'8px 12px',cursor:dataDeleteBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>
              {dataDeleteBusy?(lang==='pl'?'Usuwanie…':'Deleting…'):(lang==='pl'?'Usuń moje konto':'Delete my account')}
            </button>
          </div>
          {!!settingsExtraMsg&&<div style={{fontSize:11,color:settingsExtraMsg.startsWith('✓')?C.gr:C.mu,marginTop:4}}>{settingsExtraMsg}</div>}
        </div>}
      </div>}

    {isEditingProfile && (
      <div style={{width:'100%',minWidth:0}}>
      <div style={{width:'100%',minWidth:0,background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:isMobileProfile?'12px':'14px',display:'flex',flexDirection:'column',gap:16}}>
        <div style={{display:'flex',flexDirection:'column',gap:16,minWidth:0}}>
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            {[
              ['identity',lang==='pl'?'Tożsamość':'Identity'],
              ['visuals',lang==='pl'?'Wygląd':'Visuals'],
              ['content',lang==='pl'?'Content':'Content'],
              ['premium',lang==='pl'?'Perki':'Perks'],
            ].map(([id,label])=>(
              <button key={id} onClick={()=>setEditTab(id)} style={{background:editTab===id?`${C.am}22`:C.dim,color:editTab===id?C.am:C.mu,border:`1px solid ${editTab===id?C.am+'55':C.bd}`,borderRadius:999,padding:'5px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:700}}>
                {label}
              </button>
            ))}
          </div>
          {editTab==='identity'&&<div style={{display:'flex',flexDirection:'column',gap:12,...tabPaneFx}}>
            <div>
              <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{t.unameChangeT||'Zmień nick'}</div>
              <div style={{fontSize:10,color:unameCnt===0?C.gr:C.am,marginBottom:5}}>{unameCnt===0?(t.unameFree||'Pierwsza zmiana: gratis'):(t.unamePaid||'Kolejna zmiana: 2 zł')}</div>
              <div style={{display:'flex',gap:4}}>
                <input value={unameNew} onChange={e=>setUnameNew(e.target.value)} placeholder={t.unameNew||'Nowy nick...'} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'5px 8px',fontSize:12,fontFamily:FB,outline:'none'}}/>
                <button disabled={unameSaving||unameNew.trim().length<3} onClick={async()=>{const name=unameNew.trim();if(name.length<3){setUnameMsg(t.unameErr||'Nick za krótki');return;}setUnameSaving(true);try{const cnt=getUnameCnt();if(cnt>0){const ok=window.confirm(`Zmiana nicku kosztuje 2 zł. Kontynuować?\n(W wersji demo – symulacja)`);if(!ok){setUnameSaving(false);return;}}await updateUsername(sess.id,name);saveUnameCnt(cnt+1);setUnameCnt(cnt+1);setUnameMsg(t.unameOk||'✓ Zmieniono! Odśwież stronę.');setUnameNew('');}catch(e){setUnameMsg('⚠️ Błąd: '+String(e?.message||e).slice(0,50));}finally{setUnameSaving(false);}setTimeout(()=>setUnameMsg(''),4000);}} style={{background:unameNew.trim().length>=3?C.am:C.dim,color:unameNew.trim().length>=3?'#000':C.mu,border:'none',borderRadius:6,padding:'5px 9px',cursor:unameNew.trim().length>=3?'pointer':'default',fontSize:11,fontWeight:700,fontFamily:FB,flexShrink:0}}>{unameSaving?'...':t.unameChange||'Zmień'}</button>
              </div>
              {unameMsg&&<div style={{fontSize:10,color:unameMsg.includes('✓')?C.gr:C.rd,marginTop:3}}>{unameMsg}</div>}
            </div>
            <div>
              <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Avatar':'Avatar'}</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:6}}>
                {PROF_AVATAR_OPTIONS.map(a=><button key={a} onClick={()=>save({avatar:a})} style={{fontSize:20,background:prof.avatar===a?`${C.am}22`:'none',border:`1px solid ${prof.avatar===a?C.am:C.bd}`,cursor:'pointer',padding:'3px 5px',borderRadius:6,lineHeight:1}} title={a}>{a}</button>)}
              </div>
              <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
                {PERKS.filter(p=>p.cat==='avatar').map(p=>{const owned=superUnlock||hasPerk(p.id)||prof.avatar===p.value;return(<button key={p.id} onClick={()=>{if(owned){save({avatar:p.value});}else{onShellToast?.({type:'warn',text:lang==='pl'?`Kup perk "${p.name}" w Sklepie Perków (${p.price} zł)`:`Buy perk "${p.name}" in the Perk Shop (${p.price} PLN)`});}}} style={{fontSize:20,background:owned?(prof.avatar===p.value?`${C.am}22`:`${C.gr}11`):`${C.rd}08`,border:`1px solid ${owned?(prof.avatar===p.value?C.am:C.gr+'44'):C.bd+'55'}`,cursor:'pointer',padding:'3px 5px',borderRadius:6,lineHeight:1,position:'relative',opacity:owned?1:0.55}}>{p.icon}</button>);})}
              </div>
            </div>
            <div>
              <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>Bio</div>
              <textarea value={bioTmp} onChange={e=>setBioTmp(e.target.value.slice(0,120))} placeholder={lang==='pl'?'Krótki opis profilu (max 120 znaków)':'Short profile bio (max 120 chars)'} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,resize:'vertical',minHeight:70,boxSizing:'border-box',fontFamily:FB,outline:'none'}}/>
              <div style={{fontSize:10,color:C.mu,marginTop:4,textAlign:'right'}}>{bioTmp.length}/120</div>
              <div style={{fontSize:10,color:C.mu,marginTop:6}}>{lang==='pl'?'Zmiany zapiszesz na dole sekcji edycji.':'Changes are saved from the action bar below.'}</div>
            </div>
            
            <div>
              <Lb C={C} ch={t.profBadges||'Przypięte odznaki'}/>
              <div style={{fontSize:10,color:C.mu,marginBottom:5,lineHeight:1.35}}>{t.profPinHint||'Kliknij odznakę aby przypiąć ją do profilu'} ({(prof.pinnedBadges||[]).length}/{getBadgeSlots(tier)})</div>
              {availableBadges.length===0
                ?<div style={{fontSize:11,color:C.mu}}>{t.profNoBadges||'Zdobądź odznaki gotując przepisy!'}</div>
                :<div style={{display:'flex',flexWrap:'wrap',gap:4}}>{availableBadges.map(b=>{const pinned=prof.pinnedBadges||[];const isPinned=pinned.includes(b.id);return(<button key={b.id} onClick={()=>{let next;if(isPinned)next=pinned.filter(x=>x!==b.id);else if(pinned.length<getBadgeSlots(tier))next=[...pinned,b.id];else next=[...pinned.slice(1),b.id];save({pinnedBadges:next});}} title={b.name+' — '+b.desc} style={{background:isPinned?`${C.am}20`:C.dim,border:`2px solid ${isPinned?C.am:C.bd}`,borderRadius:8,padding:'5px 7px',cursor:'pointer',fontSize:18}}>{b.icon}</button>);})}</div>}
            </div>
            <div>
              <Lb C={C} ch={lang==='pl'?'Pro Intro':'Pro Intro'}/>
              <PremiumGate C={C} lang={lang} isUnlocked={isProTier} onUpgrade={openUpgrade}>
                <input disabled={!isProTier} value={proIntroTmp} onChange={e=>setProIntroTmp(e.target.value.slice(0,90))} placeholder={lang==='pl'?'Np. Specjalista od ramen i fermentacji':'E.g. Ramen & fermentation specialist'} style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                <div style={{fontSize:10,color:C.mu,marginTop:6}}>{lang==='pl'?'Zapis przez wspólny pasek akcji na dole.':'Saved via the shared action bar below.'}</div>
              </PremiumGate>
            </div>
            <div>
              <Lb C={C} ch={lang==='pl'?'Linki społecznościowe':'Social links'}/>
              <PremiumGate C={C} lang={lang} isUnlocked={isProTier} onUpgrade={openUpgrade}>
                <div style={{display:'grid',gap:6}}>
                  <input disabled={!isProTier} value={socialTmp.instagram||''} onChange={e=>setSocialTmp(s=>({...s,instagram:e.target.value.slice(0,64)}))} placeholder="Instagram" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.tiktok||''} onChange={e=>setSocialTmp(s=>({...s,tiktok:e.target.value.slice(0,64)}))} placeholder="TikTok" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.website||''} onChange={e=>setSocialTmp(s=>({...s,website:e.target.value.slice(0,140)}))} placeholder={lang==='pl'?'Strona / link':'Website / link'} style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.youtube||''} onChange={e=>setSocialTmp(s=>({...s,youtube:e.target.value.slice(0,140)}))} placeholder="YouTube" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.facebook||''} onChange={e=>setSocialTmp(s=>({...s,facebook:e.target.value.slice(0,140)}))} placeholder="Facebook" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.x||''} onChange={e=>setSocialTmp(s=>({...s,x:e.target.value.slice(0,140)}))} placeholder="X (Twitter)" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                </div>
                <div style={{fontSize:10,color:C.mu,marginTop:6}}>{lang==='pl'?'Zapis przez wspólny pasek akcji na dole.':'Saved via the shared action bar below.'}</div>
              </PremiumGate>
            </div>
          </div>}
          {editTab==='content'&&<div style={{display:'flex',flexDirection:'column',gap:12,...tabPaneFx}}>
            <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px'}}>
              <Lb C={C} ch={lang==='pl'?'Showcase przepisów':'Recipe showcase'}/>
              <div style={{fontSize:11,color:C.mu,marginBottom:8}}>{lang==='pl'?`Przypnij do ${maxFeaturedSlots} przepisów do wyróżnienia.`:`Pin up to ${maxFeaturedSlots} recipes to feature.`}</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {myPub.slice(0,16).map(r=>{
                  const featured=(profileMeta.featuredRecipeIds||[]).includes(r.id);
                  return <button key={r.id} onClick={()=>{const current=profileMeta.featuredRecipeIds||[];const next=featured?current.filter(x=>x!==r.id):(current.length<maxFeaturedSlots?[...current,r.id]:[...current.slice(1),r.id]);save({featuredRecipeIds:next});}} style={{background:featured?`${C.am}18`:C.dim,color:featured?C.am:C.tx,border:`1px solid ${featured?C.am+'55':C.bd}`,borderRadius:8,padding:'6px 8px',fontSize:11,cursor:'pointer',fontFamily:FB,maxWidth:220,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{featured?'⭐ ':'☆ '}{getRecipeTitleForLang(r,lang)}</button>;
                })}
              </div>
            </div>
            <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px'}}>
              <Lb C={C} ch={lang==='pl'?'Publiczne kolekcje':'Public collections'}/>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {localCols.map(col=>{
                  const current=profileMeta.publicCollections||[];
                  const included=current.some(c=>c.id===col.id);
                  return <button key={col.id} onClick={()=>{const next=included?current.filter(c=>c.id!==col.id):(current.length<5?[...current,{id:col.id,name:col.name,recipeIds:col.recipeIds||[]}]:[...current.slice(1),{id:col.id,name:col.name,recipeIds:col.recipeIds||[]}]);save({publicCollections:next});}} style={{background:included?`${C.bl}18`:C.dim,color:included?C.bl:C.tx,border:`1px solid ${included?C.bl+'55':C.bd}`,borderRadius:8,padding:'6px 8px',fontSize:11,cursor:'pointer',fontFamily:FB,maxWidth:220,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{included?'🌍 ':'◦ '}{col.name}</button>;
                })}
              </div>
            </div>
            
          </div>}
          
          
          
          {editTab==='premium'&&<div style={{display:'flex',flexDirection:'column',gap:10,...tabPaneFx}}>
            <div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Zakup i aktywacja perków premium w jednym miejscu.':'Purchase and activate premium perks in one place.'}</div>
            <PerkShopMdl C={C} t={t} lang={lang} sess={sess} embedded onPreviewPerkChange={onShopPreviewPerkChange} onPreviewPackageChange={onShopPreviewPackageChange} onBought={()=>{const next=normalizeProfileMeta(getProfApp(sess?.id));setProf(next);patchOwnRecipesAuthorCardMeta(setPub,sess?.id,next);}}/>
          </div>}
          
          {editTab==='visuals'&&<div style={{display:'flex',flexDirection:'column',gap:10,...tabPaneFx}}>
          <div style={{fontSize:12,fontWeight:700,color:C.tx}}>{lang==='pl'?'Nick i kolory':'Nickname & colors'}</div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Kolor':'Color'}</div><div style={{display:'flex',flexWrap:'wrap',gap:6}}>{PROF_COLORS.map(c=><button key={c} onClick={()=>setTmpColor(c)} style={{width:26,height:26,borderRadius:'50%',background:c,border:`3px solid ${tmpColor===c?C.tx:C.bd}`,cursor:'pointer',padding:0,boxSizing:'border-box',boxShadow:tmpColor===c?`0 0 8px ${c}`:'none'}} title={c}/>)}{PERKS.filter(p=>p.effect==='nick_color'&&(superUnlock||hasPerk(p.id))).map(p=><button key={p.id} onClick={()=>setTmpColor(p.value)} style={{width:26,height:26,borderRadius:'50%',background:p.value,border:`3px solid ${tmpColor===p.value?C.tx:C.bd}`,cursor:'pointer',padding:0,boxSizing:'border-box',boxShadow:tmpColor===p.value?`0 0 8px ${p.value}`:'none'}} title={p.name}/>)}</div></div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Animacja':'Animation'}</div><div style={{display:'flex',gap:5,flexWrap:'wrap'}}>{(()=>{const ba=[{id:'none',label:'brak'},{id:'glow',label:'glow'},{id:'rainbow',label:'rainbow'},{id:'pulse',label:'pulse'}];const pa=[{id:'fire',label:'🔥 fire',perkId:'nick_fire_anim'},{id:'galaxy',label:'🌌 galaxy',perkId:'nick_galaxy'}];const all=[...ba,...pa.filter(p=>superUnlock||hasPerk(p.perkId))];const locked=pa.filter(p=>!(superUnlock||hasPerk(p.perkId)));return(<>{all.map(a=><button key={a.id} onClick={()=>setTmpAnim(a.id)} style={{background:tmpAnim===a.id?`${C.am}22`:C.dim,color:tmpAnim===a.id?C.am:C.mu,border:`1px solid ${tmpAnim===a.id?C.am+'66':C.bd}`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:tmpAnim===a.id?700:400}}>{a.label}</button>)}{locked.map(a=><button key={a.id} onClick={()=>{onShowPerkShop&&onShowPerkShop();}} style={{background:C.dim,color:C.bd,border:`1px dashed ${C.bd}`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,opacity:0.5}}>{a.label} 🔒</button>)}</>);})()}</div></div>
          <div style={{fontSize:12,fontWeight:700,color:C.tx,marginTop:4}}>{lang==='pl'?'Tło i ramka karty profilu':'Profile card background & frame'}</div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Tło profilu':'Profile background'}</div><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{Object.entries(PROF_PAGE_THEMES).map(([id,meta])=>{const tr={free:0,newsletter:1,basic:2,premium:3,pro:4,family:5};const ur=tr[tier]||0;const rr=tr[meta.tier||'free']||0;const owned=meta.free||ur>=rr||hasPerk('th_'+id);const active=tmpBg===id;return(<button key={id} onClick={()=>{if(!owned){onShellToast?.({type:'warn',text:lang==='pl'?`Wymagany plan ${meta.tier}`:`Requires ${meta.tier} plan`});return;}setTmpBg(id);}} title={owned?meta.name:(hasPerk('th_'+id)?(lang==='pl'?`${meta.name} (sklep)`:`${meta.name} (shop)`):(lang==='pl'?`${meta.name} — wymaga planu ${meta.tier||''}`:`${meta.name} — needs ${meta.tier||'plan'}`))} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:3,background:active?`${C.am}22`:C.dim,border:`2px solid ${active?C.am:owned?C.bd:'#333'}`,borderRadius:8,padding:'6px 8px',cursor:owned?'pointer':'not-allowed',opacity:owned?1:0.45,minWidth:52}}><span style={{fontSize:20}}>{meta.icon}</span><span style={{fontSize:9,color:active?C.am:C.mu,maxWidth:52,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{meta.name.split(' ')[0]}</span></button>);})}</div></div>
          <div>
            <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Ramka profilu':'Profile frame'}</div>
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              {getProfileFrameCatalog().map(f=>{
                const avail=getProfileFrameAvailability(f.id,{tier,hasPerk});
                const active=tmpFrame===f.id;
                const reason=avail.reason==='free'?(lang==='pl'?'Darmowe':'Free')
                  :avail.reason==='subscription'?(lang==='pl'?'W planie':'Included in plan')
                  :avail.reason==='shop'?(lang==='pl'?'Kupione':'Purchased')
                  :avail.reason==='subscription_locked'?(lang==='pl'?`W planie ${f.tier}`:`Requires ${f.tier}`)
                  :(lang==='pl'?'Kup w sklepie':'Buy in shop');
                return <button key={f.id} onClick={()=>{if(!avail.available)return;setTmpFrame(f.id);}} title={reason} style={{background:active?`${C.am}22`:C.dim,color:active?C.am:(avail.available?C.mu:'#777'),border:`1px solid ${active?C.am+'66':avail.available?C.bd:'#444'}`,borderRadius:6,padding:'4px 10px',cursor:avail.available?'pointer':'not-allowed',fontSize:11,fontFamily:FB,opacity:avail.available?1:0.65}}>
                  {(f.label[lang]||f.label.pl)} {(!avail.available&&avail.reason==='shop_locked')?'🛒':''}
                </button>;
              })}
            </div>
          </div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Akcent profilu':'Profile accent'}</div><div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{[{id:'none',label:lang==='pl'?'brak':'none'},...PERKS.filter(p=>p.effect==='profile_accent'&&(superUnlock||hasPerk(p.id))).map(p=>({id:p.value,label:`${p.icon} ${p.name}`}))].map(a=><button key={a.id} onClick={()=>setTmpAccent(a.id)} style={{background:tmpAccent===a.id?`${C.am}22`:C.dim,color:tmpAccent===a.id?C.am:C.mu,border:`1px solid ${tmpAccent===a.id?C.am+'66':C.bd}`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{a.label}</button>)}</div></div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Emblemat':'Emblem'}</div><div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{[{id:'none',label:lang==='pl'?'brak':'none'},...PERKS.filter(p=>p.effect==='emblem_unlock'&&(superUnlock||hasPerk(p.id))).map(p=>({id:p.value,label:`${p.icon} ${p.name}`}))].map(e=><button key={e.id} onClick={()=>setTmpEmblem(e.id)} style={{background:tmpEmblem===e.id?`${C.am}22`:C.dim,color:tmpEmblem===e.id?C.am:C.mu,border:`1px solid ${tmpEmblem===e.id?C.am+'66':C.bd}`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{e.label}</button>)}</div></div>
          <div style={{fontSize:10,color:C.mu,marginTop:6}}>{lang==='pl'?'Personalizację zapiszesz na dole sekcji edycji.':'Personalization is saved from the action bar below.'}</div>
          </div>}
          <div style={{position:'sticky',bottom:0,zIndex:12,background:C.card,borderTop:`1px solid ${C.bd}`,marginTop:2,paddingTop:10,display:'flex',justifyContent:'flex-end',gap:8}}>
            <button onClick={()=>setIsEditingProfile(false)} style={{background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 12px',cursor:'pointer',fontSize:12,fontFamily:FB}}>
              {lang==='pl'?'Anuluj':'Cancel'}
            </button>
            <button onClick={saveProfileDraft} disabled={!hasDraftChanges||profileSaveState==='saving'} style={{background:(!hasDraftChanges||profileSaveState==='saving')?C.dim:C.am,color:(!hasDraftChanges||profileSaveState==='saving')?C.mu:'#000',border:'none',borderRadius:8,padding:'8px 12px',cursor:(!hasDraftChanges||profileSaveState==='saving')?'default':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>
              {profileSaveState==='saving'?(lang==='pl'?'Zapisywanie...':'Saving...'):(lang==='pl'?'Zapisz wszystkie zmiany':'Save all changes')}
            </button>
          </div>
        </div>
      </div>
      </div>
    )}
    </div>
    {newsletterDialogMode&&(
      <Mdl C={C} o={()=>setNewsletterDialogMode(null)} ti={newsletterDialogMode==='disable'?(lang==='pl'?'Potwierdź rezygnację':'Confirm unsubscribe'):(lang==='pl'?'Włącz biuletyn KuchniAI':'Enable KuchniAI newsletter')} mW={440}>
        <div style={{padding:16,display:'flex',flexDirection:'column',gap:10}}>
          <div style={{fontSize:13,color:C.tx,lineHeight:1.6,fontWeight:700}}>
            {newsletterDialogMode==='disable'
              ?(lang==='pl'?'Czy na pewno chcesz zrezygnować z biuletynu KuchniAI?':'Are you sure you want to unsubscribe from the KuchniAI newsletter?')
              :(lang==='pl'?'Zapisać się na biuletyn KuchniAI?':'Subscribe to the KuchniAI newsletter?')}
          </div>
          <div style={{background:newsletterDialogMode==='disable'?`${C.rd}10`:`${C.gr}10`,border:`1px solid ${newsletterDialogMode==='disable'?C.rd+'33':C.gr+'33'}`,borderRadius:9,padding:'8px 10px',fontSize:11,color:newsletterDialogMode==='disable'?C.rd:C.gr,lineHeight:1.5}}>
            {newsletterDialogMode==='disable'
              ?(lang==='pl'?'Po wyłączeniu nie będziemy już wysyłać tych wiadomości.':'After disabling, these emails will no longer be sent.')
              :(lang==='pl'?'Po zapisie od razu aktywujesz korzyści planu Newsletter.':'After subscribing, Newsletter tier benefits activate immediately.')}
          </div>
          <div style={{fontSize:12,color:C.mu,lineHeight:1.6}}>
            {lang==='pl'
              ?(newsletterDialogMode==='disable'?'Po rezygnacji przestaniesz otrzymywać maile z:':'W biuletynie KuchniAI otrzymasz m.in.:')
              :(newsletterDialogMode==='disable'?'After unsubscribing, you will stop receiving emails with:':'With the KuchniAI newsletter you will receive emails with:')}
          </div>
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            <span style={{fontSize:11,fontWeight:800,color:C.tx,background:`${C.am}1e`,border:`1px solid ${C.am}55`,borderRadius:999,padding:'3px 8px'}}>✨ {lang==='pl'?'Inspiracjami':'Inspiration'}</span>
            <span style={{fontSize:11,fontWeight:800,color:C.tx,background:`${C.bl}1e`,border:`1px solid ${C.bl}55`,borderRadius:999,padding:'3px 8px'}}>📘 {lang==='pl'?'Poradnikami':'Guides'}</span>
            <span style={{fontSize:11,fontWeight:800,color:C.tx,background:`${C.gr}1e`,border:`1px solid ${C.gr}55`,borderRadius:999,padding:'3px 8px'}}>🎁 {lang==='pl'?'Bonusami':'Bonuses'}</span>
          </div>
          <div style={{display:'flex',flexDirection:'column',gap:4}}>
            <div style={{fontSize:11,color:C.tx,lineHeight:1.5}}>• {lang==='pl'?'2 AI / dzień':'2 AI / day'}</div>
            <div style={{fontSize:11,color:C.tx,lineHeight:1.5}}>• {lang==='pl'?'10 ulubionych przepisów':'10 favorite recipes'}</div>
            <div style={{fontSize:11,color:C.tx,lineHeight:1.5}}>• {lang==='pl'?'Planer i cele żywieniowe':'Planner and nutrition goals'}</div>
          </div>
          <div style={{fontSize:11,color:C.mu,lineHeight:1.6}}>
            {lang==='pl'
              ?(newsletterDialogMode==='disable'
                ?'Jeśli masz plan Newsletter, konto wróci do planu Free.'
                :'Możesz zrezygnować w każdej chwili jednym kliknięciem w profilu.')
              :(newsletterDialogMode==='disable'
                ?'If your current plan is Newsletter, your account will return to Free.'
                :'You can unsubscribe anytime with one click in your profile.')}
          </div>
          <div style={{display:'flex',gap:8,justifyContent:'flex-end',marginTop:6}}>
            <button onClick={()=>setNewsletterDialogMode(null)} style={{background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:9,padding:'8px 12px',cursor:'pointer',fontSize:12,fontFamily:FB}}>
              {lang==='pl'?'Anuluj':'Cancel'}
            </button>
            <button disabled={newsletterBusy} onClick={newsletterDialogMode==='disable'?doNewsletterOptOut:doNewsletterOptIn} style={{background:newsletterBusy?C.dim:(newsletterDialogMode==='disable'?C.rd:C.gr),color:newsletterBusy?C.mu:'#fff',border:'none',borderRadius:9,padding:'8px 12px',cursor:newsletterBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB,minWidth:116}}>
              {newsletterBusy
                ?(newsletterDialogMode==='disable'?(lang==='pl'?'Wyłączanie...':'Disabling...'):(lang==='pl'?'Włączanie...':'Enabling...'))
                :(newsletterDialogMode==='disable'?(lang==='pl'?'Tak, wyłącz':'Yes, disable'):(lang==='pl'?'Tak, włącz':'Yes, enable'))}
            </button>
          </div>
        </div>
      </Mdl>
    )}
    {newsletterToast&&<div role="status" aria-live="polite" style={{position:'fixed',right:isMobileProfile?12:22,bottom:isMobileProfile?18:24,zIndex:4200,background:newsletterToast.type==='ok'?`${C.gr}f0`:`${C.rd}f0`,color:'#fff',border:`1px solid ${newsletterToast.type==='ok'?C.gr:C.rd}`,borderRadius:10,padding:'10px 12px',fontSize:12,fontWeight:700,boxShadow:'0 10px 28px rgba(0,0,0,0.35)',maxWidth:340}}>
      {newsletterToast.text}
    </div>}
  </div>);
}

/* ── APP ────────────────────────────────────────────────────── */
export default function App(){
  const initialShoppingState=getShoppingState();
  const [dark,setDark]=useState(true);
  const [appTheme,setAppTheme2]=useState(getAppTheme);
  const C=THEME_PALETTES[appTheme]||THEME_PALETTES[dark?'dark':'light'];
  const [lang,setLang]=useState(getAppLang);const t=T[lang];
  const [sess,setSess]=useState(null);
  const [appReady,setAppReady]=useState(false);
  const [view,setView]=useState('dis');
  const [discoverTab,setDiscoverTab]=useState('recipes');
  const [showProfileAdmin,setShowProfileAdmin]=useState(false);
  const [priv,setPriv]=useState([]);const [pub,setPub]=useState([]);const [favs,setFavs]=useState([]);
  const { selId, selT, setSelId, setSelT, resetSelection, openSelection } = useSelectionState();
  const [sort,setSort]=useState('new');
  const [srchFocused,setSrchFocused]=useState(false);
  const [aiHist,setAiHist]=useState([]);
  const [showAdd,setShowAdd]=useState(false);
  const {
    showNut,setShowNut,
    showCols,setShowCols,
    showPlan,setShowPlan,
    showDiet,setShowDiet,
    showGam,setShowGam,
    showHist,setShowHist,
    showNotif,setShowNotif,
    showChatFloat,setShowChatFloat,
    showAI,showMan,showAuth,aiCategory,manCategory,
    setShowAI,setShowMan,setShowAuth,setAiCategory,setManCategory,
    openAI,closeAI,openManual,closeManual,openAuth,closeAuth,
    showSub,setShowSub,
    showUpgrade,setShowUpgrade,
    showShop,setShowShop,
    showUnifiedShop,setShowUnifiedShop,
    showPerkShop,setShowPerkShop,
    showReport,setShowReport,
  } = useUnifiedModalState();
  const { ns, nc, setNs, setNc, clrNotif } = useNotificationsState({ sess, setShowNotif });
  const [dmUnreadHint,setDmUnreadHint]=useState(0);
  const [cookRecipe,setCookRecipe]=useState(null);
  useEffect(()=>{setCtxUid(sess?.id||'');},[sess?.id]);
  useEffect(()=>{setAppLang(lang);},[lang]);
  const [shopList,setShopList]=useState(initialShoppingState.recipes);
  const [shopChecked,setShopChecked]=useState(initialShoppingState.checked);
  const [perkShopKey,setPerkShopKey]=useState(0);
  const [shopPreviewPerkId,setShopPreviewPerkId]=useState(null);
  const [shopPreviewPackageId,setShopPreviewPackageId]=useState(null);
  const clearShopPreview=useCallback(()=>{setShopPreviewPerkId(null);setShopPreviewPackageId(null);},[]);
  const onPerkPurchasedFeedSync=useCallback(()=>{
    setPerkShopKey(k=>k+1);
    if(sess?.id){
      patchOwnRecipesAuthorCardMeta(setPub,sess.id,normalizeProfileMeta(getProfApp(sess.id)));
    }
  },[sess?.id,setPub]);
  const onShopPreviewPerkChange=useCallback((id)=>{setShopPreviewPerkId(id??null);if(id)setShopPreviewPackageId(null);},[]);
  const onShopPreviewPackageChange=useCallback((pkgId)=>{setShopPreviewPackageId(pkgId??null);if(pkgId)setShopPreviewPerkId(null);},[]);
  useEffect(()=>{clearShopPreview();},[sess?.id,clearShopPreview]);
  useEffect(()=>{
    let mounted=true;
    const maybeDropSession=async()=>{
      try{
        if(localStorage.getItem(LOGOUT_ON_RELOAD_KEY)!=='1')return;
      }catch{return;}
      try{await signOut();}catch{}
      try{localStorage.removeItem(LOGOUT_ON_RELOAD_KEY);}catch{}
      if(!mounted)return;
      setSess(null);
      setPriv([]);
      setFavs([]);
      setAiHist([]);
      setView('dis');
    };
    void maybeDropSession();
    return()=>{mounted=false;};
  },[]);
  useEffect(()=>{
    if(!sess?.id){setDmUnreadHint(0);return;}
    let alive=true;
    const refresh=async()=>{
      try{
        const convs=await getDirectConversations(sess.id);
        if(!alive)return;
        const readMap=getDMReadMap(sess.id);
        setDmUnreadHint(countUnreadConversations(convs||[],readMap,sess.id));
      }catch{
        if(!alive)return;
        setDmUnreadHint(0);
      }
    };
    refresh();
    const iv=setInterval(refresh,30000);
    return()=>{alive=false;clearInterval(iv);};
  },[sess?.id,showChatFloat]);
  useEffect(()=>{
    if(!sess?.id){setNc(0);return;}
    const myPublished=(pub||[]).filter(r=>r.authorId===sess.id);
    const commentUnread=myPublished.flatMap(r=>(r.comments||[]).filter(c=>c.userId!==sess.id&&new Date(c.createdAt).getTime()>ns)).length;
    const followingIds=(normalizeProfileMeta(getProfApp(sess?.id)).following||[]);
    const followingNew=getFollowingActivityEntries(pub,followingIds,ns).filter(r=>r._isNew).length;
    setNc(commentUnread+dmUnreadHint+followingNew);
  },[sess?.id,pub,ns,dmUnreadHint,setNc]);
  const {
    privOrder,
    dragOverId,
    getOrderedPriv,
    onDragStartRecipe,
    onDragOverRecipe,
    onDropRecipe,
    clearDragOverRecipe,
  } = useRecipeDnDOrder(priv);
  const [initialDMUser,setInitialDMUser]=useState(null);
  const [showOnboard,setShowOnboard]=useState(false);
  const [shellToast,setShellToast]=useState(null);
  useEffect(()=>{
    if(!shellToast?.text)return;
    const id=setTimeout(()=>setShellToast(null),4200);
    return()=>clearTimeout(id);
  },[shellToast]);
  const toggleShop=r=>{setShopList(sl=>sl.some(x=>x.id===r.id)?sl.filter(x=>x.id!==r.id):[...sl,r]);};
  const inShop=r=>shopList.some(x=>x.id===r?.id);
  const addPlannedToShopping=recIds=>{
    const ids=[...new Set((recIds||[]).filter(Boolean))];
    if(!ids.length){
      setShellToast({type:'warn',text:lang==='pl'?'Brak zaplanowanych przepisów do dodania.':'No planned recipes to add.'});
      return;
    }
    const allRecipes=[...priv,...pub];
    const byId=new Map(allRecipes.map(r=>[r.id,r]));
    let added=0;
    setShopList(prev=>{
      const has=new Set((prev||[]).map(r=>r.id));
      const next=[...prev];
      ids.forEach(id=>{
        if(has.has(id))return;
        const rec=byId.get(id);
        if(!rec)return;
        next.push(rec);
        has.add(id);
        added++;
      });
      return next;
    });
    if(added>0)setShellToast({type:'ok',text:lang==='pl'?`Dodano ${added} przepis(y) z planera do listy zakupów.`:`Added ${added} planned recipe(s) to shopping list.`});
    else setShellToast({type:'ok',text:lang==='pl'?'Wszystkie przepisy z planera są już na liście.':'All planned recipes are already in shopping list.'});
  };
  const [viewingUser,setViewingUser]=useState(null);const [viewingUserFull,setViewingUserFull]=useState(null);
  const openShop=()=>setShowUnifiedShop(true);
  const openDMWithUser=user=>{
    const normalized=normalizeOpenDMUser(user);
    if(!normalized?.username)return;
    setInitialDMUser(normalized);
    setShowChatFloat(true);
  };
  useEffect(()=>{
    if(!appReady||!sess?.id)return undefined;
    let cancel=false;
    (async()=>{
      let params;
      try{params=new URLSearchParams(window.location.search);}catch{return;}
      const raw=(params.get('user')||params.get('profile')||'').trim();
      if(!raw)return;
      if(raw.toLowerCase()===String(sess.username||'').toLowerCase()){
        const url=new URL(window.location.href);
        url.searchParams.delete('user');
        url.searchParams.delete('profile');
        window.history.replaceState({},'',url.pathname+url.search+url.hash);
        return;
      }
      const rows=await getPublicProfilesByUsernames([raw]);
      if(cancel||!rows?.[0])return;
      setViewingUserFull({id:rows[0].id,username:rows[0].username});
      const url=new URL(window.location.href);
      url.searchParams.delete('user');
      url.searchParams.delete('profile');
      window.history.replaceState({},'',url.pathname+url.search+url.hash);
    })();
    return()=>{cancel=true;};
  },[appReady,sess?.id,sess?.username]);
  const [dietPrefs,setDietPrefs]=useState(getPrefs);
  const [bootErr,setBootErr]=useState('');
  const [bootStatus,setBootStatus]=useState({publicFeed:'idle',session:'idle',userData:'idle'});
  const isMobile=useResponsiveLayout(BREAKPOINTS.md);
  useEffect(()=>{clearLegacyNewsFeedStorage();},[]);
  useEffect(()=>{saveShoppingState({recipes:shopList,checked:shopChecked});},[shopList,shopChecked]);

  useShoppingRemoteSync({
    appReady,
    userId: sess?.id,
    shopList,
    shopChecked,
    setShopList,
    setShopChecked,
  });

  useRecipesLiveSync({
    appReady,
    userId: sess?.id || null,
    setPriv,
    setPub,
  });

  useProfileCrossDeviceHydration({
    appReady,
    userId: sess?.id || null,
    setPub,
    syncProfileMetaToLocal,
  });

  useProfileMetaLiveSync({
    appReady,
    userId: sess?.id || null,
    setPub,
  });

  useLiveNotifications({
    appReady,
    sess,
    ns,
    setNc,
  });

  usePlannerPantryLiveSync({
    appReady,
    userId: sess?.id || null,
    savePlanLocal: savePlan,
    savePlanDoneLocal: savePlanDone,
    savePlanHistLocal: savePlanHist,
    saveShoppingStateLocal: saveShoppingState,
    setShopList,
    setShopChecked,
  });

  useAppBootstrap({
    archiveDayNut,
    syncProfileMetaToLocal,
    getPlanLocal:getPlan,
    getPlanDoneLocal:getPlanDone,
    getPlanHistLocal:getPlanHist,
    getShoppingStateLocal:getShoppingState,
    savePlanLocal:savePlan,
    savePlanDoneLocal:savePlanDone,
    savePlanHistLocal:savePlanHist,
    saveShoppingStateLocal:saveShoppingState,
    setPub,
    setSess,
    setView,
    setPriv,
    setFavs,
    setNs,
    setAiHist,
    setNc,
    setBootErr,
    setBootStatus,
    setAppReady,
    setShopList,
    setShopChecked,
    setSelId,
    setSelT,
  });
  useDirectMessagesMigration(sess);

  const {
    refPub,
    addPr,
    updPr,
    delPr,
    doShr,
    doUns,
  } = useRecipeActions({
    sess,
    setPub,
    setPriv,
    setSelId,
    setSelT,
    setView,
    prewarmEnglishRecipeTranslation,
  });

  const { doLg, doOut, onUpgraded } = useAppSessionActions({
    syncProfileMetaToLocal,
    getOnboarded,
    setSess,
    setView,
    setShowAuth,
    setPriv,
    setFavs,
    setNs,
    setAiHist,
    setShowOnboard,
    setSelId,
    setSelT,
    setNc,
    setShowSub,
  });
  const { updPub } = usePublicRecipeInteractions({
    pub,
    sess,
    setPub,
  });
  const tglFav=async id=>{
    if(favs.includes(id)){await removeFavorite(id);setFavs(f=>f.filter(x=>x!==id));}
    else{const ok=await canAddFav(sess,favs);if(!ok){setShowUpgrade('favs');return;}await addFavorite(id);setFavs(f=>[...f,id]);}};
  const aiDone=async r=>{
    const rec={...r,rating:null,notes:'',photo:null,isPublished:false,tags:r.tags||[]};
    const added=await addRecipe({...rec,authorName:sess.username});
    setPriv(p=>[added,...p]);
    openSelection(added.id,'pr');setView('my');
    void prewarmEnglishRecipeTranslation(added);
    await addAiHistory(sess.id,added.id,added.title);
    setAiHist(await getAiHistory(sess.id));
    setShowAI(false);
  };
  const manDone=async r=>{const rec={...r,rating:null,notes:'',isPublished:false};await addPr(rec);setShowMan(false);};

  const tier=getTier(sess);const tl=tierOf(tier,TIERS);
  const onPickAppTheme=useCallback((id)=>{
    setAppTheme(id);
    setAppTheme2(id);
    setDark(appThemeIsDarkFamily(id));
  },[]);
  const onToggleHeaderTheme=useCallback(()=>{
    const next=appThemeIsDarkFamily(appTheme)?'light':'dark';
    setAppTheme(next);
    setAppTheme2(next);
    setDark(appThemeIsDarkFamily(next));
  },[appTheme]);
  useEffect(()=>{
    const snap=getShop(sess?.id||"");
    const unlocked=getUnlockedAppThemeIds(tier,snap);
    if(!unlocked.includes(appTheme)){
      setAppTheme("dark");
      setAppTheme2("dark");
    }
  },[tier,sess?.id,appTheme,perkShopKey]);
  const iP=view==='dis';const iFv=false;
  const {
    fM,setFM,
    fF,setFF,
    srch,setSrch,
    filtersActive,
    resetDiscoverFilters,
    base,
    disp,
    searchSuggestions,
  } = useHomeFilters({
    view,
    pub,
    priv,
    favs,
    sort,
    getOrderedPriv,
    privOrder,
  });
  const sel=iP||iFv?pub.find(r=>r.id===selId):priv.find(r=>r.id===selId);
  const showAds=tl.ads;
  const ss2={background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'6px 7px',fontSize:12,cursor:'pointer',fontFamily:FB,appearance:'none',WebkitAppearance:'none',minWidth:92,flexShrink:0};
  const leafDepth=useOverlayDepth();
  const shellBlocked=useMemo(()=>{
    if(leafDepth>0)return true;
    return !!(cookRecipe||viewingUserFull||viewingUser||showReport||showOnboard||showPerkShop||showUnifiedShop||showSub||showUpgrade||showShop||showHist||showNotif||showNut||showCols||showPlan||showDiet||showGam||showAI||showMan||showAdd||showAuth||showProfileAdmin);
  },[leafDepth,cookRecipe,viewingUserFull,viewingUser,showReport,showOnboard,showPerkShop,showUnifiedShop,showSub,showUpgrade,showShop,showHist,showNotif,showNut,showCols,showPlan,showDiet,showGam,showAI,showMan,showAdd,showAuth,showProfileAdmin]);

  useEscapeCloseStack({
    cookRecipe,setCookRecipe,
    showChatFloat,setShowChatFloat,
    viewingUserFull,setViewingUserFull,
    viewingUser,setViewingUser,
    showReport,setShowReport,
    showOnboard,setShowOnboard,
    showPerkShop,setShowPerkShop,
    showUnifiedShop,setShowUnifiedShop,
    showSub,setShowSub,
    showUpgrade,setShowUpgrade,
    showShop,setShowShop,
    showHist,setShowHist,
    showNotif,setShowNotif,
    showNut,setShowNut,
    showCols,setShowCols,
    showPlan,setShowPlan,
    showDiet,setShowDiet,
    showGam,setShowGam,
    showAI,setShowAI,
    setAiCategory,
    showMan,setShowMan,
    setManCategory,
    showAdd,setShowAdd,
    showAuth,setShowAuth,
    showProfileAdmin,setShowProfileAdmin,
  });

  const mobileBottomInset=isMobile?`calc(${LAYOUT.navMobileHeight}px + env(safe-area-inset-bottom) + 8px)`:0;
  useEffect(()=>{
    if(!appReady)return;
  },[isMobile,view,mobileBottomInset]);
  if(!appReady){
    return<BootSkeletonGrid C={C} bootStatus={bootStatus} lang={lang}/>;
  }
  return(
    <div className="kai-app-root" data-app-theme={appTheme}>
    <div
      className="kai-app-shell"
      aria-hidden={shellBlocked ? true : undefined}
      {...(shellBlocked ? { inert: '' } : {})}
      style={{fontFamily:FB,background:C.bg,color:C.tx,minHeight:'100vh',height:'100dvh',display:'flex',flexDirection:'column',fontSize:14,overflow:'hidden'}}
    >
      <HeaderBar
        ui={{ C, t, FT, FB, lang, isMobile, appTheme, dark, themePalettes: THEME_PALETTES, themeIsDark: appThemeIsDarkFamily(appTheme) }}
        session={{ sess, tier, nc, shopList, TIERS }}
        actions={{
          onGoHome: ()=>{setView('dis');resetSelection();setSrch('');},
          onOpenUnifiedShop: ()=>setShowUnifiedShop(true),
          onOpenNotif: ()=>setShowNotif(true),
          onOpenShop: ()=>setShowShop(true),
          onToggleTheme: onToggleHeaderTheme,
          onToggleLang: ()=>setLang(l=>l==='pl'?'en':'pl'),
          onLogout: doOut,
          onOpenLogin: ()=>openAuth('login'),
          onOpenRegister: ()=>setShowAuth('register'),
        }}
      />
      <BootErrorBanner C={C} bootErr={bootErr} bootStatus={bootStatus} lang={lang} onRetry={()=>window.location.reload()} />
      {!!shellToast?.text&&(
        <div
          role="status"
          aria-live="polite"
          style={{
            position:'fixed',
            left:'50%',
            transform:'translateX(-50%)',
            bottom: isMobile ? 'calc(88px + env(safe-area-inset-bottom))' : 24,
            zIndex: 4000,
            maxWidth: 'min(92vw, 420px)',
            padding: '10px 16px',
            borderRadius: 12,
            fontSize: 13,
            fontFamily: FB,
            boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
            background: shellToast.type==='warn' ? `${C.rd}18` : `${C.gr}16`,
            color: shellToast.type==='warn' ? C.rd : C.gr,
            border: `1px solid ${shellToast.type==='warn' ? `${C.rd}44` : `${C.gr}44`}`,
          }}
        >
          {shellToast.text}
        </div>
      )}
      {!isMobile&&(
        <DesktopTopNav
          ui={{ C, FB, lang, t }}
          state={{ view }}
          session={{ sess }}
          helpers={{ getProfApp }}
          actions={{ setView, resetSelection, setSort }}
        />
      )}

      <AppViewport
        state={{ view, sess }}
        ui={{ C, t, lang, setLang, appTheme, isMobile, dark, ss2, FT, FB }}
        data={{
          pub, priv, favs, aiHist, tl, sel, selId, selT, disp, base, bootKey: perkShopKey, discoverTab, shopList,
          followingIds:(normalizeProfileMeta(getProfApp(sess?.id)).following||[]),
          srch, srchFocused, searchSuggestions, filtersActive, resetDiscoverFilters, sort, fM, fF, dragOverId,
        }}
        actions={{
          openSelection, setView, setShowPerkShop, setShowAdd, setShowReport, setCookRecipe, setViewingUser,
          setShowAuth, setShowSub, setShowHist, setSrchFocused, resetSelection, setSort, setFM, setFF, setSrch, setDiscoverTab,
          tglFav, inShop, toggleShop, updPr, delPr, doShr, doUns, updPub, setPub, adminDeleteRecipe,
          onDragStartRecipe,           onDragOverRecipe, onDropRecipe, clearDragOverRecipe, refPub, openDMWithUser,
          getRecipeTitleForLang,
          onAddPlannedToShopping: addPlannedToShopping,
          onSessionChange: setSess, onShellToast: setShellToast,
          shopPreviewPerkId, shopPreviewPackageId,           onShopPreviewPerkChange, onShopPreviewPackageChange, clearShopPreview,
          profileThemeActions:{
            appTheme,
            onPickAppTheme,
            shopSnapshotThemes:getShop(sess?.id||''),
            onOpenProfileAdmin:sess?.isAdmin?()=>setShowProfileAdmin(true):undefined,
          },
        }}
        components={{ ProfileView, RankingsView, CommunityView, MainRecipePanel, HomeFeed, RCard, RRow, PubD, PrivD, RecipeBattlesView, FABBtn }}
      />

      {sess&&tl.ads&&(
        <NewsletterBar
          ui={{ C, FB, t }}
          session={{ sess, setSess }}
          actions={{ subscribeNewsletter, getCurrentUser }}
        />
      )}
      {isMobile&&<div style={{height:mobileBottomInset,flexShrink:0}}/>}
      {isMobile&&(
        <MobileBottomNav
          ui={{ C, FB, lang }}
          state={{ view }}
          session={{ sess, profileAvatar: getProfApp(sess?.id).avatar }}
          actions={{
            setView: (nextView) => {
              setShowChatFloat(false);
              setView(nextView);
            },
            resetSelection,
            setSort,
            openAuth,
          }}
        />
      )}
    </div>

    {sess?.isAdmin&&showProfileAdmin&&(
      <div
        onClick={()=>setShowProfileAdmin(false)}
        style={{position:'fixed',inset:0,zIndex:4500,background:'rgba(0,0,0,0.74)',backdropFilter:'blur(3px)'}}
        role="presentation"
      >
        <div
          onClick={e=>e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label={lang==='pl'?'Panel administratora':'Administrator panel'}
          style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',width:'min(980px,94vw)',maxHeight:'86vh',overflow:'auto',background:C.card,border:`1px solid ${C.bd}`,borderRadius:14,padding:12}}
        >
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
            <div style={{fontWeight:700,color:C.tx}}>{lang==='pl'?'Panel administratora':'Administrator panel'}</div>
            <button type="button" onClick={()=>setShowProfileAdmin(false)} style={{borderRadius:8,border:`1px solid ${C.bd}`,background:C.dim,color:C.tx,padding:'4px 8px',cursor:'pointer'}}>✕</button>
          </div>
          <Suspense fallback={<div style={{padding:24,color:C.mu,fontFamily:FB}}>{lang==='pl'?'Ładowanie…':'Loading…'}</div>}>
            <AdminView C={C} t={t} lang={lang} sess={sess} pub={pub} setPub={setPub} onRef={refPub} onOpenDMUser={openDMWithUser} />
          </Suspense>
        </div>
      </div>
    )}

    <ModalHost
      components={{
        AddChoiceMdl, GenMdl, ManMdl, AuthMdl, CookingMode, ShoppingListMdl, SubMdl,
        NotifMdl, HistMdl, UpgradeMdl, NutritionGoalsMdl, CollectionsMdl, MealPlannerMdl,
        DietPrefsMdl, GamMdl, UserProfilePreview, UserProfileFullView, PerkShopMdl,
        UnifiedShopMdl, ChatFloatMdl, OnboardingMdl, ReportMdl,
      }}
      ui={{ C, t, lang, isMobile }}
      data={{ sess, pub, priv, favs, shopList, shopChecked, aiHist, dmUnreadHint }}
      state={{
        showAdd, showAI, showMan, showAuth, cookRecipe, showShop, showSub,
        showNotif, ns, showHist, showUpgrade, showNut, showCols, showPlan,
        showDiet, showGam, viewingUser, viewingUserFull, showChatFloat,
        initialDMUser, showPerkShop, showUnifiedShop, showOnboard, showReport,
        aiCategory, manCategory,
      }}
      setters={{
        setShowAdd, setShowAI, setShowAuth, setCookRecipe, setShowShop, setShopList,
        setShopChecked,
        setShowSub, setShowNotif, setShowHist, setShowUpgrade, setShowNut, setShowCols,
        setShowPlan, setShowDiet, setDietPrefs, setShowGam, setViewingUser,
        setViewingUserFull, setShowChatFloat, setInitialDMUser, setShowPerkShop,
        setPerkShopKey, setShowUnifiedShop, setShowOnboard, setShowReport, clrNotif,
        setShellToast,
      }}
      callbacks={{
        closeAuth, doLg, onUpgraded, openAI, openManual, closeAI, closeManual,
        aiDone, manDone, openSelection, setView, openDMWithUser,
        clearShopPreview, onShopPreviewPerkChange, onShopPreviewPackageChange,
        onPerkPurchased: onPerkPurchasedFeedSync,
      }}
      helpers={{ getOnboarded }}
    />
    </div>
  );
}
