import { useState, useEffect, useRef, useMemo, useId } from "react";

import {
  MC,
  PERKS as PERKS_CFG,
  PERK_PACKAGES as PERK_PACKAGES_CFG,
} from "./src/constants.js";
import { TIERS, THEME_META, DK, LT, THEME_PALETTES } from "./src/app/themeConfig.js";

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
  setBanStatus,
  getModerators,
  setModerator,
  getUserPerks,
  grantUserPerk,
  generateInviteCode,
  getInviteCodes,
  updateUsername,
  updateProfileMeta,
  getProfileMeta,
  updateFollowRelation,
  updateUserStreak,
  getStreakLeaderboard,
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

import { getPublicProfilesByUsernames, uploadRecipePhoto } from "./src/lib/api.js";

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
} from "./src/services/social.js";

import { useOverlayDepth } from "./src/contexts/OverlayDepthContext.jsx";
import CostMdl from "./src/components/CostMdl.jsx";
import { useEscapeCloseStack } from "./src/hooks/useEscapeCloseStack.js";
import { useAppBootstrap } from "./src/hooks/useAppBootstrap.js";
import { useLiveNotifications } from "./src/hooks/useLiveNotifications.js";
import { usePlannerPantryLiveSync } from "./src/hooks/usePlannerPantryLiveSync.js";
import { useRecipesLiveSync } from "./src/hooks/useRecipesLiveSync.js";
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
import MainRecipePanel from "./src/components/MainRecipePanel.jsx";
import { RCard, RRow } from "./src/components/RecipeCards.jsx";
import HeaderBar from "./src/components/HeaderBar.jsx";
import MobileBottomNav from "./src/components/MobileBottomNav.jsx";
import DesktopTopNav from "./src/components/DesktopTopNav.jsx";
import NewsletterBar from "./src/components/NewsletterBar.jsx";
import BootErrorBanner from "./src/components/BootErrorBanner.jsx";
import AppViewport from "./src/components/AppViewport.jsx";
import { sendDevTelemetry } from "./src/lib/devTelemetry.js";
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
  handleDialogTabKeyDown,
  getRecipeTitleForLanguage,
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
} from "./src/storage.js";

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
const getProfApp=(userId)=>{
  const hasExplicitUid=String(userId||'').trim().length>0;
  const scoped=readScoped(PROF_KEY,userId,null);
  const legacy=hasExplicitUid?null:readScoped(PROF_KEY,'',null);
  return normalizeProfileMeta(scoped||legacy||PROF_DEFAULT);
};
const COUNTRY_FLAGS=[
  {c:'🇵🇱',n:'Polska'},{c:'🇩🇪',n:'Niemcy'},{c:'🇬🇧',n:'UK'},{c:'🇺🇸',n:'USA'},
  {c:'🇫🇷',n:'Francja'},{c:'🇮🇹',n:'Włochy'},{c:'🇪🇸',n:'Hiszpania'},{c:'🇯🇵',n:'Japonia'},
  {c:'🇰🇷',n:'Korea'},{c:'🇨🇳',n:'Chiny'},{c:'🇧🇷',n:'Brazylia'},{c:'🇨🇦',n:'Kanada'},
  {c:'🇦🇺',n:'Australia'},{c:'🇳🇱',n:'Holandia'},{c:'🇸🇪',n:'Szwecja'},{c:'🇳🇴',n:'Norwegia'},
  {c:'🇩🇰',n:'Dania'},{c:'🇨🇿',n:'Czechy'},{c:'🇸🇰',n:'Słowacja'},{c:'🇺🇦',n:'Ukraina'},
  {c:'🇹🇷',n:'Turcja'},{c:'🇷🇺',n:'Rosja'},{c:'🇲🇽',n:'Meksyk'},{c:'🇦🇷',n:'Argentyna'},
  {c:'🇮🇳',n:'Indie'},{c:'🇹🇭',n:'Tajlandia'},{c:'🇻🇳',n:'Wietnam'},{c:'🌍',n:'Inna'},
];
const saveProfApp=(p,userId)=>localStorage.setItem(scopedKey(PROF_KEY,userId),JSON.stringify(p));
const syncProfileMetaToLocal=async userId=>{
  if(!userId)return normalizeProfileMeta(getProfApp());
  let remote={};
  try{remote=await getProfileMeta(userId);}catch{}
  const local=normalizeProfileMeta(getProfApp(userId));
  const merged=normalizeProfileMeta({...local,...remote});
  // Keep perk ownership consistent across devices.
  const remotePerks=remote?.purchasedPerks&&typeof remote.purchasedPerks==='object'?remote.purchasedPerks:{};
  const localPerks=getShop(userId);
  const mergedPerks={...localPerks,...remotePerks};
  if(Object.keys(mergedPerks).length>0){
    saveShop(mergedPerks,userId);
    merged.purchasedPerks=mergedPerks;
  }
  saveProfApp(merged,userId);
  const remoteNormalized=normalizeProfileMeta(remote);
  const shouldSyncBack=JSON.stringify(remoteNormalized)!==JSON.stringify(merged);
  if(shouldSyncBack){
    try{await updateProfileMeta(userId,merged);}catch{}
  }
  return merged;
};
const NUT_HIST_KEY='kai_nut_hist';
const getNutHist=()=>{try{return JSON.parse(localStorage.getItem(NUT_HIST_KEY)||'[]');}catch{return[];}};
const saveNutHist=h=>localStorage.setItem(NUT_HIST_KEY,JSON.stringify(h));
const archiveDayNut=()=>{const d=getDailyNut();if(!shouldArchiveDailyNutrition(d))return;const h=getNutHist().filter(x=>x.date!==d.date);saveNutHist([d,...h].slice(0,30));};
const GOALS_KEY='kai_goals';const DAILY_KEY='kai_daily';const COLL_KEY='kai_collections';
const getGoals=()=>{try{return JSON.parse(localStorage.getItem(GOALS_KEY)||'null')||{cal:2000,prot:150,carb:200,fat:60};}catch{return{cal:2000,prot:150,carb:200,fat:60};}};
const saveGoals=g=>localStorage.setItem(GOALS_KEY,JSON.stringify(g));
const getDailyNut=()=>{try{const d=JSON.parse(localStorage.getItem(DAILY_KEY)||'null');if(d?.date===todayStr())return d;return createDailyNutrition(todayStr());}catch{return createDailyNutrition(todayStr());}};
const logToDaily=(r,sc)=>{const d=getDailyNut();d.cal+=Math.round((r.calories||0)*sc);d.prot+=Math.round((r.protein||0)*sc);d.carb+=Math.round((r.carbs||0)*sc);d.fat+=Math.round((r.fat||0)*sc);localStorage.setItem(DAILY_KEY,JSON.stringify(d));};
const resetDailyNut=()=>{const d=createDailyNutrition(todayStr());localStorage.setItem(DAILY_KEY,JSON.stringify(d));return d;};
const getLocalCols=(userId)=>{try{return JSON.parse(localStorage.getItem(scopedKey(COLL_KEY,userId))||'[]');}catch{return[];}};
const saveLocalCols=(c,userId)=>localStorage.setItem(scopedKey(COLL_KEY,userId),JSON.stringify(c));
const PREF_KEY='kai_prefs';const PRICE_KEY='kai_prices';const GAM_KEY='kai_gam';
const UNAME_CNT_KEY='kai_uname_cnt';
const getUnameCnt=()=>{try{return parseInt(localStorage.getItem(UNAME_CNT_KEY)||'0',10);}catch{return 0;}};
const saveUnameCnt=n=>localStorage.setItem(UNAME_CNT_KEY,String(n));
const getPrefs=()=>{try{return JSON.parse(localStorage.getItem(PREF_KEY)||'null')||{diets:[],allergies:[]};}catch{return{diets:[],allergies:[]};}};
const savePrefs=p=>localStorage.setItem(PREF_KEY,JSON.stringify(p));
const getPrices=()=>{try{return JSON.parse(localStorage.getItem(PRICE_KEY)||'{}');}catch{return{};}};
const savePrices=p=>localStorage.setItem(PRICE_KEY,JSON.stringify(p));
const getGam=()=>{try{return JSON.parse(localStorage.getItem(GAM_KEY)||'null')||{streak:0,lastCook:null,totalCooked:0,badges:[]};}catch{return{streak:0,lastCook:null,totalCooked:0,badges:[]};}};
const saveGam=g=>localStorage.setItem(GAM_KEY,JSON.stringify(g));
const BADGES=[
  {id:'first',icon:'🍳',name:'Pierwszy krok',desc:'Ugotuj 1 przepis',cond:g=>g.totalCooked>=1},
  {id:'five',icon:'⭐',name:'Kucharz',desc:'Ugotuj 5 przepisów',cond:g=>g.totalCooked>=5},
  {id:'ten',icon:'🌟',name:'Szef kuchni',desc:'10 ugotowanych',cond:g=>g.totalCooked>=10},
  {id:'twenty',icon:'👨‍🍳',name:'Kuchmistrz',desc:'20 ugotowanych',cond:g=>g.totalCooked>=20},
  {id:'streak3',icon:'🔥',name:'Seria 3 dni',desc:'3 dni z rzędu',cond:g=>g.streak>=3},
  {id:'streak7',icon:'💥',name:'Seria 7 dni',desc:'Tydzień gotowania',cond:g=>g.streak>=7},
  {id:'streak30',icon:'🏆',name:'Mistrz serii',desc:'30 dni z rzędu',cond:g=>g.streak>=30},
];
const PERK_BADGES=[
  {id:'perk_chef_pro',icon:'🍴',name:'Chef Pro',source:'perk',unlockKey:'chef_pro'},
  {id:'perk_foodie',icon:'🌮',name:'Foodie',source:'perk',unlockKey:'foodie'},
];
const PERKS=PERKS_CFG;
const PERK_PACKAGES=PERK_PACKAGES_CFG;
const SHOP_KEY='kai_shop';
const REPORTS_KEY='kai_reports';
const ONBOARD_KEY='kai_onboard';
const APP_THEME_KEY='kai_theme';
const APP_LANG_KEY='kai_lang';
const GLOBAL_CHAT_KEY='kai_global_chat';
const DM_KEY='kai_dms';
const DM_READ_KEY='kai_dms_read_v1';
const BLOCKED_KEY='kai_blocked';
const getShop=(userId)=>{try{return JSON.parse(localStorage.getItem(scopedKey(SHOP_KEY,userId))||'{}');}catch{return{};}};
const saveShop=(s,userId)=>localStorage.setItem(scopedKey(SHOP_KEY,userId),JSON.stringify(s));
const hasPerk=(id,userId)=>{if(userId&&(getShop(userId)[id]||0)>0)return true;return (getShop()[id]||0)>0;};
const buyPerk=(id,count=1,userId)=>{const s=getShop(userId);s[id]=(s[id]||0)+count;saveShop(s,userId);};
const getGlobalChat=()=>{try{return JSON.parse(localStorage.getItem(GLOBAL_CHAT_KEY)||'[]');}catch{return[];}};
const saveGlobalChat=c=>localStorage.setItem(GLOBAL_CHAT_KEY,JSON.stringify(c));
const getDMReadMap=userId=>{try{return JSON.parse(localStorage.getItem(`${DM_READ_KEY}:${userId}`)||'{}');}catch{return{};}};
const saveDMReadMap=(userId,map)=>{if(!userId)return;localStorage.setItem(`${DM_READ_KEY}:${userId}`,JSON.stringify(map||{}));};
const getBlocked=()=>{try{return JSON.parse(localStorage.getItem(BLOCKED_KEY)||'[]');}catch{return[];}};
const saveBlocked=b=>localStorage.setItem(BLOCKED_KEY,JSON.stringify(b));
const getReportsLocal=()=>{try{return JSON.parse(localStorage.getItem(REPORTS_KEY)||'[]');}catch{return[];}};
const saveReportsLocal=r=>localStorage.setItem(REPORTS_KEY,JSON.stringify(r));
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
const getCachedRecipeTranslation=(key)=>{
  try{
    const localParsed=JSON.parse(localStorage.getItem(key)||'null');
    if(isRecipeTranslationShapeValid(localParsed))return localParsed;
    const parsed=JSON.parse(sessionStorage.getItem(key)||'null');
    return isRecipeTranslationShapeValid(parsed)?parsed:null;
  }catch{
    return null;
  }
};
const setCachedRecipeTranslation=(key,data)=>{
  try{
    localStorage.setItem(key,JSON.stringify(data));
    sessionStorage.setItem(key,JSON.stringify(data));
  }catch{}
};
const getRecipeTitleForLang=(recipe,lang)=>{
  const cached=getCachedRecipeTranslation(getRecipeTranslationCacheKey(recipe,'en'));
  return getRecipeTitleForLanguage(recipe,lang,cached?.title);
};
const ME={chicken:'🍗',beef:'🥩',pork:'🐷',fish:'🐟',shrimp:'🍤',eggs:'🥚',tofu:'🫘',other:'🍽️'};
const UN=['g','kg','ml','l','szt','łyżka','łyżeczka','szklanka','garść'];
const UN_EN=['g','kg','ml','l','pieces','tablespoon','teaspoon','cup','handful'];
const INGREDIENT_GLOSSARY_EN=[
  ['pierś z kurczaka','chicken breast'],['udko z kurczaka','chicken thigh'],['skrzydełka','chicken wings'],['kurczak','chicken'],
  ['wołowina','beef'],['mięso mielone','ground meat'],['wieprzowina','pork'],['boczek','bacon'],['kiełbasa','sausage'],['szynka','ham'],
  ['łosoś','salmon'],['tuńczyk','tuna'],['dorsz','cod'],['krewetki','shrimp'],['ryba','fish'],
  ['tofu','tofu'],['ciecierzyca','chickpeas'],['soczewica','lentils'],['fasola','beans'],
  ['ryż basmati','basmati rice'],['ryż jaśminowy','jasmine rice'],['ryż','rice'],['makaron','pasta'],['spaghetti','spaghetti'],['penne','penne'],
  ['ziemniaki','potatoes'],['bataty','sweet potatoes'],['kasza','groats'],['kuskus','couscous'],['quinoa','quinoa'],
  ['cebula czerwona','red onion'],['cebula','onion'],['czosnek','garlic'],['por','leek'],['szalotka','shallot'],['szczypiorek','chives'],
  ['papryczka chili','chili pepper'],['papryka chili','chili pepper'],['chili','chili'],
  ['papryka czerwona','red bell pepper'],['papryka zielona','green bell pepper'],['papryka żółta','yellow bell pepper'],['papryka','pepper'],
  ['marchewka','carrot'],['ogórek','cucumber'],['pomidor','tomato'],['pomidory','tomatoes'],['cukinia','zucchini'],['bakłażan','eggplant'],
  ['brokuł','broccoli'],['kalafior','cauliflower'],['szpinak','spinach'],['rukola','arugula'],['sałata','lettuce'],['kapusta','cabbage'],
  ['grzyby','mushrooms'],['pieczarki','mushrooms'],
  ['ser mozzarella','mozzarella cheese'],['ser cheddar','cheddar cheese'],['ser feta','feta cheese'],['twaróg','cottage cheese'],['serek śmietankowy','cream cheese'],['ser','cheese'],
  ['mleko kokosowe','coconut milk'],['mleko','milk'],['śmietana 30%','heavy cream'],['śmietana 18%','sour cream'],['śmietana','cream'],['śmietanka','cream'],
  ['jajko','egg'],['jajka','eggs'],['masło','butter'],['masło klarowane','clarified butter'],
  ['mąka pszenna','wheat flour'],['mąka ziemniaczana','potato starch'],['mąka kukurydziana','corn flour'],['mąka','flour'],
  ['bułka tarta','breadcrumbs'],['drożdże','yeast'],['proszek do pieczenia','baking powder'],['soda oczyszczona','baking soda'],
  ['sól morska','sea salt'],['sól','salt'],['pieprz czarny','black pepper'],['pieprz','pepper'],
  ['papryka słodka','sweet paprika'],['papryka ostra','hot paprika'],['cynamon','cinnamon'],['kurkuma','turmeric'],['kumin','cumin'],['kminek','caraway'],
  ['oregano','oregano'],['bazylia','basil'],['tymianek','thyme'],['rozmaryn','rosemary'],['koperek','dill'],['natka pietruszki','parsley'],
  ['oliwa z oliwek','olive oil'],['oliwa','olive oil'],['olej rzepakowy','canola oil'],['olej słonecznikowy','sunflower oil'],['olej','oil'],
  ['miód','honey'],['cukier brązowy','brown sugar'],['cukier puder','powdered sugar'],['cukier','sugar'],
  ['ocet balsamiczny','balsamic vinegar'],['ocet jabłkowy','apple cider vinegar'],['ocet','vinegar'],
  ['sos sojowy','soy sauce'],['sos ostrygowy','oyster sauce'],['sos rybny','fish sauce'],['sos pomidorowy','tomato sauce'],['sos bbq','bbq sauce'],['sos','sauce'],
  ['passata pomidorowa','tomato passata'],['koncentrat pomidorowy','tomato paste'],['ketchup','ketchup'],['musztarda dijon','dijon mustard'],['musztarda','mustard'],
  ['majonez','mayonnaise'],['jogurt naturalny','plain yogurt'],['jogurt grecki','greek yogurt'],
  ['cytryna','lemon'],['limonka','lime'],['jabłko','apple'],['banan','banana'],['truskawki','strawberries'],['borówki','blueberries'],
  ['woda','water'],['bulion warzywny','vegetable broth'],['bulion drobiowy','chicken broth'],['wino białe','white wine'],['wino czerwone','red wine'],
];
const TITLE_GLOSSARY_EN=[
  ['kurczak','chicken'],['wołowina','beef'],['wieprzowina','pork'],['ryż','rice'],['makaron','pasta'],
  ['ryżem','rice'],['warzywami','vegetables'],['jabłkiem','apple'],['jabłkami','apples'],
  ['miodowy','honey'],['miodowa','honey'],['miodowe','honey'],
  ['grzybowo-śmietanowym','mushroom cream'],['grzybowo smietanowym','mushroom cream'],['grzybowo-śmietanowy','mushroom cream'],
  ['z','with'],['w','in'],['na','on'],['po','style'],['sosie','sauce'],['sos','sauce'],['grzybowym','mushroom'],
  ['truskawkami','strawberries'],['placki','pancakes'],['sernik','cheesecake'],['warzywa','vegetables'],
];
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
    cookPause:'⏸ Pauza',cookTimer:'▶ Timer',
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
    cookPause:'⏸ Pause',cookTimer:'▶ Timer',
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
const Lb=({C,ch})=><div style={{color:C.mu,fontSize:11,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:6}}>{ch}</div>;
const PremiumGate=({C,lang,isUnlocked,onUpgrade,children})=><>
  {!isUnlocked&&<div style={{fontSize:10,color:C.pu,marginBottom:6}}>{lang==='pl'?'Dostępne tylko w planie PRO.':'Available in PRO plan only.'}</div>}
  {children}
  {!isUnlocked&&<button onClick={onUpgrade} style={{marginTop:6,width:'100%',background:`${C.pu}18`,color:C.pu,border:`1px solid ${C.pu}44`,borderRadius:6,padding:'6px 10px',cursor:'pointer',fontSize:11,fontWeight:700,fontFamily:FB}}>
    {lang==='pl'?'Odblokuj w PRO':'Upgrade to PRO'}
  </button>}
</>;
const Ip=({C,v,o,p,t='text',s={},kd})=><input type={t} value={v} onChange={o} onKeyDown={kd} placeholder={p} onFocus={e=>{e.currentTarget.style.borderColor=C.am+'88';e.currentTarget.style.boxShadow=`0 0 0 2px ${C.am}22`;}} onBlur={e=>{e.currentTarget.style.borderColor=C.bd;e.currentTarget.style.boxShadow='none';}} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'9px 11px',fontSize:14,fontFamily:FB,boxSizing:'border-box',outline:'none',transition:'border-color .15s, box-shadow .15s',...s}}/>;
const Btn=({C,ch,o,d,bg,fg,s={}})=><button onClick={o} disabled={d} onMouseDown={e=>{if(!d)e.currentTarget.style.transform='translateY(1px)';}} onMouseUp={e=>{e.currentTarget.style.transform='none';}} onMouseLeave={e=>{e.currentTarget.style.transform='none';}} style={{background:d?C.dim:(bg||C.am),color:d?C.mu:(fg||'#000'),border:'none',borderRadius:8,padding:'9px 16px',cursor:d?'not-allowed':'pointer',fontWeight:700,fontSize:13,fontFamily:FB,transition:'transform .08s, filter .12s',...s}}>{ch}</button>;

function Mdl({C,o,ti,children,mW=460,closeAria='Close',closeOnBackdrop=false}){
  const titleId=useId();
  const panelRef=useRef(null);
  const prevFocusRef=useRef(null);
  useEffect(()=>{
    prevFocusRef.current=document.activeElement;
    const id=setTimeout(()=>{
      const el=panelRef.current;
      if(!el)return;
      const first=el.querySelector('button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])');
      (first||el).focus?.();
    },0);
    return()=>{
      clearTimeout(id);
      try{prevFocusRef.current?.focus?.();}catch{}
    };
  },[]);
  return(<div role="presentation" style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:3000,padding:'max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))'}} onClick={e=>{if(closeOnBackdrop&&e.target===e.currentTarget)o();}}>
    <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} onKeyDown={e=>handleDialogTabKeyDown(e,panelRef.current)} style={{background:C.card,borderRadius:14,width:'100%',maxWidth:mW,border:`1px solid ${C.bd}`,overflow:'hidden',boxShadow:'0 24px 60px rgba(0,0,0,0.5)',maxHeight:'92dvh',display:'flex',flexDirection:'column',outline:'none'}}>
      <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.bd}`,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
        <span id={titleId} style={{fontFamily:FT,fontSize:16,color:C.am}}>{ti}</span>
        <button type="button" onClick={o} aria-label={closeAria} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:20,lineHeight:1,minWidth:40,minHeight:40}}>✕</button>
      </div>
      <div style={{overflowY:'auto',flex:1}}>{children}</div>
    </div>
  </div>);
}

const AdBanner=({C,t,onUpgrade})=>(
  <div onClick={onUpgrade} style={{background:`${C.am}10`,border:`1px solid ${C.am}22`,padding:'6px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer',flexShrink:0}}>
    <span style={{color:C.mu,fontSize:11}}>{t.adBanner}</span>
    <span style={{background:C.am,color:'#000',borderRadius:5,padding:'2px 8px',fontSize:10,fontWeight:700}}>↑ Upgrade</span>
  </div>
);
const AdInline=({C,dark})=>(
  <div style={{margin:'4px 10px',borderRadius:8,background:dark?'#1a1a1a':'#f0ede7',border:`1px dashed ${dark?'#333':'#ccc'}`,padding:'12px',textAlign:'center'}}>
    <span style={{color:dark?'#444':'#bbb',fontSize:11}}>[ Miejsce na reklamę ]</span>
  </div>
);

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

/* ── COOKING MODE ───────────────────────────────────────────── */
function CookingMode({C,t,r,onClose}){
  const [step,setStep]=useState(0);const [sec,setSec]=useState(0);const [run,setRun]=useState(false);
  useEffect(()=>{if(!run)return;const id=setInterval(()=>setSec(s=>s+1),1000);return()=>clearInterval(id);},[run]);
  const steps=(r.steps||[]).filter(s=>s.trim());
  const go=i=>{setStep(i);setSec(0);setRun(false);};
  return(<div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.95)',zIndex:2000,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',padding:24}}>
    <div style={{position:'absolute',top:0,left:0,right:0,padding:'16px 20px',display:'flex',justifyContent:'space-between',alignItems:'center',borderBottom:'1px solid #ffffff18'}}>
      <span style={{color:'#fff',fontFamily:FT,fontSize:17,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:'60%'}}>{r.title}</span>
      <button onClick={onClose} style={{background:'none',border:'1px solid #ffffff44',color:'#fff',borderRadius:8,padding:'6px 14px',cursor:'pointer',fontFamily:FB,fontSize:13}}>{t.cookEnd}</button>
    </div>
    <div style={{display:'flex',gap:5,marginBottom:24,flexWrap:'wrap',justifyContent:'center'}}>
      {steps.map((_,i)=><div key={i} onClick={()=>go(i)} style={{width:i===step?32:10,height:10,borderRadius:5,background:i===step?C.am:i<step?C.gr+'88':'#ffffff22',transition:'all .3s',cursor:'pointer'}}/>)}
    </div>
    <div style={{maxWidth:640,width:'100%',textAlign:'center',padding:'0 12px',marginBottom:32}}>
      <div style={{color:C.am,fontSize:12,marginBottom:14,fontFamily:FB,letterSpacing:'0.08em',textTransform:'uppercase'}}>{t.cookStep} {step+1} {t.cookOf} {steps.length}</div>
      <div style={{color:'#fff',fontSize:22,lineHeight:1.7,fontFamily:FT}}>{steps[step]||'—'}</div>
    </div>
    <div style={{display:'flex',alignItems:'center',gap:14,marginBottom:36}}>
      <button onClick={()=>setRun(r=>!r)} style={{background:run?'#f8717122':'#f59e0b22',color:run?'#f87171':C.am,border:`1px solid ${run?'#f8717155':'#f59e0b55'}`,borderRadius:8,padding:'8px 18px',cursor:'pointer',fontFamily:FB,fontSize:14}}>{run?t.cookPause:t.cookTimer}</button>
      <span style={{color:'#fff',fontSize:22,fontFamily:'monospace',minWidth:60,textAlign:'center'}}>{formatSecondsToClock(sec)}</span>
      <button onClick={()=>{setSec(0);setRun(false);}} style={{background:'none',border:'1px solid #ffffff22',color:'#ffffff66',borderRadius:8,padding:'8px 12px',cursor:'pointer',fontFamily:FB,fontSize:12}}>Reset</button>
    </div>
    <div style={{display:'flex',gap:12}}>
      <button onClick={()=>go(step-1)} disabled={step===0} style={{background:'none',border:'1px solid #ffffff33',color:step===0?'#ffffff22':'#fff',borderRadius:10,padding:'12px 26px',cursor:step===0?'default':'pointer',fontFamily:FB,fontSize:15,transition:'opacity .2s'}}>{t.cookPrev}</button>
      {step<steps.length-1
        ?<button onClick={()=>go(step+1)} style={{background:C.am,color:'#000',border:'none',borderRadius:10,padding:'12px 30px',cursor:'pointer',fontFamily:FB,fontSize:15,fontWeight:700}}>{t.cookNext}</button>
        :<button onClick={onClose} style={{background:'#4ade80',color:'#000',border:'none',borderRadius:10,padding:'12px 30px',cursor:'pointer',fontFamily:FB,fontSize:15,fontWeight:700}}>{t.cookDone}</button>}
    </div>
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
function NutritionGoalsMdl({C,t,onClose}){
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
  return(<Mdl C={C} o={onClose} ti={t.nutT} mW={400}>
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
  </Mdl>);
}

/* ── COLLECTIONS ────────────────────────────────────────────── */
function CollectionsMdl({C,t,recipes,lang,onClose,onSelect}){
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
  return(<Mdl C={C} o={onClose} ti={t.colT} mW={500}><div style={{padding:'14px 16px'}}>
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
  </div></Mdl>);
}

/* ── MEAL PLANNER ───────────────────────────────────────────── */
function MealPlannerMdl({C,t,lang,recipes,shoppingRecipeIds,onAddPlannedToShopping,onClose,onSelectRecipe}){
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
  return(<Mdl C={C} o={onClose} ti={t.planT} mW={740}><div style={{padding:'8px 12px'}}>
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
  </div></Mdl>);
}

/* ── DIET PREFS ──────────────────────────────────────────────── */
function DietPrefsMdl({C,t,lang,onClose,onSave}){
  const pl=lang==='pl';
  const [prefs,setPrefs]=useState(getPrefs);
  const DIETS=[['veg',pl?'🥦 Wegetariańska':'🥦 Vegetarian'],['vegan',pl?'🌱 Wegańska':'🌱 Vegan'],['gf',pl?'🌾 Bezglutenowa':'🌾 Gluten-free'],['df',pl?'🥛 Bez nabiału':'🥛 Dairy-free'],['halal','☪️ Halal'],['keto','🥑 Keto'],['paleo',pl?'🍖 Paleo':'🍖 Paleo']];
  const ALLRG=[pl?'🥜 Orzeszki ziemne':'🥜 Peanuts',pl?'🌰 Orzechy drzewne':'🌰 Tree nuts',pl?'🥛 Nabiał':'🥛 Dairy',pl?'🥚 Jajka':'🥚 Eggs',pl?'🐟 Ryby':'🐟 Fish',pl?'🍤 Owoce morza':'🍤 Shellfish','🌾 Gluten',pl?'🌱 Soja':'🌱 Soy',pl?'🐚 Skorupiaki':'🐚 Crustaceans'];
  const save=()=>{savePrefs(prefs);onSave&&onSave(prefs);onClose();};
  return(<Mdl C={C} o={onClose} ti={t.dietT} mW={420}><div style={{padding:'14px 16px'}}>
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
  </div></Mdl>);
}

/* ── GAMIFICATION ────────────────────────────────────────────── */
function GamMdl({C,t,sess,pub,onClose}){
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
  return(<Mdl C={C} o={onClose} ti={t.gamT} mW={500}><div>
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
  </div></Mdl>);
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
        if(!current){setErr(t.loginErr);setBusy(false);return;}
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
function SubMdl({C,t,lang,sess,onCl,onUpgraded,embedded}){
  const [busy,setBusy]=useState(null);
  const [err,setErr]=useState('');
  const pl=lang==='pl';
  const cur=getTier(sess);
  const canSwitchToNewsletter=cur==='free'&&!sess?.newsletter;
  const plans=[
    {id:'free',name:t.subFree,price:'0',year:'0',features:[pl?'1 AI/dzień':'1 AI/day',pl?'5 ulubionych':'5 favorites',pl?'Reklamy':'Ads'],color:C.mu,tier:'free'},
    {id:'newsletter',name:t.subNL,price:'0',year:'0',features:[pl?'2 AI/dzień':'2 AI/day',pl?'10 ulubionych':'10 favorites',pl?'Planer + Cele':'Planner + Goals','Newsletter'],color:C.bl,tier:'newsletter'},
    {id:'basic',name:t.subBasic,price:'9 zł',year:'89 zł',features:[pl?'5 AI/dzień (1/h)':'5 AI/day (1/h)',pl?'25 ulubionych':'25 favorites',pl?'Planer + Cele':'Planner + Goals',pl?'Bez reklam':'No ads'],color:C.gr,best:false,tier:'basic'},
    {id:'premium',name:t.subPrem,price:'19 zł',year:'189 zł',features:[pl?'12 AI/dzień':'12 AI/day',pl?'Nielimitowane':'Unlimited',pl?'Bez reklam':'No ads','Export PDF',pl?'Grupy do 500':'Groups up to 500'],color:C.am,best:true,tier:'premium'},
    {id:'pro',name:t.subPro,price:'35 zł',year:'349 zł',features:[pl?'25+ AI (priorytet)':'25+ AI (priority)',pl?'Nielimitowane':'Unlimited',pl?'Bez reklam':'No ads',pl?'Grupy bez limitu':'Unlimited groups',pl?'3 badge\'e na profilu':'3 profile badges'],color:C.pu,best:true,tier:'pro'},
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
        alert(pl?'✅ Przełączono na plan Newsletter.':'✅ Switched to Newsletter plan.');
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
    <div style={{color:C.mu,fontSize:11,textAlign:'center',padding:'8px',background:C.dim,borderRadius:7}}>{pl?'Płatności przechodzą przez Stripe checkout.':'Payments are handled via Stripe checkout.'}</div>
  </div>);
  return embedded?inner:<Mdl C={C} o={onCl} ti={t.subTitle} mW={680}>{inner}</Mdl>;
}

/* ── FAMILY SPACE ───────────────────────────────────────────── */
function FamilySpace({C,t,sess,priv,onAddFamPub}){
  const [tab,setTab]=useState('chat');const [chat,setChat]=useState([]);const [cols,setCols]=useState([]);const [fPubs,setFPubs]=useState([]);const [msg,setMsg]=useState('');const [newCol,setNewCol]=useState('');const [ld,setLd]=useState(true);
  const famChatEndRef=useRef(null);
  useEffect(()=>{(async()=>{setChat(await getFamilyChat());setCols(await getFamilyCollections());setFPubs(await getFamilySharedRecipes());setLd(false);})();},[]);
  useEffect(()=>{if(tab==='chat')famChatEndRef.current?.scrollIntoView({behavior:'smooth'});},[chat,tab]);
  const sendMsg=async()=>{if(!msg.trim())return;const m=await sendFamilyMessage(sess.id,sess.username,msg.trim());setChat(c=>[...c,m]);setMsg('');};
  const createCol=async()=>{if(!newCol.trim())return;const c=await createFamilyCollection(sess.id,sess.username,newCol.trim());setCols(cc=>[c,...cc]);setNewCol('');};
  const shareToFamily=async(r)=>{await shareRecipeToFamily(sess.id,sess.username,r.id);setFPubs(await getFamilySharedRecipes());};
  const tabs=[['chat',t.famChat],['pubs',t.famPubs],['cols',t.famCols]];
  return(<div style={{height:'100%',display:'flex',flexDirection:'column',color:C.tx}}>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,flexShrink:0}}>
      {tabs.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:'9px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.rd:'transparent'}`,color:tab===id?C.rd:C.mu,cursor:'pointer',fontSize:12,fontWeight:600,fontFamily:FB}}>{lb}</button>)}
    </div>
    {ld?<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:C.mu}}>⏳</div>:
    tab==='chat'?(<>
      <div style={{flex:1,overflowY:'auto',padding:'12px 14px',display:'flex',flexDirection:'column',gap:8}}>
        {chat.length===0&&<div style={{textAlign:'center',color:C.mu,padding:20,fontSize:13}}>Bądź pierwszy! Napisz wiadomość. 👋</div>}
        {chat.map(m=><div key={m.id} style={{alignSelf:m.userId===sess.id?'flex-end':'flex-start',maxWidth:'80%'}}>
          {m.userId!==sess.id&&<div style={{fontSize:11,color:C.mu,marginBottom:2}}>👤 {m.userName}</div>}
          <div style={{background:m.userId===sess.id?`${C.rd}22`:C.dim,border:`1px solid ${m.userId===sess.id?C.rd+'44':C.bd}`,borderRadius:10,padding:'8px 12px',fontSize:13,lineHeight:1.5,color:C.tx}}>{m.text}</div>
          <div style={{fontSize:10,color:C.mu,marginTop:2,textAlign:m.userId===sess.id?'right':'left'}}>{new Date(m.createdAt).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</div>
        </div>)}
        <div ref={famChatEndRef}/>
      </div>
      <div style={{padding:'10px 14px',borderTop:`1px solid ${C.bd}`,display:'flex',gap:8,flexShrink:0}}>
        <input value={msg} onChange={e=>setMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMsg()} placeholder={t.famMsg} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 11px',fontSize:13,fontFamily:FB,outline:'none'}}/>
        <button onClick={sendMsg} disabled={!msg.trim()} style={{background:msg.trim()?C.rd:C.dim,color:msg.trim()?'#fff':C.mu,border:'none',borderRadius:8,padding:'8px 14px',cursor:msg.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{t.snd}</button>
      </div>
    </>)
    :tab==='pubs'?(<div style={{flex:1,overflowY:'auto',padding:14}}>
      <div style={{marginBottom:14}}>
        <Lb C={C} ch="Udostępnij swój przepis rodzinie"/>
        <div style={{display:'flex',flexDirection:'column',gap:5}}>
          {priv.filter(r=>!fPubs.some(fp=>fp.id===r.id)).slice(0,8).map(r=><div key={r.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'7px 10px',background:C.dim,borderRadius:7}}>
            <span style={{fontSize:13,color:C.tx}}>{ME[r.meatType]} {r.title}</span>
            <button onClick={()=>shareToFamily(r)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{t.famShareHere}</button>
          </div>)}
        </div>
      </div>
      <Dv C={C}/>
      <Lb C={C} ch="Przepisy rodziny"/>
      {fPubs.length===0?<div style={{color:C.mu,fontSize:13,textAlign:'center',padding:14}}>Brak przepisów. Udostępnij swój!</div>:
        fPubs.map(r=><div key={r.id} style={{padding:'9px 10px',background:C.dim,borderRadius:8,marginBottom:6}}>
          <div style={{fontWeight:600,fontSize:13,color:C.tx,marginBottom:2}}>{ME[r.meatType]} {r.title}</div>
          <div style={{fontSize:11,color:C.mu}}>Udostępnił: {r.sharedBy} · {new Date(r.sharedAt).toLocaleDateString()}</div>
        </div>)}
    </div>)
    :(<div style={{flex:1,overflowY:'auto',padding:14}}>
      <div style={{display:'flex',gap:8,marginBottom:14}}>
        <input value={newCol} onChange={e=>setNewCol(e.target.value)} onKeyDown={e=>e.key==='Enter'&&createCol()} placeholder={t.famColName} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',fontSize:13,fontFamily:FB,outline:'none'}}/>
        <button onClick={createCol} disabled={!newCol.trim()} style={{background:newCol.trim()?C.rd:C.dim,color:newCol.trim()?'#fff':C.mu,border:'none',borderRadius:8,padding:'8px 14px',cursor:newCol.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{t.famCreate}</button>
      </div>
      {cols.length===0?<div style={{color:C.mu,fontSize:13,textAlign:'center',padding:14}}>Brak kolekcji. Utwórz pierwszą!</div>:
        cols.map(col=><div key={col.id} style={{padding:'10px',background:C.dim,borderRadius:8,marginBottom:7,border:`1px solid ${C.bd}`}}>
          <div style={{fontWeight:600,fontSize:14,color:C.rd,marginBottom:2}}>📚 {col.name}</div>
          <div style={{fontSize:11,color:C.mu}}>Autor: {col.creatorName} · {col.recipeIds.length} przepisów</div>
        </div>)}
    </div>)}
  </div>);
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

/* ── BATTLE ADMIN TAB ───────────────────────────────────────── */
function BattleAdminTab({C,lang}){
  const cur=getBattle();
  const [batTitle,setBatTitle]=useState(cur?.title||'');
  const [batDesc,setBatDesc]=useState(cur?.desc||'');
  const [batEnd,setBatEnd]=useState(cur?.endDate||'');
  const [saved,setSaved]=useState(false);
  const save=()=>{saveBattle({title:batTitle.trim(),desc:batDesc.trim(),endDate:batEnd,createdAt:new Date().toISOString()});setSaved(true);setTimeout(()=>setSaved(false),2000);};
  const clear=()=>{if(!window.confirm('Usunąć wyzwanie i wszystkie zgłoszenia?'))return;saveBattle(null);saveBattleSubs([]);clearBattleSubmissions().catch(()=>{});setBatTitle('');setBatDesc('');setBatEnd('');};
  return(<div>
    <div style={{fontWeight:700,color:C.am,fontSize:14,marginBottom:12}}>⚔️ Zarządzaj wyzwaniem tygodnia</div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:12}}>
      <input value={batTitle} onChange={e=>setBatTitle(e.target.value)} placeholder="Tytuł wyzwania..." style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 10px',fontSize:13,fontFamily:FB,outline:'none'}}/>
      <textarea value={batDesc} onChange={e=>setBatDesc(e.target.value)} placeholder="Opis / zasady wyzwania..." style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 10px',fontSize:13,fontFamily:FB,outline:'none',resize:'vertical',minHeight:70}}/>
      <div style={{display:'flex',gap:6,alignItems:'center'}}>
        <span style={{color:C.mu,fontSize:12,flexShrink:0}}>Data końca:</span>
        <input type="date" value={batEnd} onChange={e=>setBatEnd(e.target.value)} style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 9px',fontSize:12,fontFamily:FB,outline:'none'}}/>
      </div>
      <div style={{display:'flex',gap:8}}>
        <button onClick={save} disabled={!batTitle.trim()} style={{background:batTitle.trim()?C.am:C.dim,color:batTitle.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'7px 16px',cursor:batTitle.trim()?'pointer':'default',fontWeight:700,fontSize:13,fontFamily:FB}}>{saved?'✓ Zapisano':'Zapisz wyzwanie'}</button>
        <button onClick={clear} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'7px 14px',cursor:'pointer',fontSize:12,fontFamily:FB}}>🗑 Usuń + wyczyść zgłoszenia</button>
      </div>
    </div>
    <div style={{color:C.mu,fontSize:11,padding:'8px 10px',background:C.dim,borderRadius:7,lineHeight:1.4}}>📊 Zgłoszenia: <strong style={{color:C.tx}}>{getBattleSubs().length}</strong> · Wyzwanie jest widoczne w sekcji ⚔️ {lang==='pl'?'Pojedynki':'Battles'} w Odkryj dla zalogowanych użytkowników.</div>
  </div>);
}

/* ── ADMIN VIEW (inline tab) ───────────────────────────────── */
function AdminView({C,t,lang,sess,pub,setPub,onRef,onOpenDMUser}){
  const [tab,setTab]=useState('u');const [users,setUsers]=useState([]);const [pubR,setPubR]=useState(pub||[]);const [codes,setCodes]=useState([]);const [newCode,setNewCode]=useState('');const [ld,setLd]=useState(true);const [reports,setReports]=useState([]);const [mods,setMods]=useState([]);
  const [adminMsg,setAdminMsg]=useState(null);
  const [repFilter,setRepFilter]=useState('all');
  const [repConvMap,setRepConvMap]=useState({});
  const [repNowTs,setRepNowTs]=useState(Date.now());
  const [activeReport,setActiveReport]=useState(null);
  const [reportThread,setReportThread]=useState([]);
  const [reportThreadLoading,setReportThreadLoading]=useState(false);
  const [reportThreadErr,setReportThreadErr]=useState('');
  const [reportReply,setReportReply]=useState('');
  const reportThreadEndRef=useRef(null);
  useEffect(()=>{(async()=>{
    setUsers(await getAllUsers());
    setPubR(await getPublicRecipes());
    setCodes(await getInviteCodes());
    try{setMods(await getModerators());}catch{setMods((()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]');}catch{return[];}})());}
    try{
      const rs=await getReportsApi();
      setReports(rs);
      saveReportsLocal(rs);
    }catch{
      setReports(getReportsLocal());
    }
    setLd(false);
  })();},[]);
  const tglBan=async u=>{await setBanStatus(u.id,!u.isBanned);setUsers(await getAllUsers());};
  const setTierU=async(u,tier)=>{
    try{
      await setUserTier(u.id,tier);
      const refreshed=await getAllUsers();
      setUsers(refreshed);
      setAdminMsg({type:'ok',text:lang==='pl'?`Ustawiono tier "${tier}" dla ${u.username}.`:`Tier "${tier}" set for ${u.username}.`});
    }catch(e){
      const msg=String(e?.message||'unknown_error');
      setAdminMsg({type:'err',text:lang==='pl'?`Nie udało się ustawić tieru "${tier}" dla ${u.username}: ${msg}`:`Could not set tier "${tier}" for ${u.username}: ${msg}`});
    }
  };
  const dlPub=async id=>{if(!window.confirm(t.cP))return;await adminDeleteRecipe(id);setPubR(pr=>pr.filter(r=>r.id!==id));if(setPub)setPub(pr=>pr.filter(r=>r.id!==id));if(onRef)onRef();};
  const genCode=async()=>{const code=await generateInviteCode(sess.id,sess.username);setCodes(await getInviteCodes());setNewCode(code);};
  const tierColors={'free':C.mu,'newsletter':C.bl,'basic':C.gr,'premium':C.am,'pro':C.pu,'family':'#c084fc'};
  const toggleMod=async id=>{
    const enable=!mods.includes(id);
    try{
      await setModerator(id,enable);
      setMods(await getModerators());
    }catch{
      const next=enable?[...mods,id]:mods.filter(x=>x!==id);
      localStorage.setItem('kai_moderators',JSON.stringify(next));
      setMods(next);
    }
  };
  useEffect(()=>{
    if(tab!=='rep'||!sess?.id){setRepConvMap({});return;}
    let alive=true;
    getDirectConversations(sess.id)
      .then(list=>{
        if(!alive)return;
        const mapped={};
        (list||[]).forEach(c=>{if(c.peerId)mapped[c.peerId]=c;});
        setRepConvMap(mapped);
      })
      .catch(()=>{if(alive)setRepConvMap({});});
    return()=>{alive=false;};
  },[tab,sess?.id]);
  useEffect(()=>{
    if(tab!=='rep'||!sess?.id)return;
    const sub=subscribeDirectMessages(sess.id,msg=>{
      const peerId=msg.fromUserId===sess.id?msg.toUserId:msg.fromUserId;
      const peerName=msg.fromUserId===sess.id?msg.toUserName:msg.fromUserName;
      if(!peerId)return;
      setRepConvMap(prev=>({
        ...prev,
        [peerId]:{
          peerId,
          peerName:peerName||prev[peerId]?.peerName||'',
          lastMessageText:msg.text,
          lastMessageAt:msg.createdAt||new Date().toISOString(),
          lastFromUserId:msg.fromUserId,
          count:(prev[peerId]?.count||0)+1,
        },
      }));
    });
    return()=>unsubscribeDirectMessages(sub);
  },[tab,sess?.id]);
  useEffect(()=>{
    if(tab!=='rep')return;
    const iv=setInterval(()=>setRepNowTs(Date.now()),30000);
    return()=>clearInterval(iv);
  },[tab]);
  const resolveOneReport=async reportId=>{
    try{
      await resolveReport(reportId);
    }catch{}
    const next=reports.map(x=>x.id===reportId?{...x,status:'resolved'}:x);
    setReports(next);saveReportsLocal(next);
    setActiveReport(prev=>prev&&prev.id===reportId?{...prev,status:'resolved'}:prev);
  };
  const deleteOneReport=async reportId=>{
    try{await deleteReport(reportId);}catch{}
    const next=reports.filter(x=>x.id!==reportId);
    setReports(next);saveReportsLocal(next);
    setActiveReport(prev=>prev&&prev.id===reportId?null:prev);
  };
  useEffect(()=>{
    if(tab!=='rep'){setActiveReport(null);return;}
    if(activeReport&&!reports.some(r=>r.id===activeReport.id))setActiveReport(null);
  },[tab,reports,activeReport]);
  useEffect(()=>{
    if(!activeReport?.reporterId||!sess?.id){setReportThread([]);setReportThreadErr('');return;}
    let alive=true;
    setReportThreadLoading(true);
    setReportThreadErr('');
    getDirectMessages(sess.id,activeReport.reporterId,{limit:80})
      .then(msgs=>{if(alive)setReportThread(msgs||[]);})
      .catch(()=>{if(alive)setReportThreadErr('Nie udało się pobrać rozmowy.');})
      .finally(()=>{if(alive)setReportThreadLoading(false);});
    return()=>{alive=false;};
  },[activeReport?.id,activeReport?.reporterId,sess?.id]);
  useEffect(()=>{
    if(!activeReport?.reporterId||!sess?.id)return;
    const sub=subscribeDirectMessages(sess.id,msg=>{
      const peerId=msg.fromUserId===sess.id?msg.toUserId:msg.fromUserId;
      if(peerId!==activeReport.reporterId)return;
      setReportThread(prev=>{
        if(prev.some(m=>m.id===msg.id))return prev;
        return [...prev,msg].slice(-300);
      });
    });
    return()=>unsubscribeDirectMessages(sub);
  },[activeReport?.reporterId,sess?.id]);
  useEffect(()=>{if(activeReport&&reportThread.length>0)reportThreadEndRef.current?.scrollIntoView({behavior:'smooth'});},[reportThread,activeReport]);
  const sendReportReply=async()=>{
    if(!activeReport?.reporterId||!activeReport?.reporterName||!sess?.id||!reportReply.trim())return;
    const txt=reportReply.trim();
    setReportReply('');
    try{
      const sent=await sendDirectMessage(sess.id,sess.username,activeReport.reporterId,activeReport.reporterName,txt);
      setReportThread(prev=>prev.some(m=>m.id===sent.id)?prev:[...prev,sent].slice(-300));
      setReportThreadErr('');
    }catch{
      setReportThreadErr('Nie udało się wysłać wiadomości.');
      setReportReply(txt);
    }
  };
  const getRepStateMeta=r=>{
    if(r.status==='resolved')return{id:'resolved',label:'Rozwiązane',color:C.gr};
    if(!r.reporterId)return{id:'anon',label:'Bez konta',color:C.mu};
    const conv=repConvMap[r.reporterId];
    if(!conv)return{id:'new',label:'Nowe',color:C.rd};
    if(conv.lastFromUserId===sess?.id)return{id:'await_user',label:'Czeka na usera',color:C.am};
    return{id:'await_admin',label:'Czeka na admina',color:C.bl};
  };
  const getRepSlaMeta=r=>{
    const conv=r.reporterId?repConvMap[r.reporterId]:null;
    const baseTs=new Date(r.date||0).getTime();
    const lastTs=conv?.lastMessageAt?new Date(conv.lastMessageAt).getTime():baseTs;
    const ageMs=Math.max(0,repNowTs-(Number.isFinite(lastTs)?lastTs:Date.now()));
    const mins=Math.floor(ageMs/60000);
    const hours=Math.floor(mins/60);
    const human=hours>=24?`${Math.floor(hours/24)}d ${hours%24}h`:hours>0?`${hours}h ${mins%60}m`:`${mins}m`;
    const state=getRepStateMeta(r).id;
    if(state!=='await_admin')return{label:human,color:C.mu,isUrgent:false,isWarn:false};
    if(ageMs>=24*60*60*1000)return{label:`PILNE ${human}`,color:C.rd,isUrgent:true,isWarn:false};
    if(ageMs>=6*60*60*1000)return{label:`UWAGA ${human}`,color:C.am,isUrgent:false,isWarn:true};
    return{label:human,color:C.bl,isUrgent:false,isWarn:false};
  };
  const reportsForView=useMemo(()=>{
    const sorted=[...reports].sort((a,b)=>{
      const sa=getRepStateMeta(a),sb=getRepStateMeta(b);
      const slaA=getRepSlaMeta(a),slaB=getRepSlaMeta(b);
      const byState=getReportStateSortScore(sa.id,slaA)-getReportStateSortScore(sb.id,slaB);
      if(byState!==0)return byState;
      return new Date(b.date||0).getTime()-new Date(a.date||0).getTime();
    });
    if(repFilter==='all')return sorted;
    return sorted.filter(r=>getRepStateMeta(r).id===repFilter);
  },[reports,repFilter,repConvMap,sess?.id,repNowTs]);
  const tabs=[['u',`${t.uTb} (${users.length})`],['p',`${t.pTb} (${pubR.length})`],['mod','🛡️ Moderatorzy'],['rep','🚩 Zgłoszenia'],['bat','⚔️ Battles'],['nearby','📍 Kucharze w okolicy']];
  const userTierOptions=sess?.isAdmin?['free','newsletter','basic','premium','pro','family']:['free','newsletter','basic','premium','pro'];
  return(<div style={{flex:1,overflowY:'auto',padding:20,color:C.tx}}>
    <h2 style={{fontFamily:FT,fontSize:20,color:C.am,marginBottom:16}}>{t.aT}</h2>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,marginBottom:16,overflowX:'auto'}}>
      {tabs.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={getTabButtonStyle(C,tab===id,'8px 16px',13)}>{lb}</button>)}
    </div>
    {!!adminMsg?.text&&<div style={{marginBottom:10,fontSize:12,borderRadius:8,padding:'7px 10px',background:adminMsg.type==='err'?`${C.rd}12`:`${C.gr}12`,color:adminMsg.type==='err'?C.rd:C.gr,border:`1px solid ${(adminMsg.type==='err'?C.rd:C.gr)}33`}}>{adminMsg.text}</div>}
    {ld?<div style={{textAlign:'center',color:C.mu,padding:18}}>⏳</div>
    :tab==='u'?<div>{users.map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 9px',background:C.dim,borderRadius:7,marginBottom:5}}>
        <div style={{flex:1}}>
          <span style={{fontWeight:600,fontSize:13,color:C.tx}}>{u.username}</span>
          {u.isAdmin&&<span style={{marginLeft:5,fontSize:10,color:C.am,fontWeight:700}}>ADMIN</span>}
          {u.tier==='family'&&!u.isAdmin&&<span style={{marginLeft:5,fontSize:10,color:'#c084fc',fontWeight:700}}>FAMILY</span>}
          {u.isBanned&&<span style={{marginLeft:5,fontSize:10,color:C.rd}}>{t.bnd}</span>}
          <div style={{fontSize:10,color:C.mu,marginTop:1}}>{u.email||'—'}</div>
        </div>
        <select value={u.tier||'free'} onChange={e=>setTierU(u,e.target.value)} style={{background:C.inp,color:tierColors[u.tier||'free'],border:`1px solid ${C.bd}`,borderRadius:6,padding:'4px 7px',fontSize:11,fontFamily:FB,cursor:'pointer'}}>
          {(userTierOptions.includes(u.tier)?userTierOptions:[...userTierOptions,u.tier]).map(k=><option key={k} value={k}>{TIERS[k]?.label||k}</option>)}
        </select>
        {!u.isAdmin&&<button onClick={()=>tglBan(u)} style={{background:u.isBanned?`${C.gr}18`:`${C.rd}18`,color:u.isBanned?C.gr:C.rd,border:`1px solid ${u.isBanned?C.gr:C.rd}44`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:11,fontFamily:FB,flexShrink:0}}>{u.isBanned?t.unban:t.ban}</button>}
      </div>)}</div>
    :tab==='p'?<div>{pubR.map(r=><div key={r.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'7px 9px',background:C.dim,borderRadius:7,marginBottom:5}}>
        <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:13,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:C.tx}}>{r.title}</div><div style={{fontSize:11,color:C.mu}}>👤{r.authorName} ❤️{r.likes?.length||0} 💬{r.comments?.length||0}</div></div>
        <button onClick={()=>dlPub(r.id)} style={{marginLeft:7,background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:12,fontFamily:FB,flexShrink:0}}>🗑</button>
      </div>)}</div>
    :tab==='mod'?(<div>
      <div style={{fontWeight:700,color:C.am,fontSize:13,marginBottom:12}}>🛡️ Moderatorzy ({mods.length})</div>
      {mods.length>0&&<div style={{marginBottom:14}}>
        <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:6}}>Aktualni moderatorzy</div>
        {users.filter(u=>mods.includes(u.id)).map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 9px',background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:7,marginBottom:4}}>
          <span style={{fontWeight:600,fontSize:13,color:C.tx,flex:1}}>🛡️ {u.username}</span>
          <button onClick={()=>toggleMod(u.id)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>Odbierz</button>
        </div>)}
      </div>}
      <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:6}}>Nadaj rolę moderatora</div>
      {users.filter(u=>!u.isAdmin&&!mods.includes(u.id)).map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 9px',background:C.dim,borderRadius:7,marginBottom:4}}>
        <span style={{fontWeight:600,fontSize:13,color:C.tx,flex:1}}>{u.username}</span>
        <span style={{fontSize:10,color:C.mu}}>{u.email?.split('@')[0]||'—'}</span>
        <button onClick={()=>toggleMod(u.id)} style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>+ Moderator</button>
      </div>)}
    </div>)
    :tab==='rep'?(<div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10}}>
        {[['all','Wszystkie'],['await_admin','Czeka na admina'],['new','Nowe'],['await_user','Czeka na usera'],['resolved','Rozwiązane']].map(([id,label])=>(
          <button key={id} onClick={()=>setRepFilter(id)} style={{background:repFilter===id?`${C.am}22`:C.dim,color:repFilter===id?C.am:C.mu,border:`1px solid ${repFilter===id?C.am+'44':C.bd}`,borderRadius:16,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{label}</button>
        ))}
      </div>
      {reportsForView.length===0?<div style={{color:C.mu,textAlign:'center',padding:20}}>Brak zgłoszeń dla tego filtra.</div>:reportsForView.map(r=>{const repMeta=getRepStateMeta(r);const slaMeta=getRepSlaMeta(r);return(<div key={r.id} onClick={()=>setActiveReport(r)} style={{background:C.dim,border:`1px solid ${slaMeta.isUrgent?C.rd+'66':r.status==='resolved'?C.gr+'33':C.rd+'33'}`,borderRadius:8,padding:'10px 12px',marginBottom:6,cursor:'pointer',boxShadow:slaMeta.isUrgent?'0 0 0 1px rgba(248,113,113,0.25)':'none'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
          <span style={{fontWeight:700,fontSize:12,color:C.tx}}>🚩 {r.type} — «{r.targetName||r.targetId}»</span>
          <div style={{display:'flex',gap:5}}>
            <span style={{background:`${repMeta.color}16`,color:repMeta.color,border:`1px solid ${repMeta.color}33`,borderRadius:5,padding:'2px 8px',fontSize:10,fontFamily:FB,fontWeight:700}}>{repMeta.label}</span>
            <span style={{background:`${slaMeta.color}16`,color:slaMeta.color,border:`1px solid ${slaMeta.color}33`,borderRadius:5,padding:'2px 8px',fontSize:10,fontFamily:FB,fontWeight:700}}>⏱ {slaMeta.label}</span>
            <button onClick={e=>{e.stopPropagation();resolveOneReport(r.id);}} style={{background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}33`,borderRadius:5,padding:'2px 8px',cursor:'pointer',fontSize:10,fontFamily:FB}}>✓ Rozwiązano</button>
            <button onClick={e=>{e.stopPropagation();deleteOneReport(r.id);}} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:5,padding:'2px 8px',cursor:'pointer',fontSize:10,fontFamily:FB}}>🗑</button>
          </div>
        </div>
        <div style={{fontSize:11,color:C.mu,display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
          <span>Powód: <strong style={{color:C.tx}}>{r.reason}</strong> · Zgłosił: {r.reporterName} · {new Date(r.date).toLocaleDateString()}</span>
          {!!r.reporterName&&onOpenDMUser&&<button onClick={e=>{e.stopPropagation();onOpenDMUser({id:r.reporterId,username:r.reporterName});}} style={{background:`${C.bl}16`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:10,fontFamily:FB,fontWeight:600}}>
            ✉️ Napisz PW
          </button>}
        </div>
      </div>);})}
    </div>)
    :tab==='bat'?<BattleAdminTab C={C} lang={lang}/>
    :tab==='nearby'?(<div style={{padding:'12px 0'}}>
      <div style={{background:`${C.bl}12`,border:`1px dashed ${C.bl}44`,borderRadius:12,padding:'28px 20px',textAlign:'center'}}>
        <div style={{fontSize:48,marginBottom:12}}>📍</div>
        <div style={{fontFamily:FT,fontSize:18,color:C.tx,marginBottom:8}}>Kucharze w Twojej okolicy</div>
        <div style={{fontSize:13,color:C.mu,marginBottom:16,lineHeight:1.7}}>
          Funkcja w przygotowaniu 🚀<br/>
          Będziesz mógł odkrywać kucharzy w promieniu <strong style={{color:C.tx}}>1–500 km</strong> od Ciebie.<br/>
          Wymaga zgody użytkownika na udostępnienie lokalizacji.
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,color:C.mu,fontSize:12}}>
          <span>1 km</span>
          <input type="range" min={1} max={500} defaultValue={50} disabled style={{width:140,accentColor:C.am,opacity:0.4}}/>
          <span>500 km</span>
        </div>
        <div style={{marginTop:10,fontSize:11,color:C.mu,opacity:0.6}}>Suwak dystansu – wkrótce aktywny</div>
      </div>
    </div>)
    :tab==='f'?(<div>
        <div style={{marginBottom:14}}>
          <Lb C={C} ch={t.famCode}/>
          <div style={{display:'flex',gap:8,marginBottom:8}}>
            <button onClick={genCode} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'7px 14px',cursor:'pointer',fontSize:13,fontFamily:FB,fontWeight:600}}>{t.codeGen}</button>
            {newCode&&<div style={{background:C.dim,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'7px 12px',color:C.tx,fontWeight:700,fontSize:15,letterSpacing:'0.1em'}}>{newCode}</div>}
          </div>
          {codes.slice(0,5).map(c=><div key={c.code} style={{display:'flex',justifyContent:'space-between',padding:'5px 8px',background:C.dim,borderRadius:6,marginBottom:4,fontSize:12}}>
            <span style={{color:C.tx,fontWeight:700}}>{c.code}</span>
            <span style={{color:C.mu}}>{c.createdAt?.slice(0,10)}</span>
          </div>)}
        </div>
        <Dv C={C}/>
          <div style={{color:C.mu,fontSize:12,lineHeight:1.6}}>Ustaw tier <strong style={{color:'#c084fc'}}>Rodzina 🔒</strong> tylko dla prywatnych kont rodzinnych. Tę rolę może nadać wyłącznie administrator.</div>
      </div>):null}
    {activeReport&&<Mdl C={C} o={()=>{setActiveReport(null);setReportReply('');setReportThreadErr('');}} ti={`🚩 Zgłoszenie: ${activeReport.type}`} mW={760}>
      <div style={{padding:'12px 14px',display:'flex',flexDirection:'column',gap:10}}>
        {(()=>{const sla=getRepSlaMeta(activeReport);return(<div style={{fontSize:11,color:sla.color,background:`${sla.color}14`,border:`1px solid ${sla.color}33`,borderRadius:7,padding:'6px 9px',fontWeight:700}}>⏱ SLA: {sla.label}{sla.isUrgent?' — Wymaga pilnej reakcji admina':''}</div>);})()}
        <div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'9px 10px',fontSize:12,color:C.mu,lineHeight:1.6}}>
          <div><strong style={{color:C.tx}}>Cel:</strong> «{activeReport.targetName||activeReport.targetId||'app'}»</div>
          <div><strong style={{color:C.tx}}>Powód:</strong> {activeReport.reason||'—'} · <strong style={{color:C.tx}}>Status:</strong> {activeReport.status==='resolved'?'resolved':'pending'}</div>
          <div><strong style={{color:C.tx}}>Zgłosił:</strong> {activeReport.reporterName||'Anon'} · {new Date(activeReport.date).toLocaleString()}</div>
          {!!activeReport.text&&<div style={{marginTop:6,paddingTop:6,borderTop:`1px solid ${C.bd}`}}><strong style={{color:C.tx}}>Opis:</strong> {activeReport.text}</div>}
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button onClick={()=>resolveOneReport(activeReport.id)} style={{background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}33`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>✓ Oznacz jako rozwiązane</button>
          <button onClick={()=>deleteOneReport(activeReport.id)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>🗑 Usuń zgłoszenie</button>
          {!!activeReport.reporterName&&onOpenDMUser&&<button onClick={()=>onOpenDMUser({id:activeReport.reporterId,username:activeReport.reporterName})} style={{background:`${C.bl}16`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>↗ Otwórz pełny PW</button>}
        </div>
        <div style={{fontSize:11,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em'}}>Rozmowa ze zgłaszającym</div>
        {!activeReport.reporterId?<div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'12px',fontSize:12,color:C.mu}}>Brak użytkownika przypisanego do zgłoszenia.</div>:(<>
          <div style={{background:C.inp,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',height:260,overflowY:'auto',display:'flex',flexDirection:'column',gap:6}}>
            {reportThreadLoading&&<div style={{textAlign:'center',color:C.mu,padding:'8px 0',fontSize:12}}>⏳ Ładowanie rozmowy...</div>}
            {!reportThreadLoading&&reportThread.length===0&&<div style={{textAlign:'center',color:C.mu,padding:'16px 0',fontSize:12}}>Brak wiadomości w tej rozmowie.</div>}
            {reportThread.map((m,i)=>{const isMe=m.fromUserId===sess?.id;return(<div key={m.id||i} style={{display:'flex',justifyContent:isMe?'flex-end':'flex-start'}}>
              <div style={{maxWidth:'78%',background:isMe?`${C.am}22`:C.dim,border:`1px solid ${isMe?C.am+'33':C.bd}`,borderRadius:isMe?'12px 12px 2px 12px':'12px 12px 12px 2px',padding:'7px 9px',fontSize:12,color:C.tx,wordBreak:'break-word'}}>
                <div style={{fontSize:10,color:C.mu,marginBottom:2}}>{isMe?(sess?.username||'Admin'):(activeReport.reporterName||m.fromUserName||'User')} · {new Date(m.createdAt||m.ts||0).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div>
                {m.text}
              </div>
            </div>);})}
            <div ref={reportThreadEndRef}/>
          </div>
          {!!reportThreadErr&&<div style={{fontSize:11,color:C.rd,background:`${C.rd}14`,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'6px 8px'}}>{reportThreadErr}</div>}
          <div style={{display:'flex',gap:6}}>
            <input value={reportReply} onChange={e=>setReportReply(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendReportReply()} maxLength={500} placeholder="Dopytaj użytkownika o szczegóły..." style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'8px 10px',fontSize:12,fontFamily:FB,outline:'none'}}/>
            <button onClick={sendReportReply} disabled={!reportReply.trim()} style={{background:reportReply.trim()?C.am:C.dim,color:reportReply.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'8px 11px',cursor:reportReply.trim()?'pointer':'default',fontSize:12,fontWeight:700,fontFamily:FB}}>Wyślij</button>
          </div>
        </>)}
      </div>
    </Mdl>}
  </div>);
}

function getProfileThemeMeta(profileTheme){
  const themeId=profileTheme||'none';
  return PROF_PAGE_THEMES[themeId]||PROF_PAGE_THEMES.none;
}
const PROFILE_FRAME_STYLES={
  none:{},
  classic:{borderColor:'rgba(148,163,184,0.62)',boxShadow:'0 10px 24px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(148,163,184,0.18)'},
  soft_glow:{borderColor:'rgba(96,165,250,0.58)',boxShadow:'0 10px 24px rgba(0,0,0,0.34), 0 0 18px rgba(96,165,250,0.16), inset 0 0 0 1px rgba(96,165,250,0.2)'},
  chef_bronze:{borderColor:'rgba(205,127,50,0.72)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(205,127,50,0.28)'},
  chef_silver:{borderColor:'rgba(192,192,192,0.74)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(192,192,192,0.28)'},
  chef_diamond:{borderColor:'rgba(0,212,255,0.76)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), 0 0 16px rgba(0,212,255,0.2), inset 0 0 0 1px rgba(0,212,255,0.24)'},
  gold:{borderColor:'rgba(255,215,120,0.78)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(255,215,120,0.3), inset 0 1px 0 rgba(255,255,255,0.06)'},
  ember:{borderColor:'rgba(248,113,113,0.78)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(248,113,113,0.3), inset 0 1px 0 rgba(255,255,255,0.06)',animation:'pulse 2.4s ease-in-out infinite'},
};
const PROFILE_ACCENT_STYLES={
  none:{},
  crimson:{chipBg:'rgba(248,113,113,0.16)',chipBd:'rgba(248,113,113,0.45)',chipTx:'#fda4af'},
  arcane:{chipBg:'rgba(167,139,250,0.16)',chipBd:'rgba(167,139,250,0.45)',chipTx:'#c4b5fd'},
};
function ProfileHeroCard({C,lang,username,profile,stats,compact,tierLabel,tierColor,isAdmin=false,isModerator=false,isFamily=false}){
  const meta=normalizeProfileMeta(profile||{});
  const themeMeta=getProfileThemeMeta(meta.profileTheme);
  const themeBg=themeMeta.bg||null;
  const decor=themeMeta.decor||[];
  const nickAnim=PROF_ANIM_STYLE[meta.animation||'none']||{};
  const frameStyle=PROFILE_FRAME_STYLES[meta.frameStyle||'none']||PROFILE_FRAME_STYLES.none;
  const accentStyle=PROFILE_ACCENT_STYLES[meta.accentStyle||'none']||PROFILE_ACCENT_STYLES.none;
  const emblemMap={none:null,season:'🍃'};
  const pl=lang==='pl';
  const unlockedPerkBadges=(meta.unlockedBadges||[]).map(k=>PERK_BADGES.find(b=>b.unlockKey===k)).filter(Boolean);
  const allBadges=[...BADGES,...unlockedPerkBadges];
  return(<div style={{background:themeBg||C.card,border:`1px solid ${frameStyle.borderColor||(themeBg?'rgba(255,215,120,0.5)':C.am+'66')}`,borderRadius:16,padding:compact?'16px 14px':'28px 24px',textAlign:'center',position:'relative',overflow:'hidden',boxShadow:frameStyle.boxShadow||'0 16px 36px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.06)',animation:'profileHeroIn .35s ease-out'}}>
    {!themeBg&&<div style={{position:'absolute',inset:0,background:`radial-gradient(ellipse at 50% 0%, ${C.am}15, transparent 70%)`,pointerEvents:'none'}}/>}
    <div style={{position:'absolute',inset:0,background:themeBg?'linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.25))':'none',pointerEvents:'none'}}/>
    <div style={{position:'absolute',inset:0,background:'linear-gradient(120deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0) 38%)',pointerEvents:'none'}}/>
    {decor.map((d,i)=><span key={i} aria-hidden="true" style={{position:'absolute',top:d.t,left:d.l,right:d.r,bottom:d.b,fontSize:d.fs,opacity:d.op,transform:`rotate(${d.ro||0}deg)`,pointerEvents:'none',userSelect:'none',lineHeight:1}}>{d.e}</span>)}
    <div style={{position:'relative',zIndex:1}}>
      <div style={{fontSize:compact?54:72,lineHeight:1.1,marginBottom:compact?8:10}}>{meta.avatar||'👨‍🍳'}</div>
      <div style={{fontFamily:FT,fontSize:compact?20:26,fontWeight:700,color:(meta.color||C.am),textShadow:themeBg?'0 1px 10px rgba(0,0,0,0.45)':'none',...nickAnim,marginBottom:4,display:'flex',alignItems:'center',justifyContent:'center',gap:8}}>
        <span>{username}</span>
        {emblemMap[meta.profileEmblem||'none']&&<span title={pl?'Sezonowy emblemat':'Seasonal emblem'} style={{fontSize:compact?16:18,filter:'drop-shadow(0 0 6px rgba(255,255,255,0.4))'}}>{emblemMap[meta.profileEmblem||'none']}</span>}
      </div>
      {(isAdmin||isModerator||isFamily)&&<div style={{display:'flex',justifyContent:'center',gap:6,flexWrap:'wrap',marginBottom:5}}>
        {isAdmin&&<span style={{background:`${C.rd}22`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:999,padding:'2px 9px',fontSize:compact?9:10,fontWeight:700}}>ADMIN</span>}
        {isModerator&&!isAdmin&&<span style={{background:`${C.am}22`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:999,padding:'2px 9px',fontSize:compact?9:10,fontWeight:700}}>MOD</span>}
        {isFamily&&!isAdmin&&<span style={{background:'#c084fc22',color:'#c084fc',border:'1px solid #c084fc66',borderRadius:999,padding:'2px 9px',fontSize:compact?9:10,fontWeight:700}}>FAMILY</span>}
      </div>}
      {!!tierLabel&&<div style={{marginBottom:5}}><span style={{background:`${tierColor||C.mu}22`,color:tierColor||C.mu,border:`1px solid ${tierColor||C.mu}44`,borderRadius:999,padding:'2px 10px',fontSize:compact?10:11,fontWeight:700}}>{tierLabel}</span></div>}
      {!!meta.profileMilestone&&<div style={{color:themeBg?'rgba(255,255,255,0.82)':C.am,fontSize:compact?10:11,maxWidth:460,margin:'0 auto 4px',lineHeight:1.4,fontWeight:700}}>🏁 {meta.profileMilestone}</div>}
      {!!meta.bio&&<div style={{color:themeBg?'rgba(255,255,255,0.86)':C.mu,fontSize:compact?12:13,maxWidth:460,margin:'6px auto',lineHeight:1.6,textShadow:themeBg?'0 1px 6px rgba(0,0,0,0.36)':'none'}}>{meta.bio}</div>}
      {!!meta.proIntro&&<div style={{color:themeBg?'rgba(255,255,255,0.92)':C.tx,fontSize:compact?11:12,maxWidth:420,margin:'4px auto 2px',lineHeight:1.5,fontStyle:'italic'}}>
        ✨ {meta.proIntro}
      </div>}
      {(meta.pinnedBadges||[]).length>0&&<div style={{display:'flex',justifyContent:'center',gap:6,marginTop:8,marginBottom:4}}>
        {(meta.pinnedBadges||[]).map(id=>{const b=allBadges.find(x=>x.id===id);return b?<span key={id} title={b.name} style={{fontSize:compact?20:22,filter:`drop-shadow(0 0 6px ${themeBg?'rgba(255,255,255,0.6)':C.am+'88'})`}}>{b.icon}</span>:null;})}
      </div>}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:compact?8:10,marginTop:compact?10:18}}>
        {[
          [stats.recipes,pl?'Przepisy':'Recipes',themeBg?'#ffd700':C.am],
          [stats.likes,pl?'Polubienia':'Likes',themeBg?'#ff9ca6':C.rd],
          [stats.rating,pl?'Śr. ocena':'Avg. rating',themeBg?'#93f0a8':C.gr],
        ].map(([v,lb,c])=>(
          <div key={lb} style={{background:accentStyle.chipBg||(themeBg?'rgba(0,0,0,0.22)':C.dim),border:`1px solid ${accentStyle.chipBd||(themeBg?'rgba(255,255,255,0.18)':C.bd)}`,borderRadius:10,padding:compact?'8px 6px':'10px 8px',textAlign:'center'}}>
            <div style={{fontFamily:FT,fontSize:compact?20:24,color:c,fontWeight:700}}>{v}</div>
            <div style={{color:accentStyle.chipTx||(themeBg?'rgba(255,255,255,0.66)':C.mu),fontSize:compact?10:11}}>{lb}</div>
          </div>
        ))}
      </div>
    </div>
  </div>);
}

/* ── USER PROFILE PREVIEW (light popup on nick/avatar click) ── */
function UserProfilePreview({C,lang,uid,username,pub,onClose,onViewFull,sess,onOpenDMUser}){
  const userPub=pub.filter(r=>r.authorId===uid);
  const totalLikes=userPub.reduce((s,r)=>s+(r.likes?.length||0),0);
  const avgRatingVals=userPub.flatMap(r=>Object.values(r.ratings||{}));
  const avgRating=avgRatingVals.length?(avgRatingVals.reduce((a,b)=>a+b,0)/avgRatingVals.length).toFixed(1):null;
  const remoteTier=userPub.find(r=>r.authorTier)?.authorTier||'free';
  const remoteTierMeta=TIERS[remoteTier]||TIERS.free;
  const displayTierLabel=remoteTier==='family'?'':remoteTierMeta.label;
  const pl=lang==='pl';
  const [remProf,setRemProf]=useState(()=>normalizeProfileMeta({}));
  const [remLoading,setRemLoading]=useState(false);
  const [remErr,setRemErr]=useState('');
  const [reported,setReported]=useState(false);
  const [profileMsg,setProfileMsg]=useState(null);
  useEffect(()=>{
    if(!profileMsg?.text)return;
    const to=setTimeout(()=>setProfileMsg(null),3000);
    return()=>clearTimeout(to);
  },[profileMsg]);
  useEffect(()=>{
    let mounted=true;
    if(!uid){
      setRemErr(pl?'Brak identyfikatora użytkownika.':'Missing user id.');
      return;
    }
    setRemLoading(true);
    setRemErr('');
    getProfileMeta(uid)
      .then(d=>{if(mounted)setRemProf(normalizeProfileMeta(d||{}));})
      .catch(()=>{if(mounted)setRemErr(pl?'Nie udało się załadować profilu.':'Could not load profile.');})
      .finally(()=>{if(mounted)setRemLoading(false);});
    return()=>{mounted=false;};
  },[uid,pl]);
  const league=getLeagueForLikes(totalLikes, LEAGUES);
  const isMe=sess?.id===uid;
  const mods=()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]');}catch{return[];}};
  const viewerIsMod=sess&&(mods().includes(sess.id)||sess.isAdmin);
  const viewerIsAdmin=!!sess?.isAdmin;
  const targetIsAdmin=!!remProf?.isAdmin;
  const [followBusy,setFollowBusy]=useState(false);
  const isFollowing=Array.isArray(remProf?.followers)?remProf.followers.includes(sess?.id):false;
  const followerCount=(remProf?.followers||[]).length;
  const toggleFollow=async()=>{
    if(!sess?.id||!uid||sess.id===uid||followBusy)return;
    setFollowBusy(true);
    const nextFollow=!isFollowing;
    try{
      const { nextActorMeta, nextTargetMeta }=await updateFollowRelation({actorUserId:sess.id,targetUserId:uid,follow:nextFollow});
      saveProfApp(normalizeProfileMeta(nextActorMeta),sess.id);
      const nextFollowers=Array.isArray(nextTargetMeta?.followers)?nextTargetMeta.followers:[];
      setRemProf(prev=>normalizeProfileMeta({...prev,followers:nextFollowers}));
      setProfileMsg({type:'ok',text:nextFollow?(pl?'Obserwujesz tego użytkownika.':'Now following this user.'):(pl?'Przestałeś obserwować.':'Unfollowed.')});
    }catch{
      setProfileMsg({type:'warn',text:pl?'Nie udało się zapisać obserwowania.':'Could not save follow state.'});
    }finally{
      setFollowBusy(false);
    }
  };
  const doReport=async()=>{
    if(reported)return;
    const payload={type:'user',targetId:uid,targetName:username,reason:'User report',reporterId:sess?.id,reporterName:sess?.username};
    try{
      const ok=await createReport(payload);
      if(!ok){
        const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
        saveReportsLocal([rep,...getReportsLocal()]);
      }
    }catch{
      const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
      saveReportsLocal([rep,...getReportsLocal()]);
      setProfileMsg({type:'warn',text:pl?'Zgłoszenie zapisane lokalnie (offline).':'Report saved locally (offline).'});
    }
    setReported(true);
    if(!profileMsg?.text)setProfileMsg({type:'ok',text:pl?'Zgłoszenie wysłane.':'Report sent.'});
  };
  const doBan=()=>{
    if(!window.confirm(`Zbanować użytkownika ${username}?`))return;
    setProfileMsg({type:'ok',text:pl?'Żądanie bana wysłane do systemu.':'Ban request sent to system.'});
  };
  const doKick=()=>setProfileMsg({type:'ok',text:pl?`Wyrzucono ${username} z czatu (lokalnie).`:`Kicked ${username} from chat (local).`});
  return(
    <div style={{position:'fixed',inset:0,zIndex:998,background:'rgba(0,0,0,0.76)',backdropFilter:'blur(4px)'}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',background:C.card,border:`1px solid ${C.bd}`,borderRadius:16,padding:'16px',width:420,maxWidth:'92vw',boxShadow:'0 20px 60px rgba(0,0,0,0.6)',zIndex:999}}>
        <button onClick={onClose} style={{position:'absolute',top:10,right:12,background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:18,lineHeight:1}}>✕</button>
        {remLoading&&<div style={{background:`${C.bl}12`,border:`1px solid ${C.bl}33`,borderRadius:8,padding:'8px 10px',fontSize:12,color:C.bl,marginBottom:10}}>⏳ {pl?'Ładowanie profilu...':'Loading profile...'}</div>}
        {!!remErr&&<div style={{background:`${C.rd}12`,border:`1px solid ${C.rd}33`,borderRadius:8,padding:'8px 10px',fontSize:12,color:C.rd,marginBottom:10}}>{remErr}</div>}
        {!remLoading&&<ProfileHeroCard C={C} lang={lang} username={username||'User'} profile={remProf} compact tierLabel={displayTierLabel} tierColor={remoteTierMeta.color} isAdmin={targetIsAdmin} isModerator={mods().includes(uid)} isFamily={remoteTier==='family'} stats={{recipes:userPub.length,likes:totalLikes,rating:avgRating||'—'}}/>}
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,margin:'8px 0 12px'}}>
          <div style={{fontSize:12,color:league.color,fontWeight:600}}>{league.icon} {league.name[lang]||league.name.pl}</div>
          {!isMe&&<span style={{fontSize:10,background:`${C.bl}18`,color:C.bl,borderRadius:4,padding:'1px 6px',fontWeight:700}}>👥 {followerCount}</span>}
          {targetIsAdmin&&<span style={{fontSize:10,background:`${C.rd}22`,color:C.rd,borderRadius:4,padding:'1px 6px',fontWeight:700}}>ADMIN</span>}
          {remoteTier==='family'&&!targetIsAdmin&&<span style={{fontSize:10,background:'#c084fc22',color:'#c084fc',borderRadius:4,padding:'1px 6px',fontWeight:700}}>FAMILY</span>}
          {remoteTier!=='family'&&!targetIsAdmin&&mods().includes(uid)&&<span style={{fontSize:10,background:`${C.am}22`,color:C.am,borderRadius:4,padding:'1px 6px',fontWeight:700}}>MOD</span>}
        </div>
        {userPub.slice(0,3).map(r=><div key={r.id} style={{display:'flex',alignItems:'center',gap:7,padding:'5px 8px',background:C.dim,borderRadius:7,marginBottom:4,border:`1px solid ${C.bd}`}}>
          <span style={{fontSize:15}}>{ME[r.meatType]||'🍽️'}</span>
          <span style={{fontSize:12,color:C.tx,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</span>
          <span style={{fontSize:10,color:C.mu}}>❤️{r.likes?.length||0}</span>
        </div>)}
        {!userPub.length&&<div style={{fontSize:12,color:C.mu,textAlign:'center',padding:'8px 0 2px'}}>{pl?'Brak publicznych przepisów.':'No public recipes yet.'}</div>}
        <button onClick={()=>onViewFull&&onViewFull()} disabled={!uid} style={{width:'100%',marginTop:10,background:uid?`${C.am}18`:C.dim,color:uid?C.am:C.mu,border:`1px solid ${uid?C.am+'44':C.bd}`,borderRadius:9,padding:'8px',cursor:uid?'pointer':'not-allowed',fontWeight:700,fontSize:13,fontFamily:FB}}>
          {pl?'Pełny profil →':'Full profile →'}
        </button>
        {/* Akcje kontekstowe — NIE dla własnego profilu */}
        {sess&&!isMe&&(<div style={{marginTop:8,display:'flex',flexDirection:'column',gap:5}}>
          {!!profileMsg?.text&&<div style={{fontSize:11,borderRadius:7,padding:'6px 8px',background:profileMsg.type==='ok'?`${C.gr}14`:`${C.mu}18`,color:profileMsg.type==='ok'?C.gr:C.mu,border:`1px solid ${profileMsg.type==='ok'?C.gr:C.mu}33`}}>{profileMsg.text}</div>}
          <button onClick={toggleFollow} disabled={followBusy} style={{width:'100%',background:isFollowing?`${C.gr}14`:`${C.am}16`,color:isFollowing?C.gr:C.am,border:`1px solid ${isFollowing?C.gr+'44':C.am+'44'}`,borderRadius:8,padding:'6px',cursor:followBusy?'not-allowed':'pointer',fontSize:12,fontFamily:FB,fontWeight:700,opacity:followBusy?0.7:1}}>
            {followBusy?(pl?'Zapisywanie...':'Saving...'):(isFollowing?(pl?'✓ Obserwujesz':'✓ Following'):(pl?'＋ Obserwuj':'＋ Follow'))}
          </button>
          {/* Zwykły użytkownik */}
          <button onClick={()=>{onOpenDMUser&&onOpenDMUser({id:uid,username,starterText:pl?'Hej! Wpadłem na Twój profil i chętnie pogadam o przepisach 👋':'Hey! I found your profile and would love to chat about recipes 👋'});setProfileMsg({type:'ok',text:pl?'Otwieram rozmowę PW.':'Opening DM.'});}} style={{width:'100%',background:`${C.bl}14`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:8,padding:'6px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>
            {pl?'✉️ Napisz PW':'✉️ Send DM'}
          </button>
          {!viewerIsMod&&<button onClick={doReport} style={{width:'100%',background:reported?`${C.gr}18`:`${C.rd}12`,color:reported?C.gr:C.rd,border:`1px solid ${reported?C.gr+'44':C.rd+'33'}`,borderRadius:8,padding:'6px',cursor:reported?'default':'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>
            {reported?(pl?'✓ Zgłoszono':'✓ Reported'):(pl?'🚩 Zgłoś użytkownika':'🚩 Report user')}
          </button>}
          {/* Moderator */}
          {viewerIsMod&&!viewerIsAdmin&&(<>
            <div style={{fontSize:10,color:C.am,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:2}}>🛡️ {pl?'Opcje moderatora':'Moderator actions'}</div>
            <div style={{display:'flex',gap:5}}>
              <button onClick={doReport} style={{flex:1,background:`${C.rd}12`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'🚩 Zgłoś':'🚩 Report'}</button>
              <button onClick={doKick} style={{flex:1,background:`${C.am}12`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'👢 Kick':'👢 Kick'}</button>
              <button onClick={doBan} style={{flex:1,background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'🔨 Ban':'🔨 Ban'}</button>
            </div>
          </>)}
          {/* Admin */}
          {viewerIsAdmin&&(<>
            <div style={{fontSize:10,color:C.rd,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:2}}>⚙️ {pl?'Panel admina':'Admin panel'}</div>
            <div style={{display:'flex',gap:5}}>
              <button onClick={doKick} style={{flex:1,background:`${C.am}12`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'👢 Kick':'👢 Kick'}</button>
              <button onClick={doBan} style={{flex:1,background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'🔨 Ban':'🔨 Ban'}</button>
            </div>
            <button onClick={async()=>{const enabled=!mods().includes(uid);try{await setModerator(uid,enabled);}catch{}const m=mods();const next=enabled?[...m,uid]:m.filter(x=>x!==uid);localStorage.setItem('kai_moderators',JSON.stringify(next));alert(next.includes(uid)?`${username} jest teraz moderatorem.`:`${username} nie jest już moderatorem.`);}} style={{width:'100%',background:`${C.pu}12`,color:C.pu,border:`1px solid ${C.pu}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>
              {mods().includes(uid)?(pl?'🛡️ Usuń moderatora':'🛡️ Remove mod'):(pl?'🛡️ Nadaj moderatora':'🛡️ Make mod')}
            </button>
          </>)}
        </div>)}
      </div>
    </div>
  );
}

/* ── USER PROFILE FULL PAGE ─────────────────────────────────── */
function UserProfileFullView({C,lang,uid,username,pub,onClose,profData,sess,onOpenDMUser}){
  const userPub=pub.filter(r=>r.authorId===uid);
  const totalLikes=userPub.reduce((s,r)=>s+(r.likes?.length||0),0);
  const avgRatingVals=userPub.flatMap(r=>Object.values(r.ratings||{}));
  const avgRating=avgRatingVals.length?(avgRatingVals.reduce((a,b)=>a+b,0)/avgRatingVals.length).toFixed(1):null;
  const remoteTier=userPub.find(r=>r.authorTier)?.authorTier||'free';
  const remoteTierMeta=TIERS[remoteTier]||TIERS.free;
  const pl=lang==='pl';
  const [remoteProf,setRemoteProf]=useState(()=>normalizeProfileMeta(profData||{}));
  const [loading,setLoading]=useState(false);
  const [loadErr,setLoadErr]=useState('');
  useEffect(()=>{
    let mounted=true;
    if(profData){
      setRemoteProf(normalizeProfileMeta(profData));
      setLoadErr('');
      return()=>{mounted=false;};
    }
    if(!uid){
      setLoadErr(pl?'Nie można otworzyć profilu bez identyfikatora użytkownika.':'Cannot open profile without user id.');
      return()=>{mounted=false;};
    }
    setLoading(true);
    setLoadErr('');
    getProfileMeta(uid)
      .then(d=>{if(mounted)setRemoteProf(normalizeProfileMeta(d||{}));})
      .catch(()=>{if(mounted)setLoadErr(pl?'Nie udało się pobrać danych profilu.':'Could not fetch profile data.');})
      .finally(()=>{if(mounted)setLoading(false);});
    return()=>{mounted=false;};
  },[profData,uid,pl]);
  const normalizedProf=normalizeProfileMeta(remoteProf||{});
  const socialLinks=normalizedProf.socialLinks||{};
  const normalizeExtUrl=raw=>{
    const v=String(raw||'').trim();
    if(!v)return '';
    if(/^https?:\/\//i.test(v))return v;
    return `https://${v}`;
  };
  const socialItems=[
    socialLinks.instagram?{id:'ig',label:'Instagram',icon:'📷',href:normalizeExtUrl(socialLinks.instagram)}:null,
    socialLinks.tiktok?{id:'tt',label:'TikTok',icon:'🎵',href:normalizeExtUrl(socialLinks.tiktok)}:null,
    socialLinks.website?{id:'web',label:pl?'Strona':'Website',icon:'🔗',href:normalizeExtUrl(socialLinks.website)}:null,
  ].filter(Boolean);
  const publicCollections=Array.isArray(normalizedProf.publicCollections)?normalizedProf.publicCollections:[];
  const [followBusy,setFollowBusy]=useState(false);
  const isMe=sess?.id===uid;
  const isFollowing=Array.isArray(normalizedProf?.followers)?normalizedProf.followers.includes(sess?.id):false;
  const followerCount=(normalizedProf?.followers||[]).length;
  const toggleFollow=async()=>{
    if(!sess?.id||!uid||isMe||followBusy)return;
    setFollowBusy(true);
    const nextFollow=!isFollowing;
    try{
      const { nextActorMeta, nextTargetMeta }=await updateFollowRelation({actorUserId:sess.id,targetUserId:uid,follow:nextFollow});
      saveProfApp(normalizeProfileMeta(nextActorMeta),sess.id);
      const nextFollowers=Array.isArray(nextTargetMeta?.followers)?nextTargetMeta.followers:[];
      setRemoteProf(prev=>normalizeProfileMeta({...prev,followers:nextFollowers}));
    }finally{
      setFollowBusy(false);
    }
  };
  return(
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.92)',zIndex:1000,display:'flex',flexDirection:'column'}}>
      <div style={{background:C.card,borderBottom:`1px solid ${C.bd}`,padding:'12px 20px',display:'flex',alignItems:'center',gap:12,flexShrink:0}}>
        <button onClick={onClose} style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:8,padding:'6px 14px',cursor:'pointer',fontWeight:700,fontSize:13,fontFamily:FB}}>← {pl?'Wróć':'Back'}</button>
        <span style={{fontFamily:FT,fontSize:16,color:C.tx}}>{pl?'Profil użytkownika':'User Profile'}</span>
        {!isMe&&<div style={{marginLeft:'auto',display:'flex',gap:8}}>
          <button onClick={toggleFollow} disabled={followBusy} style={{background:isFollowing?`${C.gr}18`:`${C.am}18`,color:isFollowing?C.gr:C.am,border:`1px solid ${isFollowing?C.gr+'44':C.am+'44'}`,borderRadius:8,padding:'6px 10px',cursor:followBusy?'not-allowed':'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>
            {followBusy?(pl?'...':'...'):(isFollowing?(pl?'✓ Obserwujesz':'✓ Following'):(pl?'＋ Obserwuj':'＋ Follow'))}
          </button>
          <button onClick={()=>onOpenDMUser&&onOpenDMUser({id:uid,username,starterText:pl?'Cześć! Świetny profil — chętnie wymienię się pomysłami na przepisy 👨‍🍳':'Hi! Great profile — happy to exchange recipe ideas 👨‍🍳'})} style={{background:`${C.bl}14`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>
            {pl?'✉️ PW':'✉️ DM'}
          </button>
        </div>}
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'16px',maxWidth:820,margin:'0 auto',width:'100%'}}>
        {loading&&<div style={{background:`${C.bl}14`,border:`1px solid ${C.bl}33`,borderRadius:9,padding:'9px 12px',color:C.bl,fontSize:13,marginBottom:12}}>⏳ {pl?'Ładowanie profilu...':'Loading profile...'}</div>}
        {!!loadErr&&<div style={{background:`${C.rd}14`,border:`1px solid ${C.rd}33`,borderRadius:9,padding:'9px 12px',color:C.rd,fontSize:13,marginBottom:12}}>{loadErr}</div>}
        <div style={{marginBottom:18}}>
          <ProfileHeroCard C={C} lang={lang} username={username||'User'} profile={normalizedProf} tierLabel={displayTierLabel} tierColor={remoteTierMeta.color} isAdmin={targetIsAdmin} isModerator={mods().includes(uid)} isFamily={remoteTier==='family'} stats={{recipes:userPub.length,likes:totalLikes,rating:avgRating||'—'}}/>
          <div style={{display:'flex',justifyContent:'center',marginTop:8}}>
            <span style={{fontSize:11,color:C.mu,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:999,padding:'4px 10px'}}>👥 {followerCount} {pl?'obserwujących':'followers'}</span>
          </div>
          {socialItems.length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:7,justifyContent:'center',marginTop:9}}>
            {socialItems.map(s=><a key={s.id} href={s.href} target="_blank" rel="noreferrer" style={{fontSize:11,color:C.bl,background:`${C.bl}12`,border:`1px solid ${C.bl}33`,borderRadius:999,padding:'4px 10px',textDecoration:'none'}}>
              {s.icon} {s.label}
            </a>)}
          </div>}
        </div>
        {(normalizedProf.featuredRecipeIds||[]).length>0&&(
          <div style={{marginBottom:14}}>
            <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:8}}>{pl?'⭐ Wyróżnione przepisy':'⭐ Featured recipes'}</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:10}}>
              {(normalizedProf.featuredRecipeIds||[])
                .map(id=>userPub.find(r=>r.id===id))
                .filter(Boolean)
                .slice(0,3+Math.max(0,Number(normalizedProf.showcaseSlotsBonus||0)))
                .map(r=><div key={r.id} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px 10px'}}>
                  <div style={{fontWeight:700,fontSize:12,color:C.tx,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{getRecipeTitleForLang(r,lang)}</div>
                  <div style={{fontSize:10,color:C.mu,marginTop:4}}>⏱ {r.timeMinutes}m · ❤️ {r.likes?.length||0} · ★ {avgR(r.ratings)||'—'}</div>
                </div>)}
            </div>
          </div>
        )}
        {publicCollections.length>0&&(
          <div style={{marginBottom:14}}>
            <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:8}}>{pl?'📚 Publiczne kolekcje':'📚 Public collections'}</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(210px,1fr))',gap:10}}>
              {publicCollections.map(col=>{
                const recs=(col.recipeIds||[]).map(id=>userPub.find(r=>r.id===id)).filter(Boolean);
                return(
                  <div key={col.id||col.name} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px 10px'}}>
                    <div style={{fontWeight:700,fontSize:12,color:C.tx,marginBottom:4,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{col.name||'Collection'}</div>
                    {recs.length===0
                      ?<div style={{fontSize:10,color:C.mu}}>{pl?'Brak publicznych przepisów w kolekcji.':'No public recipes in this collection.'}</div>
                      :<div style={{display:'flex',flexDirection:'column',gap:4}}>
                        {recs.slice(0,3).map(r=><div key={r.id} style={{fontSize:11,color:C.tx,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>• {getRecipeTitleForLang(r,lang)}</div>)}
                      </div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {userPub.length===0
          ?<div style={{textAlign:'center',color:C.mu,padding:40,fontSize:14}}>{pl?'Brak publicznych przepisów.':'No public recipes yet.'}</div>
          :<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:12}}>
            {userPub.map(r=><div key={r.id} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>
              {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:110,objectFit:'cover'}}/>:<div style={{height:60,background:C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:32}}>{ME[r.meatType]||'🍽️'}</div>}
              <div style={{padding:'10px 12px'}}>
                <div style={{fontWeight:600,fontSize:13,color:C.tx,marginBottom:4,lineHeight:1.3}}>{r.title}</div>
                <div style={{fontSize:11,color:C.mu}}>⏱{r.timeMinutes}m · ❤️{r.likes?.length||0} · ★{avgR(r.ratings)||'—'}</div>
              </div>
            </div>)}
          </div>
        }
      </div>
    </div>
  );
}

/* ── PERK SHOP MODAL ────────────────────────────────────────── */
function PerkPreviewTooltip({C,perk,sess}){
  if(!perk)return null;
  const nick=sess?.username||'Nick';
  if(perk.effect==='avatar'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{width:54,height:54,borderRadius:'50%',background:C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:32,margin:'0 auto 6px'}}>{perk.value}</div>
      <div style={{fontSize:11,color:C.tx,fontWeight:600}}>{nick}</div>
    </div>);
  }
  if(perk.effect==='nick_color'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:15,fontWeight:800,color:perk.value}}>{nick}</div>
      <div style={{fontSize:9,color:C.mu,marginTop:4}}>podgląd koloru nicka</div>
    </div>);
  }
  if(perk.effect==='nick_anim'){
    const animMap={galaxy:{animation:'galaxyNick 6s linear infinite',display:'inline-block'},fire:{animation:'fireNick 3s ease-in-out infinite alternate',display:'inline-block'}};
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:15,fontWeight:800,color:C.am,...(animMap[perk.value]||{})}}>{nick}</div>
      <div style={{fontSize:9,color:C.mu,marginTop:4}}>animacja: {perk.value}</div>
    </div>);
  }
  if(perk.effect==='theme'){
    const th=PROF_PAGE_THEMES[perk.value];
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{borderRadius:7,height:42,background:th?.bg||C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>{th?th.icon:perk.icon}</div>
      <div style={{fontSize:10,color:C.tx,textAlign:'center',marginTop:5,fontWeight:600}}>{th?.name||perk.name}</div>
    </div>);
  }
  if(perk.effect==='badge_unlock'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:90,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:34}}>{perk.icon}</div>
      <div style={{fontSize:10,color:C.mu,marginTop:4}}>{perk.name}</div>
    </div>);
  }
  if(perk.effect==='profile_frame'){
    return(<div style={{background:C.card,border:`2px solid ${perk.value==='gold'?'rgba(255,215,120,0.8)':'rgba(248,113,113,0.75)'}`,borderRadius:12,padding:'10px 14px',textAlign:'center',minWidth:120,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:28,marginBottom:4}}>👨‍🍳</div>
      <div style={{fontSize:10,color:C.tx,fontWeight:700}}>{perk.name}</div>
    </div>);
  }
  if(perk.effect==='profile_accent'){
    const accent=perk.value==='arcane'
      ?{bg:'rgba(167,139,250,0.16)',bd:'rgba(167,139,250,0.45)',tx:'#c4b5fd'}
      :{bg:'rgba(248,113,113,0.16)',bd:'rgba(248,113,113,0.45)',tx:'#fda4af'};
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 12px',minWidth:130,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
        {[1,2,3].map(i=><div key={i} style={{background:accent.bg,border:`1px solid ${accent.bd}`,borderRadius:7,padding:'5px 0',textAlign:'center',fontSize:10,color:accent.tx}}>99</div>)}
      </div>
      <div style={{fontSize:10,color:C.mu,marginTop:6,textAlign:'center'}}>{perk.name}</div>
    </div>);
  }
  if(perk.effect==='showcase_slots'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 12px',minWidth:130,boxShadow:'0 4px 20px rgba(0,0,0,0.4)',textAlign:'center'}}>
      <div style={{fontSize:24,marginBottom:4}}>⭐ ⭐ ⭐ ⭐ ⭐</div>
      <div style={{fontSize:10,color:C.tx,fontWeight:700}}>Showcase +{perk.value}</div>
    </div>);
  }
  if(perk.effect==='emblem_unlock'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:28,marginBottom:2}}>Chef {perk.icon}</div>
      <div style={{fontSize:10,color:C.mu}}>{perk.name}</div>
    </div>);
  }
  return null;
}
const PERK_RARITY_META={
  common:{pl:'Common',en:'Common',color:'#94a3b8'},
  rare:{pl:'Rare',en:'Rare',color:'#60a5fa'},
  epic:{pl:'Epic',en:'Epic',color:'#a78bfa'},
  legendary:{pl:'Legendary',en:'Legendary',color:'#f59e0b'},
};
function getPerkRarity(perk){
  if(perk.rarity)return perk.rarity;
  if((perk.price||0)>=8)return 'legendary';
  if((perk.price||0)>=6)return 'epic';
  if((perk.price||0)>=5)return 'rare';
  return 'common';
}
function PerkShopMdl({C,t,lang,sess,onClose,onBought,embedded}){
  const [shop,setShopState]=useState(getShop);
  const [tab,setTab]=useState('all');
  const [buying,setBuying]=useState(null);
  const [msg,setMsg]=useState('');
  const PERK_NAME_EN={
    av_chef2:'Chef Royale 👨‍🍳',av_ramen:'Ramen Master 🍜',av_star:'Star Cook ⭐',av_fire:'Fire Chef 🔥',av_crown:'Crown Chef 👑',
    nick_gold:'Golden Nick ✨',nick_neon:'Neon Nick 💚',nick_galaxy:'Galaxy 🌌',nick_fire_anim:'Fire Anim 🔥',
    th_autumn:'Autumn 🍂',th_winter:'Winter ❄️',th_italian:'Italian Cuisine 🍕',th_street:'Street Food 🌮',th_finedining:'Fine Dining 🍷',th_asian:'Asian 🍜',th_desserts:'Desserts 🍰',th_grill:'Grill 🔥',
    badge_chef:'Badge: Chef Pro 🍴',badge_foodie:'Badge: Foodie 🌮',
    frame_gold:'Frame: Gold 🟨',frame_ember:'Frame: Ember 🔥',
    accent_crimson:'Accent: Crimson ❤️',accent_arcane:'Accent: Arcane ✨',
    showcase_plus:'Showcase+ ⭐',emblem_season:'Season Emblem 🍃',
  };
  const PERK_DESC_EN={
    av_chef2:'Exclusive chef avatar',av_ramen:'Ramen master avatar',av_star:'Cooking star avatar',av_fire:'Fire kitchen avatar',av_crown:'Kitchen king - limited',
    nick_gold:'Gold color with shimmer',nick_neon:'Green neon color',nick_galaxy:'Galaxy animation',nick_fire_anim:'Flame animation',
    th_autumn:'Warm autumn colors',th_winter:'Cool winter vibe',th_italian:'Italian red and green vibe',th_street:'Street energetic style',th_finedining:'Elegant black and gold',th_asian:'Asian neon vibe',th_desserts:'Sweet pink theme',th_grill:'Fire and smoke on dark',
    badge_chef:'Exclusive chef badge',badge_foodie:'Foodie badge',
    frame_gold:'Elegant golden profile frame',frame_ember:'Burning profile frame',
    accent_crimson:'Crimson interface accents',accent_arcane:'Arcane premium accents',
    showcase_plus:'Unlock +2 showcase slots',emblem_season:'Seasonal emblem next to nickname',
  };
  const PKG_NAME_EN={
    pkg_zloty_kucharz:'Golden Chef 👑',
    pkg_neonowy_street:'Neon Street 💚',
    pkg_gwiezdny_kucharz:'Star Chef 🌌',
    pkg_jesienny_ramen:'Autumn Ramen 🍜',
    pkg_ogien_i_dym:'Fire & Smoke 🔥',
  };
  const PKG_DESC_EN={
    pkg_zloty_kucharz:'Crown Chef + Golden Nick + Chef Pro Badge - save ~3 PLN',
    pkg_neonowy_street:'Fire Chef + Neon Nick + Street Food Theme - save ~2 PLN',
    pkg_gwiezdny_kucharz:'Star Cook + Galaxy Nick + Asian Theme - save ~2 PLN',
    pkg_jesienny_ramen:'Ramen Master + Autumn Theme + Foodie Badge - save ~2 PLN',
    pkg_ogien_i_dym:'Chef Royale + Fire Anim Nick + Grill Theme - save ~2 PLN',
  };
  const cats=lang==='pl'
    ?[['all','🛒 Wszystko'],['avatar','🧑 Avatary'],['nick','✨ Nick'],['theme','🎨 Tematy'],['badge',"🏅 Badge'e"],['profile','🛡️ Profil']]
    :[['all','🛒 All'],['avatar','🧑 Avatars'],['nick','✨ Nick'],['theme','🎨 Themes'],['badge','🏅 Badges'],['profile','🛡️ Profile']];
  const shopUi=lang==='pl'
    ?{info:'💡 Każdy perk możesz kupić raz. Płatności są symulowane (wersja demo).',packs:'🎁 Pakiety (najlepsza cena)',owned:'✓ Posiadasz',buyPkg:'Kup pakiet',buy:'Kup',already:'Posiadasz już ten perk.',bought:'✓ Kupiono:',boughtPkg:'✓ Kupiono pakiet:',confirmBuy:'Kup',confirmFor:'za',confirmDemo:'(Demo: symulacja płatności)',activateHint:'Aktywuj w Profil -> Personalizacja'}
    :{info:'💡 Each perk can be bought once. Payments are simulated (demo version).',packs:'🎁 Packages (best value)',owned:'✓ Owned',buyPkg:'Buy package',buy:'Buy',already:'You already own this perk.',bought:'✓ Purchased:',boughtPkg:'✓ Package purchased:',confirmBuy:'Buy',confirmFor:'for',confirmDemo:'(Demo: payment simulation)',activateHint:'Activate in Profile -> Personalization'};
  const isFamilyTier=getTier(sess)==='family';
  const [selectedPerk,setSelectedPerk]=useState(null);
  const [selectedByCategory,setSelectedByCategory]=useState({});
  const [recentlyBought,setRecentlyBought]=useState(()=>{
    try{return JSON.parse(sessionStorage.getItem('kai_recent_perks')||'[]')||[];}catch{return[];}
  });
  const markRecentlyBought=id=>{
    setRecentlyBought(prev=>{
      const next=Array.from(new Set([id,...(prev||[])])).slice(0,8);
      try{sessionStorage.setItem('kai_recent_perks',JSON.stringify(next));}catch{}
      return next;
    });
  };
  const canBuyPerk=id=>{
    if(isFamilyTier)return false;
    const cnt=shop[id]||0;
    return cnt<1;
  };
  const getPerkCategoryKey=perk=>{
    if(!perk)return 'misc';
    if(perk.effect==='profile_frame')return 'frame';
    if(perk.effect==='profile_accent')return 'accent';
    if(perk.effect==='showcase_slots')return 'showcase';
    if(perk.effect==='emblem_unlock')return 'emblem';
    if(perk.effect==='theme')return 'theme';
    if(perk.effect==='avatar')return 'avatar';
    if(perk.effect==='nick_color'||perk.effect==='nick_animation')return 'nick';
    if(perk.effect==='badge_unlock')return 'badge';
    return perk.cat||'misc';
  };
  const cartLabelMap=lang==='pl'
    ?{frame:'Ramka',accent:'Akcent',showcase:'Showcase',emblem:'Emblemat',theme:'Motyw',avatar:'Avatar',nick:'Nick',badge:'Odznaka',misc:'Inne'}
    :{frame:'Frame',accent:'Accent',showcase:'Showcase',emblem:'Emblem',theme:'Theme',avatar:'Avatar',nick:'Nickname',badge:'Badge',misc:'Other'};
  const selectedIds=Object.values(selectedByCategory).filter(Boolean);
  const selectedPerks=selectedIds.map(id=>PERKS.find(p=>p.id===id)).filter(Boolean);
  const missingSelectedPerks=selectedPerks.filter(perk=>canBuyPerk(perk.id));
  const bundleTotal=missingSelectedPerks.reduce((sum,perk)=>sum+Number(perk.price||0),0);
  useEffect(()=>{
    if(!sess?.id)return;
    (async()=>{
      try{
        const serverPerks=await getUserPerks(sess.id);
        if(!serverPerks.length)return;
        const local=getShop(sess.id);
        const merged={...local};
        serverPerks.forEach(id=>{merged[id]=1;});
        saveShop(merged,sess.id);
        setShopState({...merged});
      }catch{}
    })();
  },[sess?.id]);
  const syncPerkToProfile=async(perk)=>{
    if(!sess?.id)return;
    try{
      const prof=getProfApp(sess.id);
      const purchasedPerks={...(prof.purchasedPerks||{}),[perk.id]:1};
      if(perk.effect==='nick_color'){prof.color=perk.value;saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}
      else if(perk.effect==='avatar'){const avs=prof.unlockedAvatars||[];if(!avs.includes(perk.value)){prof.unlockedAvatars=[...avs,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='theme'){const ths=prof.unlockedThemes||[];if(!ths.includes(perk.value)){prof.unlockedThemes=[...ths,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='badge_unlock'){const bds=prof.unlockedBadges||[];if(!bds.includes(perk.value)){prof.unlockedBadges=[...bds,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='profile_frame'){const frs=prof.unlockedFrames||[];if(!frs.includes(perk.value)){prof.unlockedFrames=[...frs,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='profile_accent'){const acs=prof.unlockedAccents||[];if(!acs.includes(perk.value)){prof.unlockedAccents=[...acs,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='showcase_slots'){prof.showcaseSlotsBonus=Math.max(0,Number(prof.showcaseSlotsBonus||0),Number(perk.value||0));saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}
      else if(perk.effect==='emblem_unlock'){const ems=prof.unlockedEmblems||[];if(!ems.includes(perk.value)){prof.unlockedEmblems=[...ems,perk.value];}if(!prof.profileEmblem||prof.profileEmblem==='none')prof.profileEmblem=perk.value;saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}
      prof.purchasedPerks=purchasedPerks;
      saveProfApp(prof,sess.id);
      await updateProfileMeta(sess.id,prof).catch(()=>{});
    }catch(e){}
  };
  const doBuy=async(perk)=>{
    if(!canBuyPerk(perk.id)){setMsg(shopUi.already);setTimeout(()=>setMsg(''),3000);return;}
    setBuying(perk.id);
    await new Promise(r=>setTimeout(r,900));
    const perkName=lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name;
    const ok=window.confirm(`${shopUi.confirmBuy} "${perkName}" ${shopUi.confirmFor} ${perk.price} zł?\n${shopUi.confirmDemo}`);
    if(ok){
      buyPerk(perk.id,1,sess?.id);
      if(sess?.id){try{await grantUserPerk(sess.id,perk.id,'shop');}catch{}}
      setShopState({...getShop(sess.id)});
      markRecentlyBought(perk.id);
      setMsg(`${shopUi.bought} ${perkName} · ${shopUi.activateHint}`);
      await syncPerkToProfile(perk);
      onBought&&onBought();
    }
    setBuying(null);setTimeout(()=>setMsg(''),4500);
  };
  const doBuyBundle=async()=>{
    if(!missingSelectedPerks.length){
      setMsg(lang==='pl'?'Brak nowych elementów do kupienia w zestawie.':'No new items in the selected bundle.');
      setTimeout(()=>setMsg(''),3500);
      return;
    }
    const names=missingSelectedPerks.map(perk=>lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name).join(', ');
    setBuying('bundle_checkout');
    await new Promise(r=>setTimeout(r,500));
    const ok=window.confirm(`${lang==='pl'?'Kup wybrany zestaw':'Buy selected bundle'} (${missingSelectedPerks.length}) ${shopUi.confirmFor} ${bundleTotal} zł?\n${shopUi.confirmDemo}\n${lang==='pl'?'Elementy':'Items'}: ${names}`);
    if(ok){
      for(const perk of missingSelectedPerks){
        buyPerk(perk.id,1,sess?.id);
        if(sess?.id){try{await grantUserPerk(sess.id,perk.id,'shop');}catch{}}
        markRecentlyBought(perk.id);
        await syncPerkToProfile(perk);
      }
      setShopState({...getShop(sess.id)});
      setMsg(`${lang==='pl'?'✓ Kupiono zestaw:':'✓ Bundle purchased:'} ${missingSelectedPerks.length} · ${shopUi.activateHint}`);
      onBought&&onBought();
    }
    setBuying(null);
    setTimeout(()=>setMsg(''),4500);
  };
  const doBuyPkg=async(pkg)=>{
    setBuying(pkg.id);
    await new Promise(r=>setTimeout(r,900));
    const pkgName=lang==='en'?(PKG_NAME_EN[pkg.id]||pkg.name):pkg.name;
    const ok=window.confirm(`${shopUi.confirmBuy} "${pkgName}" ${shopUi.confirmFor} ${pkg.price} zł?\n${shopUi.confirmDemo}\n${lang==='pl'?'Zawiera':'Includes'}: ${pkg.perks.join(', ')}`);
    if(ok){
      const newlyBought=[];
      for(const id of pkg.perks){
        const alreadyOwned=(getShop(sess.id)[id]||0)>0;
        if(alreadyOwned) continue;
        buyPerk(id,1,sess?.id);
        newlyBought.push(id);
        if(sess?.id){try{await grantUserPerk(sess.id,id,'package');}catch{}}
      }
      setShopState({...getShop(sess.id)});
      newlyBought.forEach(markRecentlyBought);
      setMsg(`${shopUi.boughtPkg} ${pkgName} · ${shopUi.activateHint}`);
      for(const id of pkg.perks){const p=PERKS.find(x=>x.id===id);if(p)await syncPerkToProfile(p);}
      onBought&&onBought();
    }
    setBuying(null);setTimeout(()=>setMsg(''),4500);
  };
  const filtered=tab==='all'?PERKS:PERKS.filter(p=>p.cat===tab);
  const inner=(<div style={{padding:'10px 14px'}}>
    <div style={{marginBottom:10,background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:8,padding:'8px 12px',fontSize:12,color:C.am}}>
      {isFamilyTier
        ?(lang==='pl'
          ?'🔓 Tier Rodzina: wszystkie perki i pakiety są odblokowane bez limitu.'
          :'🔓 Family tier: all perks and packages are unlocked with no limits.')
        :shopUi.info}
    </div>
    <div style={{marginBottom:14}}>
      <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:7}}>{shopUi.packs}</div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {PERK_PACKAGES.map(pkg=>{
          const allOwned=isFamilyTier||pkg.perks.every(id=>(shop[id]||0)>0);
          return(<div key={pkg.id} style={{flex:'1 1 180px',background:C.dim,border:`1px solid ${allOwned?C.gr+'44':C.bd}`,borderRadius:10,padding:'12px',position:'relative'}}>
            <div style={{fontSize:22,marginBottom:4}}>{pkg.icon}</div>
            <div style={{fontWeight:700,fontSize:13,color:C.tx,marginBottom:2}}>{lang==='en'?(PKG_NAME_EN[pkg.id]||pkg.name):pkg.name}</div>
            <div style={{fontSize:11,color:C.mu,marginBottom:8,lineHeight:1.4}}>{lang==='en'?(PKG_DESC_EN[pkg.id]||pkg.desc):pkg.desc}</div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:800,fontSize:15,color:C.am}}>{pkg.price} zł</span>
              <button disabled={allOwned||buying===pkg.id} onClick={()=>doBuyPkg(pkg)} style={{background:allOwned?`${C.gr}22`:C.am,color:allOwned?C.gr:'#000',border:`1px solid ${allOwned?C.gr+'44':'transparent'}`,borderRadius:7,padding:'5px 11px',cursor:allOwned?'default':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>{buying===pkg.id?'...':allOwned?shopUi.owned:shopUi.buyPkg}</button>
            </div>
          </div>);
        })}
      </div>
    </div>
    <div style={{display:'flex',gap:0,borderBottom:`1px solid ${C.bd}`,marginBottom:10,overflowX:'auto'}}>
      {cats.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={{padding:'5px 11px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:11,fontWeight:600,fontFamily:FB,whiteSpace:'nowrap'}}>{lb}</button>)}
    </div>
    <div style={{fontSize:10,color:C.mu,marginBottom:8}}>{lang==='pl'?'Kliknij kartę, aby ustawić podgląd i dodać do zestawu. W każdej kategorii możesz mieć 1 wybrany perk.':'Click a card to preview and add it to your set. You can keep one selected perk per category.'}</div>
    {!!selectedPerk&&<div style={{marginBottom:10,background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 12px',display:'flex',alignItems:'center',gap:10}}>
      <PerkPreviewTooltip C={C} perk={PERKS.find(p=>p.id===selectedPerk)} sess={sess}/>
      <div>
        <div style={{fontSize:11,color:C.mu,marginBottom:2,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Podgląd perka':'Perk preview'}</div>
        <div style={{fontSize:13,color:C.tx,fontWeight:700}}>{lang==='en'?(PERK_NAME_EN[selectedPerk]||PERKS.find(p=>p.id===selectedPerk)?.name):PERKS.find(p=>p.id===selectedPerk)?.name}</div>
      </div>
    </div>}
    <div style={{marginBottom:10,background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'9px 11px'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:6}}>
        <div style={{fontSize:11,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Twój zestaw':'Your bundle'}</div>
        <div style={{fontSize:12,color:C.am,fontWeight:800}}>{bundleTotal} zł</div>
      </div>
      {selectedPerks.length===0
        ?<div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Brak wybranych perków.':'No perks selected yet.'}</div>
        :<div style={{display:'grid',gap:5}}>
          {selectedPerks.map(perk=>{
            const catKey=getPerkCategoryKey(perk);
            const owned=!canBuyPerk(perk.id);
            return <div key={perk.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,background:C.dim,border:`1px solid ${owned?C.gr+'44':C.bd}`,borderRadius:7,padding:'5px 8px'}}>
              <div style={{fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                <span style={{color:C.mu}}>{cartLabelMap[catKey]||cartLabelMap.misc}:</span> {lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name}
              </div>
              <div style={{fontSize:10,color:owned?C.gr:C.am,fontWeight:700}}>{owned?(lang==='pl'?'POSIADASZ':'OWNED'):`${perk.price} zł`}</div>
            </div>;
          })}
        </div>}
      <button disabled={!selectedPerks.length||buying==='bundle_checkout'} onClick={doBuyBundle} style={{marginTop:8,background:selectedPerks.length?C.am:C.dim,color:selectedPerks.length?'#000':C.mu,border:'none',borderRadius:7,padding:'7px 10px',cursor:selectedPerks.length?'pointer':'default',fontSize:11,fontWeight:700,fontFamily:FB,width:'100%'}}>
        {buying==='bundle_checkout'?'...':(lang==='pl'?'Kup cały zestaw':'Buy full bundle')}
      </button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:7,maxHeight:320,overflowY:'auto'}}>
      {filtered.map(perk=>{
        const owned=isFamilyTier||(shop[perk.id]||0)>0;
        const fresh=recentlyBought.includes(perk.id);
        const rarity=getPerkRarity(perk);
        const rarityMeta=PERK_RARITY_META[rarity]||PERK_RARITY_META.common;
        const catKey=getPerkCategoryKey(perk);
        const selectedInCat=selectedByCategory[catKey]===perk.id;
        return(<div key={perk.id} onClick={()=>{setSelectedPerk(perk.id);setSelectedByCategory(prev=>({...prev,[catKey]:perk.id}));}} style={{background:C.dim,border:`1px solid ${selectedInCat?C.am:owned?C.gr+'33':C.bd}`,borderRadius:9,padding:'10px 10px 8px',position:'relative',cursor:'pointer',animation:fresh?'profileHeroIn .35s ease-out':'none',boxShadow:fresh?'0 0 0 1px rgba(245,158,11,0.35), 0 0 16px rgba(245,158,11,0.22)':'none'}}>
          {fresh&&<div style={{position:'absolute',top:7,left:7,fontSize:9,fontWeight:700,color:C.am,background:`${C.am}22`,border:`1px solid ${C.am}55`,borderRadius:10,padding:'1px 6px'}}>{lang==='pl'?'NOWE':'NEW'}</div>}
          <div style={{position:'absolute',top:7,right:7,fontSize:9,fontWeight:700,color:rarityMeta.color,background:`${rarityMeta.color}22`,border:`1px solid ${rarityMeta.color}55`,borderRadius:10,padding:'1px 6px'}}>{lang==='pl'?rarityMeta.pl:rarityMeta.en}</div>
          {selectedInCat&&<div style={{position:'absolute',bottom:36,right:7,fontSize:9,fontWeight:700,color:C.am,background:`${C.am}22`,border:`1px solid ${C.am}55`,borderRadius:10,padding:'1px 6px'}}>{lang==='pl'?'W ZESTAWIE':'IN SET'}</div>}
          <div style={{fontSize:24,marginBottom:4}}>{perk.icon}</div>
          <div style={{fontWeight:600,fontSize:12,color:C.tx,marginBottom:2,lineHeight:1.3}}>{lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name}</div>
          <div style={{fontSize:10,color:C.mu,marginBottom:7,lineHeight:1.4}}>{lang==='en'?(PERK_DESC_EN[perk.id]||perk.desc):perk.desc}</div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontWeight:800,fontSize:14,color:owned?C.gr:C.am}}>{owned?'✓':perk.price+' zł'}</span>
            {owned?<span style={{fontSize:10,fontWeight:700,color:C.gr}}>{shopUi.owned}</span>:<button disabled={buying===perk.id} onClick={e=>{e.stopPropagation();doBuy(perk);}} style={{background:C.am,color:'#000',border:'1px solid transparent',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:10,fontWeight:700,fontFamily:FB}}>{buying===perk.id?'...':shopUi.buy}</button>}
          </div>
        </div>);
      })}
    </div>
    {msg&&<div style={{marginTop:8,padding:'7px 11px',background:msg.startsWith('✓')?`${C.gr}18`:`${C.rd}18`,color:msg.startsWith('✓')?C.gr:C.rd,borderRadius:7,fontSize:12,textAlign:'center'}}>{msg}</div>}
  </div>);
  return embedded?inner:<Mdl C={C} o={onClose} ti={lang==='pl'?'🛒 Sklep z perkami':'🛒 Perk shop'} mW={620}>{inner}</Mdl>;
}

/* ── UNIFIED SHOP MODAL (perki + subskrypcje) ───────────────── */
function UnifiedShopMdl({C,t,lang,sess,onClose,onBought,onUpgraded}){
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
    {tab==='subs'?<SubMdl C={C} t={t} lang={lang} sess={sess} onCl={onClose} onUpgraded={onUpgraded} embedded/>
    :<PerkShopMdl C={C} t={t} lang={lang} sess={sess} onClose={onClose} onBought={onBought} embedded/>}
  </Mdl>);
}

/* ── FLOATING CHAT WINDOW ───────────────────────────────────── */
function ChatFloatMdl({C,t,lang,sess,pub,onClose,onViewUser,onOpenRecipe,initialDMUser,onConsumeInitialDMUser,isMobile}){
  const pl=lang==='pl';
  const [tab,setTab]=useState('chat');
  const [chatTab,setChatTab]=useState('pl');
  const [chatMsgs,setChatMsgs]=useState([]);
  const [chatLoading,setChatLoading]=useState(false);
  const [chatIn,setChatIn]=useState('');
  const [chatStatus,setChatStatus]=useState(()=>getSocialModuleStatus('global_chat'));
  const [dmConvs,setDmConvs]=useState([]);
  const [dmLoading,setDmLoading]=useState(false);
  const [dmErr,setDmErr]=useState('');
  const [dmStatus,setDmStatus]=useState(()=>getSocialModuleStatus('direct_messages'));
  const [dmMsgsByPeer,setDmMsgsByPeer]=useState({});
  const [dmHasMoreByPeer,setDmHasMoreByPeer]=useState({});
  const [dmLoadingMore,setDmLoadingMore]=useState(false);
  const [dmReadMap,setDmReadMap]=useState(()=>getDMReadMap(sess?.id));
  const [selDM,setSelDM]=useState(null);
  const [dmIn,setDmIn]=useState('');
  const [blocked,setBlocked]=useState(getBlocked);
  const [reportTxt,setReportTxt]=useState('');
  const [reportSent,setReportSent]=useState(false);
  const [repReason,setRepReason]=useState(null);
  const [clearWarning,setClearWarning]=useState(false);
  const [clearDoneMsg,setClearDoneMsg]=useState('');
  const [actionMsg,setActionMsg]=useState(null);
  const [showRecPick,setShowRecPick]=useState(false);
  const chatEndRef=useRef();const dmEndRef=useRef();const chatListRef=useRef();const dmListRef=useRef();
  const CHAT_CLEAR_KEY='kai_chat_last_clear';
  useEffect(()=>{
    const SIX_HOURS=6*60*60*1000;
    const ONE_MIN=60*1000;
    const check=()=>{
      const last=parseInt(localStorage.getItem(CHAT_CLEAR_KEY)||'0',10);
      const now=Date.now();
      const elapsed=now-last;
      if(elapsed>=SIX_HOURS){
        setChatMsgs(prev=>prev.slice(-6));
        localStorage.setItem(CHAT_CLEAR_KEY,String(now));
        setClearWarning(false);
        setClearDoneMsg(pl?'Czat odświeżony - zachowano 6 ostatnich wiadomości.':'Chat refreshed - kept last 6 messages.');
      } else if(elapsed>=(SIX_HOURS-ONE_MIN)){
        setClearWarning(true);
      } else {
        setClearWarning(false);
      }
    };
    check();
    const iv=setInterval(check,30000);
    return()=>clearInterval(iv);
  },[]);
  useEffect(()=>{
    if(!clearDoneMsg)return;
    const to=setTimeout(()=>setClearDoneMsg(''),5000);
    return()=>clearTimeout(to);
  },[clearDoneMsg]);
  useEffect(()=>{
    if(!actionMsg?.text)return;
    const to=setTimeout(()=>setActionMsg(null),3000);
    return()=>clearTimeout(to);
  },[actionMsg]);
  useEffect(()=>{
    if(tab!=='chat')return;
    setChatLoading(true);
    getGlobalMessages(chatTab).then(d=>{
      setChatMsgs(mergeRealtimeMessages([],d||[],320));setChatLoading(false);
      setChatStatus(getSocialModuleStatus('global_chat'));
    }).catch(()=>{
      setChatStatus(getSocialModuleStatus('global_chat'));
      setChatLoading(false);
    });
    const sub=subscribeGlobalChat(chatTab,msg=>setChatMsgs(prev=>mergeRealtimeMessages(prev,[msg],320)));
    return()=>unsubscribeGlobalChat(sub);
  },[tab,chatTab]);
  useEffect(()=>{
    if(tab!=='chat')return;
    if(isElementNearBottom(chatListRef.current))chatEndRef.current?.scrollIntoView({behavior:'smooth'});
  },[chatMsgs,tab,chatTab]);
  useEffect(()=>{
    if(tab!=='dm'||!selDM)return;
    if(isElementNearBottom(dmListRef.current))dmEndRef.current?.scrollIntoView({behavior:'smooth'});
  },[selDM,dmMsgsByPeer,tab]);
  const sendChat=async()=>{if(!chatIn.trim()||!sess)return;const txt=chatIn.trim();setChatIn('');
    try{
      const sent=await sendGlobalMessage(sess.id,sess.username,txt,chatTab);
      setChatStatus(getSocialModuleStatus('global_chat'));
      setActionMsg({type:'ok',text:pl?'Wiadomość wysłana.':'Message sent.'});
      if(sent?.local){
        setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:sent.id,userId:sent.userId,userName:sent.userName,text:sent.text,createdAt:sent.createdAt}],320));
      }
    }catch(e){
      setChatStatus(getSocialModuleStatus('global_chat'));
      setActionMsg({type:'err',text:pl?'Nie udało się wysłać wiadomości.':'Failed to send message.'});
      setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:gId(),userId:sess.id,userName:sess.username,text:txt,createdAt:new Date().toISOString()}],320));
    }};
  const markPeerRead=(peerId,messages)=>{
    if(!sess?.id||!peerId)return;
    const latest=(messages||[]).filter(m=>m.fromUserId!==sess.id).slice(-1)[0];
    if(!latest?.ts)return;
    setDmReadMap(prev=>{
      const next={...(prev||{}),[peerId]:latest.ts};
      saveDMReadMap(sess.id,next);
      return next;
    });
  };
  const sendDM=async()=>{
    if(!dmIn.trim()||!selDM?.peerName||!sess?.id)return;
    const txt=dmIn.trim();
    setDmIn('');
    setDmErr('');
    try{
      let peerId=selDM.peerId;
      if(!peerId){
        const users=await getPublicProfilesByUsernames([selDM.peerName]);
        const peer=(users||[]).find(u=>String(u.username||'').toLowerCase()===String(selDM.peerName||'').toLowerCase());
        if(!peer?.id){
          setDmErr(pl?'Nie znaleziono użytkownika.':'User not found.');
          return;
        }
        peerId=peer.id;
        setSelDM(prev=>prev?{...prev,peerId}:prev);
      }
      const sent=await sendDirectMessage(sess.id,sess.username,peerId,selDM.peerName,txt);
      setDmStatus(getSocialModuleStatus('direct_messages'));
      setActionMsg({type:'ok',text:pl?'PW wysłana.':'DM sent.'});
      setDmMsgsByPeer(prev=>{
        const curr=prev[peerId]||[];
        return {...prev,[peerId]:mergeRealtimeMessages(curr,[sent],300)};
      });
      setDmConvs(prev=>upsertConversationMeta(prev,{
        peerId,
        peerName:selDM.peerName,
        lastMessageText:txt,
        lastMessageAt:sent.createdAt||new Date().toISOString(),
        lastFromUserId:sent.fromUserId,
        count:(prev.find(c=>c.peerId===peerId)?.count||0)+1,
      }));
    }catch(e){
      setDmStatus(getSocialModuleStatus('direct_messages'));
      setDmErr(pl?'Nie udało się wysłać PW.':'Failed to send DM.');
      setActionMsg({type:'err',text:pl?'Błąd wysyłki PW.':'DM send failed.'});
    }
  };
  const toggleBlock=u=>{const curr=getBlocked();const next=curr.includes(u)?curr.filter(x=>x!==u):[...curr,u];saveBlocked(next);setBlocked(next);};
  const isBlocked=u=>blocked.includes(u);
  useEffect(()=>{
    if(tab!=='dm'||!sess?.id)return;
    let alive=true;
    setDmLoading(true);
    setDmErr('');
    getDirectConversations(sess.id)
      .then(list=>{if(!alive)return;setDmConvs(list||[]);setDmStatus(getSocialModuleStatus('direct_messages'));})
      .catch(()=>{if(!alive)return;setDmErr(pl?'Nie udało się pobrać konwersacji.':'Failed to load conversations.');setDmStatus(getSocialModuleStatus('direct_messages'));})
      .finally(()=>{if(alive)setDmLoading(false);});
    return()=>{alive=false;};
  },[tab,sess?.id,pl]);
  useEffect(()=>{setDmReadMap(getDMReadMap(sess?.id));},[sess?.id]);
  useEffect(()=>{
    if(tab!=='dm'||!sess?.id||!selDM?.peerId)return;
    let alive=true;
    setDmErr('');
    getDirectMessages(sess.id,selDM.peerId,{limit:50})
      .then(msgs=>{
        if(!alive)return;
        const list=msgs||[];
        setDmMsgsByPeer(prev=>({...prev,[selDM.peerId]:mergeRealtimeMessages([],list,300)}));
        setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:list.length>=50}));
        markPeerRead(selDM.peerId,list);
      })
      .catch(()=>{if(!alive)return;setDmErr(pl?'Nie udało się pobrać wiadomości.':'Failed to load messages.');});
    return()=>{alive=false;};
  },[tab,sess?.id,selDM?.peerId,pl]);
  useEffect(()=>{
    if(!sess?.id)return;
    const sub=subscribeDirectMessages(sess.id,msg=>{
      const peerId=msg.fromUserId===sess.id?msg.toUserId:msg.fromUserId;
      const peerName=msg.fromUserId===sess.id?msg.toUserName:msg.fromUserName;
      setDmMsgsByPeer(prev=>{
        const curr=prev[peerId]||[];
        return {...prev,[peerId]:mergeRealtimeMessages(curr,[msg],300)};
      });
      setDmConvs(prev=>upsertConversationMeta(prev,{
        peerId,
        peerName,
        lastMessageText:msg.text,
        lastMessageAt:msg.createdAt,
        lastFromUserId:msg.fromUserId,
        count:(prev.find(c=>c.peerId===peerId)?.count||0)+1,
      }));
      if(selDM?.peerId===peerId){markPeerRead(peerId,[msg]);}
    });
    return()=>unsubscribeDirectMessages(sub);
  },[sess?.id,selDM?.peerId]);
  useEffect(()=>{
    if(!initialDMUser)return;
    const normalized=normalizeInitialDMUser(initialDMUser);
    setTab('dm');
    if(normalized.starterText)setDmIn(normalized.starterText);
    if(normalized.peerId){
      setSelDM(normalized);
      setDmConvs(prev=>prev.some(c=>c.peerId===normalized.peerId)?prev:[...prev,{peerId:normalized.peerId,peerName:normalized.peerName,lastMessageText:'',lastMessageAt:new Date(0).toISOString(),count:0}]);
    }else if(normalized.peerName){
      const found=dmConvs.find(c=>c.peerName===normalized.peerName);
      if(found)setSelDM(found);
    }
    onConsumeInitialDMUser&&onConsumeInitialDMUser();
  },[initialDMUser,dmConvs,onConsumeInitialDMUser]);
  const channels=[[pl?'🇵🇱 Polska':'🇵🇱 Poland','pl'],[pl?'🌍 Worldwide':'🌍 Worldwide','en']];
  const renderChatText=m=>{
    const txt=String(m?.text||'');
    const parsedRecipeMessage=parseRecipeChatMessage(txt);
    if(!parsedRecipeMessage)return txt;
    const { recipeId, title }=parsedRecipeMessage;
    return <button onClick={()=>onOpenRecipe&&onOpenRecipe(recipeId)} style={{background:'none',border:`1px solid ${C.am}55`,borderRadius:6,padding:'2px 6px',color:C.am,cursor:'pointer',fontSize:11,fontFamily:FB,textAlign:'left'}}>📖 {title}</button>;
  };
  const unreadConversations=countUnreadConversations(dmConvs,dmReadMap,sess?.id);
  const loadOlderDM=async()=>{
    if(!sess?.id||!selDM?.peerId||dmLoadingMore)return;
    const curr=dmMsgsByPeer[selDM.peerId]||[];
    const first=curr[0];
    if(!first?.createdAt){setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:false}));return;}
    setDmLoadingMore(true);
    try{
      const older=await getDirectMessages(sess.id,selDM.peerId,{limit:50,before:first.createdAt});
      if(!older.length){setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:false}));setDmLoadingMore(false);return;}
      setDmMsgsByPeer(prev=>({...prev,[selDM.peerId]:mergeRealtimeMessages([...(older||[]),...(prev[selDM.peerId]||[])],[],300)}));
      if(older.length<50)setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:false}));
    }catch{
      setDmErr(pl?'Nie udało się pobrać starszych wiadomości.':'Failed to load older messages.');
    }
    setDmLoadingMore(false);
  };
  return(
    <div style={isMobile
      ?{
        position:'fixed',
        top:0,
        left:0,
        right:0,
        bottom:`calc(${LAYOUT.navMobileHeight}px + env(safe-area-inset-bottom))`,
        zIndex:1200,
        background:C.card,
        display:'flex',
        flexDirection:'column',
        overflow:'hidden',
      }
      :{position:'fixed',bottom:24,right:24,zIndex:1200,width:360,height:520,background:C.card,border:`1px solid ${C.bd}`,borderRadius:16,boxShadow:'0 8px 40px rgba(0,0,0,0.55)',display:'flex',flexDirection:'column',overflow:'hidden'}}>
      <div style={{background:C.dim,padding:'8px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0,borderBottom:`1px solid ${C.bd}`}}>
        <div style={{display:'flex',gap:0}}>
          {[[pl?'💬 Czat':'💬 Chat','chat'],[pl?'✉️ PW':'✉️ DM','dm'],[pl?'🚩 Zgłoszenia':'🚩 Reports','rep']].map(([lb,id])=>(
            <button key={id} onClick={()=>setTab(id)} style={{padding:'4px 10px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:11,fontWeight:600,fontFamily:FB,position:'relative'}}>{lb}{id==='dm'&&unreadConversations>0&&<span style={{marginLeft:4,background:C.rd,color:'#fff',borderRadius:10,padding:'0 5px',fontSize:9,fontWeight:700}}>{unreadConversations}</span>}</button>
          ))}
        </div>
        <button onClick={onClose} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:18,lineHeight:1,padding:'0 4px'}}>✕</button>
      </div>
      {clearWarning&&<div style={{background:`${C.rd}18`,borderBottom:`1px solid ${C.rd}33`,padding:'5px 10px',fontSize:10,color:C.rd,textAlign:'center',flexShrink:0}}>⚠️ {pl?'Chat zostanie wyczyszczony za 1 minutę':'Chat will be cleared in 1 minute'}</div>}
      {!!clearDoneMsg&&<div style={{background:`${C.gr}14`,borderBottom:`1px solid ${C.gr}33`,padding:'5px 10px',fontSize:10,color:C.gr,textAlign:'center',flexShrink:0}}>{clearDoneMsg}</div>}
      {!!actionMsg?.text&&<div style={{background:actionMsg.type==='err'?`${C.rd}14`:`${C.gr}14`,borderBottom:`1px solid ${actionMsg.type==='err'?C.rd:C.gr}33`,padding:'5px 10px',fontSize:10,color:actionMsg.type==='err'?C.rd:C.gr,textAlign:'center',flexShrink:0}}>{actionMsg.text}</div>}
      {(chatStatus?.mode==='degraded'||dmStatus?.mode==='degraded')&&<div style={{background:`${C.rd}14`,borderBottom:`1px solid ${C.rd}33`,padding:'5px 10px',fontSize:10,color:C.rd,textAlign:'center',flexShrink:0}}>
        {pl?'Tryb awaryjny social: część danych może działać lokalnie/offline.':'Social degraded mode: some data may be local/offline.'}
      </div>}
      {tab==='chat'&&(<>
        <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,flexShrink:0,padding:'0 8px',background:C.dim,gap:0,overflowX:'auto'}}>
          {channels.map(([lb,id])=><button key={id} onClick={()=>{setChatTab(id);}} style={{padding:'4px 10px',background:'none',border:'none',borderBottom:`2px solid ${chatTab===id?C.am:'transparent'}`,color:chatTab===id?C.am:C.mu,cursor:'pointer',fontSize:10,fontWeight:600,fontFamily:FB,whiteSpace:'nowrap'}}>{lb}</button>)}
        </div>
        <div ref={chatListRef} style={{flex:1,overflowY:'auto',padding:'8px 10px',display:'flex',flexDirection:'column',gap:5}}>
          {chatLoading&&<div style={{textAlign:'center',color:C.mu,padding:'16px 0',fontSize:12}}>⏳</div>}
          {!chatLoading&&chatMsgs.length===0&&<div style={{textAlign:'center',color:C.mu,padding:'24px 0',fontSize:12}}>{pl?'Brak wiadomości':'No messages'}</div>}
          {chatMsgs.filter(m=>!isBlocked(m.userName||m.username)).map(m=>{const name=m.userName||m.username;const isMe=name===sess?.username||m.userId===sess?.id;return(<div key={m.id} style={{display:'flex',flexDirection:isMe?'row-reverse':'row',gap:5,alignItems:'flex-end'}}>
            <span onClick={()=>onViewUser&&!isMe&&onViewUser({id:m.userId,username:name})} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!isMe&&onViewUser){e.preventDefault();onViewUser({id:m.userId,username:name});}}} role={!isMe&&onViewUser?'button':undefined} tabIndex={!isMe&&onViewUser?0:-1} style={{fontSize:13,flexShrink:0,cursor:!isMe?'pointer':'default'}} title={name}>👤</span>
            <div style={{maxWidth:'76%'}}>
              <div style={{fontSize:10,color:C.mu,marginBottom:1,textAlign:isMe?'right':'left',lineHeight:1.35}}><span onClick={()=>onViewUser&&!isMe&&onViewUser({id:m.userId,username:name})} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!isMe&&onViewUser){e.preventDefault();onViewUser({id:m.userId,username:name});}}} role={!isMe&&onViewUser?'button':undefined} tabIndex={!isMe&&onViewUser?0:-1} style={{fontWeight:700,color:isMe?C.am:C.bl,cursor:!isMe?'pointer':'default'}}>{name}</span> · {new Date(m.createdAt||m.ts||0).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
              <div style={{background:isMe?`${C.am}22`:C.dim,border:`1px solid ${isMe?C.am+'33':C.bd}`,borderRadius:isMe?'12px 12px 2px 12px':'12px 12px 12px 2px',padding:'6px 9px',fontSize:12,lineHeight:1.5,color:C.tx,wordBreak:'break-word'}}>{renderChatText(m)}</div>
            </div>
          </div>);})}
          <div ref={chatEndRef}/>
        </div>
        {sess?(<div style={{padding:'6px 8px',borderTop:`1px solid ${C.bd}`,flexShrink:0}}>
          {/* PRO: udostępnij przepis */}
          {(()=>{const isElite=sess.tier==='pro'||sess.tier==='family';
            if(!isElite||!pub||pub.length===0)return null;
            const myPub=pub.filter(r=>r.authorId===sess.id).slice(0,20);
            if(myPub.length===0)return null;
            return(<div style={{marginBottom:5}}>
              <button onClick={()=>{
                setShowRecPick(v=>!v);
              }} style={{background:`${C.am}12`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:10,fontFamily:FB,fontWeight:600}}>📎 {pl?'Udostępnij przepis':'Share recipe'}</button>
              {showRecPick&&<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px',marginTop:4,maxHeight:110,overflowY:'auto',display:'flex',flexDirection:'column',gap:3}}>
                {myPub.map(r=><button key={r.id} onClick={()=>{
                  const payload=`📖 [recipe:${r.id}] ${r.title}`;
                  sendGlobalMessage(sess.id,sess.username,payload,chatTab)
                    .then(sent=>{
                      setActionMsg({type:'ok',text:pl?'Przepis udostępniony.':'Recipe shared.'});
                      if(sent?.local){setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:sent.id,userId:sent.userId,userName:sent.userName,text:sent.text,createdAt:sent.createdAt}],320));}
                    })
                    .catch(()=>{setActionMsg({type:'err',text:pl?'Nie udało się udostępnić przepisu.':'Failed to share recipe.'});});
                  setShowRecPick(false);
                }} style={{background:'none',border:`1px solid ${C.bd}`,borderRadius:5,padding:'4px 7px',cursor:'pointer',textAlign:'left',fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                  {ME[r.meatType]||'🍽️'} {r.title}
                </button>)}
              </div>}
            </div>);
          })()}
          <div style={{display:'flex',gap:6}}>
            <input value={chatIn} onChange={e=>setChatIn(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendChat()} placeholder={pl?'Napisz...':'Write...'} maxLength={300} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 8px',fontSize:12,fontFamily:FB,outline:'none'}}/>
            <button onClick={sendChat} disabled={!chatIn.trim()} style={{background:chatIn.trim()?C.am:C.dim,color:chatIn.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'6px 10px',cursor:chatIn.trim()?'pointer':'not-allowed',fontWeight:700,fontFamily:FB,fontSize:12}}>{pl?'Wyślij':'Send'}</button>
          </div>
        </div>):<div style={{padding:'7px',borderTop:`1px solid ${C.bd}`,textAlign:'center',color:C.mu,fontSize:11}}>{pl?'Zaloguj się, aby pisać':'Log in to chat'}</div>}
      </>)}
      {tab==='rep'&&(()=>{
        const appRepReasons=pl
          ?['Propozycje ulepszeń','Błąd — coś nie działa','Wygląd / UX','Wydajność','Inne']
          :['Improvement ideas','Bug — something broken','Look & UX','Performance','Other'];
        return(<div style={{flex:1,display:'flex',flexDirection:'column',padding:'10px 12px',gap:8,overflowY:'auto'}}>
          {reportSent?(<div style={{textAlign:'center',padding:'20px 0'}}>
            <div style={{fontSize:32,marginBottom:8}}>✅</div>
            <div style={{fontSize:13,color:C.gr,fontWeight:700}}>{pl?'Zgłoszenie wysłane!':'Report sent!'}</div>
            <button onClick={()=>{setReportSent(false);setRepReason(null);setReportTxt('');}} style={{marginTop:10,background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 12px',cursor:'pointer',fontSize:11,fontFamily:FB}}>+ {pl?'Nowe':'New'}</button>
          </div>):!repReason?(<>
            <div style={{fontSize:11,color:C.mu,lineHeight:1.5}}>{pl?'Wybierz powód zgłoszenia. W następnym kroku opiszesz szczegóły.':'Pick a reason. You will describe details in the next step.'}</div>
            <div style={{display:'flex',flexDirection:'column',gap:5}}>
              {appRepReasons.map(r=><button key={r} type="button" onClick={()=>setRepReason(r)} style={{background:C.dim,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'8px 12px',cursor:'pointer',fontSize:12,textAlign:'left',fontFamily:FB}}>{r}</button>)}
            </div>
          </>):(<>
            <div style={{fontSize:11,color:C.mu,lineHeight:1.5}}>{pl?'Opisz problem lub sugestię. Admin odpisze w ciągu 48h.':'Describe an issue or suggestion. Admin will reply within 48h.'}</div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
              <span style={{fontSize:11,color:C.am,fontWeight:600}}>{repReason}</span>
              <button type="button" onClick={()=>{setRepReason(null);setReportTxt('');}} style={{background:'none',border:'none',color:C.bl,cursor:'pointer',fontSize:11,fontFamily:FB,textDecoration:'underline'}}>{pl?'← Zmień powód':'← Change reason'}</button>
            </div>
            <textarea value={reportTxt} onChange={e=>setReportTxt(e.target.value)} placeholder={pl?'Opisz problem lub sugestię...':'Describe the issue or suggestion...'} maxLength={500} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',fontSize:12,fontFamily:FB,resize:'none',minHeight:120,outline:'none'}}/>
            <button type="button" disabled={!reportTxt.trim()||!sess} onClick={async()=>{
              if(!reportTxt.trim()||!sess||!repReason)return;
              const payload={type:'suggestion',text:reportTxt.trim(),reason:repReason,targetId:'app',targetName:'KuchniAI',reporterId:sess.id,reporterName:sess.username};
              try{
                const ok=await createReport(payload);
                if(!ok){const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};saveReportsLocal([rep,...getReportsLocal()]);}
              }catch{
                const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
                saveReportsLocal([rep,...getReportsLocal()]);
              }
              setReportTxt('');
              setRepReason(null);
              setReportSent(true);
            }} style={{background:reportTxt.trim()?C.am:C.dim,color:reportTxt.trim()?'#000':C.mu,border:'none',borderRadius:8,padding:'8px',cursor:reportTxt.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{pl?'Wyślij':'Send'}</button>
          </>)}
        </div>);
      })()}
      {tab==='dm'&&(<div style={{flex:1,display:'flex',overflow:'hidden'}}>
        <div style={{width:130,flexShrink:0,borderRight:`1px solid ${C.bd}`,overflowY:'auto',background:C.card}}>
          <div style={{padding:'5px 8px 3px',color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.07em',lineHeight:1.3}}>{pl?'Rozmowy':'Conversations'}</div>
          {dmLoading&&<div style={{padding:'6px 8px',fontSize:11,color:C.mu}}>⏳</div>}
          {!dmLoading&&dmConvs.length===0&&<div style={{padding:'6px 8px',fontSize:11,color:C.mu}}>{pl?'Brak rozmów':'No conversations'}</div>}
          {dmConvs.map(u=>{const isBlk=isBlocked(u.peerName);const readAt=Number(dmReadMap?.[u.peerId]||0);const hasUnread=u.lastFromUserId!==sess?.id&&new Date(u.lastMessageAt||0).getTime()>readAt;return(<button key={u.peerId||u.peerName} onClick={()=>!isBlk&&setSelDM(u)} style={{display:'flex',alignItems:'center',gap:5,width:'100%',padding:'7px 8px',background:selDM?.peerId===u.peerId?`${C.am}18`:'none',border:'none',borderBottom:`1px solid ${C.bd}`,cursor:isBlk?'not-allowed':'pointer',opacity:isBlk?0.35:1,textAlign:'left'}}>
            <span style={{fontSize:14}}>👤</span>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{u.peerName}{hasUnread&&<span style={{color:C.rd,marginLeft:4}}>•</span>}</div><div style={{fontSize:10,color:C.mu,lineHeight:1.3}}>{u.count||0} {pl?'wiad.':'msgs'}</div></div>
          </button>);})}
        </div>
        {selDM?(<div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'6px 10px',borderBottom:`1px solid ${C.bd}`,display:'flex',alignItems:'center',gap:6,flexShrink:0}}>
            <span style={{fontWeight:700,fontSize:12,color:C.tx,flex:1}}>{selDM.peerName}</span>
            <button onClick={()=>toggleBlock(selDM.peerName)} style={{background:isBlocked(selDM.peerName)?`${C.rd}18`:C.dim,color:isBlocked(selDM.peerName)?C.rd:C.mu,border:`1px solid ${isBlocked(selDM.peerName)?C.rd+'33':C.bd}`,borderRadius:5,padding:'2px 7px',cursor:'pointer',fontSize:10,fontFamily:FB,lineHeight:1.2}}>
              {isBlocked(selDM.peerName)?(pl?'Odblokuj':'Unblock'):(pl?'🚫 Blok':'🚫 Block')}
            </button>
          </div>
          {isBlocked(selDM.peerName)?<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:C.mu,fontSize:12,flexDirection:'column',gap:6}}><span style={{fontSize:28}}>🚫</span><span>{pl?'Zablokowany':'Blocked'}</span></div>:(<>
            <div ref={dmListRef} style={{flex:1,overflowY:'auto',padding:'8px 10px',display:'flex',flexDirection:'column',gap:4}}>
              {dmHasMoreByPeer[selDM.peerId]&&<button onClick={loadOlderDM} disabled={dmLoadingMore} style={{alignSelf:'center',background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:6,padding:'3px 8px',cursor:dmLoadingMore?'default':'pointer',fontSize:10,fontFamily:FB}}>{dmLoadingMore?(pl?'Ładowanie...':'Loading...'):(pl?'Pokaż starsze':'Load older')}</button>}
              {(dmMsgsByPeer[selDM.peerId]||[]).length===0&&<div style={{textAlign:'center',color:C.mu,fontSize:11,padding:'16px 0'}}>{pl?'Zacznij rozmowę!':'Say hello!'}</div>}
              {(dmMsgsByPeer[selDM.peerId]||[]).map((m,i)=>{const isMe=m.fromUserId===sess?.id;return(<div key={m.id||i} style={{display:'flex',justifyContent:isMe?'flex-end':'flex-start'}}>
                <div style={{background:isMe?`${C.am}22`:C.dim,border:`1px solid ${isMe?C.am+'33':C.bd}`,borderRadius:isMe?'12px 12px 2px 12px':'12px 12px 12px 2px',padding:'6px 9px',maxWidth:'80%',fontSize:12,color:C.tx,wordBreak:'break-word'}}>
                  {m.text}<div style={{fontSize:10,color:C.mu,marginTop:2,textAlign:'right',lineHeight:1.3}}>{new Date(m.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
                </div>
              </div>);})}
              <div ref={dmEndRef}/>
            </div>
            {!!dmErr&&<div style={{padding:'6px 8px',borderTop:`1px solid ${C.bd}`,fontSize:10,color:C.rd,background:`${C.rd}14`}}>{dmErr}</div>}
            <div style={{padding:'6px 8px',borderTop:`1px solid ${C.bd}`,display:'flex',gap:5,flexShrink:0}}>
              <input value={dmIn} onChange={e=>setDmIn(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendDM()} placeholder={pl?`Do ${selDM.peerName}...`:`To ${selDM.peerName}...`} maxLength={500} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 8px',fontSize:12,fontFamily:FB,outline:'none'}}/>
              <button onClick={sendDM} disabled={!dmIn.trim()} style={{background:dmIn.trim()?C.am:C.dim,color:dmIn.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'5px 9px',cursor:dmIn.trim()?'pointer':'not-allowed',fontWeight:700,fontFamily:FB,fontSize:12}}>{pl?'Wyślij':'Send'}</button>
            </div>
          </>)}
        </div>):<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:C.mu,fontSize:12,flexDirection:'column',gap:5}}><span style={{fontSize:28}}>✉️</span><span>{pl?'Wybierz rozmowę':'Pick a conversation'}</span></div>}
      </div>)}
    </div>
  );
}

/* ── RANKINGS VIEW ──────────────────────────────────────────── */
const LEAGUES=[
  {id:'diamond',icon:'💎',name:{pl:'Diament',en:'Diamond'},color:'#00d4ff',min:100},
  {id:'platinum',icon:'🔮',name:{pl:'Platyna',en:'Platinum'},color:'#a78bfa',min:50},
  {id:'gold',icon:'🏆',name:{pl:'Złoto',en:'Gold'},color:'#f59e0b',min:20},
  {id:'silver',icon:'🥈',name:{pl:'Srebro',en:'Silver'},color:'#C0C0C0',min:5},
  {id:'bronze',icon:'🥉',name:{pl:'Brąz',en:'Bronze'},color:'#cd7f32',min:0},
];
function RankingsView({C,t,pub,lang}){
  const pl=lang==='pl';
  const [tab,setTab]=useState('recipes');
  const [streakBoard,setStreakBoard]=useState([]);
  useEffect(()=>{if(tab==='streaks')getStreakLeaderboard().then(d=>setStreakBoard(d)).catch(()=>{});},[tab]);
  const tabs=[['recipes',pl?'🏆 Przepisy':'🏆 Recipes'],['authors',pl?'👤 Autorzy':'👤 Authors'],['likes',pl?'❤️ Polubienia':'❤️ Likes'],['streaks',pl?'🔥 Streaki':'🔥 Streaks'],['leagues',pl?'🎖️ Ligi':'🎖️ Leagues'],['badges',pl?'🏅 Odznaki':'🏅 Badges']];
  const topRecipes=getTopRatedRecipes(pub,20);
  const authors=getTopAuthorsByLikes(pub,20);
  const topLikes=getTopLikedRecipes(pub,20);
  const gam=getGam();
  const leagueAuthors=getLeagueAuthors(pub,LEAGUES).map(a=>({...a,league:a.league||getLeagueForLikes(0,LEAGUES)}));
  const medal=['🥇','🥈','🥉'];
  return(<div style={{flex:1,overflowY:'auto',padding:'20px 24px',color:C.tx}}>
    <h2 style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:22,color:C.am,marginBottom:16}}>🏅 {pl?'Rankingi':'Rankings'}</h2>
    <div style={{display:'flex',gap:0,borderBottom:`1px solid ${C.bd}`,marginBottom:18,overflowX:'auto'}}>
      {tabs.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={getTabButtonStyle(C,tab===id)}>{lb}</button>)}
    </div>
    {tab==='recipes'&&<div>
      <div style={{color:C.mu,fontSize:11,marginBottom:12}}>{pl?'Najwyżej oceniane przepisy (min. 1 ocena)':'Top rated recipes (min. 1 rating)'}</div>
      {topRecipes.length===0?<div style={{color:C.mu,textAlign:'center',padding:24}}>{pl?'Brak danych':'No data'}</div>:topRecipes.map((r,i)=><div key={r.id} style={getRankingMedalStyle(C,i)}>
        <span style={{fontSize:18,minWidth:24}}>{medal[i]||`${i+1}.`}</span>
        <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:13,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</div><div style={{fontSize:11,color:C.mu}}>👤{r.authorName} · {Object.keys(r.ratings||{}).length} {pl?'ocen':'ratings'}</div></div>
        <span style={{background:C.am,color:'#000',borderRadius:6,padding:'3px 8px',fontWeight:800,fontSize:13}}>★{avgR(r.ratings)}</span>
      </div>)}
    </div>}
    {tab==='authors'&&<div>
      <div style={{color:C.mu,fontSize:11,marginBottom:12}}>{pl?'Autorzy z największą liczbą polubień':'Authors sorted by total likes'}</div>
      {authors.map((a,i)=><div key={a.id} style={getRankingMedalStyle(C,i)}>
        <span style={{fontSize:18,minWidth:24}}>{medal[i]||`${i+1}.`}</span>
        <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{a.name}</div><div style={{fontSize:11,color:C.mu}}>📖 {a.recipes} {pl?'przepisów':'recipes'} · ❤️ {a.likes}</div></div>
        {a.ratings.length>0&&<span style={{background:`${C.bl}22`,color:C.bl,borderRadius:6,padding:'3px 8px',fontSize:11,fontWeight:600}}>★{(a.ratings.reduce((s,v)=>s+v,0)/a.ratings.length).toFixed(1)}</span>}
      </div>)}
    </div>}
    {tab==='likes'&&<div>
      <div style={{color:C.mu,fontSize:11,marginBottom:12}}>{pl?'Przepisy z największą liczbą polubień':'Most liked recipes'}</div>
      {topLikes.filter(r=>(r.likes?.length||0)>0).map((r,i)=><div key={r.id} style={getRankingMedalStyle(C,i)}>
        <span style={{fontSize:18,minWidth:24}}>{medal[i]||`${i+1}.`}</span>
        <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:13,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</div><div style={{fontSize:11,color:C.mu}}>👤{r.authorName}</div></div>
        <span style={{background:`${C.rd}22`,color:C.rd,borderRadius:6,padding:'3px 8px',fontWeight:800,fontSize:13}}>❤️{r.likes.length}</span>
      </div>)}
    </div>}
    {tab==='streaks'&&<div>
      <div style={{color:C.mu,fontSize:11,marginBottom:12}}>{pl?'Twój streak + globalny ranking':'Your streak + global leaderboard'}</div>
      <div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:12,padding:'16px',textAlign:'center',marginBottom:14}}>
        <div style={{fontSize:40}}>🔥</div>
        <div style={{fontFamily:"'Playfair Display',Georgia,serif",fontSize:30,color:C.am,fontWeight:700}}>{gam.streak}</div>
        <div style={{color:C.mu,fontSize:13}}>{pl?'dni z rzędu':'days in a row'}</div>
        <div style={{marginTop:8,fontSize:12,color:C.mu}}>🍳 {pl?'Łącznie:':'Total:'} {gam.totalCooked}</div>
      </div>
      {streakBoard.length>0&&<div>
        <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{pl?'Globalny ranking streakov':'Global streak leaderboard'}</div>
        {streakBoard.map((u,i)=><div key={u.id} style={getRankingMedalStyle(C,i)}>
          <span style={{fontSize:16,minWidth:22}}>{medal[i]||`${i+1}.`}</span>
          <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{u.username}</div><div style={{fontSize:11,color:C.mu}}>🍳 {u.total_cooked||0}</div></div>
          <span style={{background:`${C.am}22`,color:C.am,borderRadius:6,padding:'3px 8px',fontWeight:800,fontSize:13}}>🔥{u.streak}</span>
        </div>)}
      </div>}
    </div>}
    {tab==='leagues'&&<div>
      <div style={{color:C.mu,fontSize:11,marginBottom:14}}>{pl?'Ligi oparte na łącznej liczbie polubień przepisów':'Leagues based on total recipe likes'}</div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:18}}>
        {[...LEAGUES].reverse().map(l=><div key={l.id} style={{background:`${l.color}18`,border:`2px solid ${l.color}44`,borderRadius:10,padding:'10px 16px',textAlign:'center',minWidth:90}}>
          <div style={{fontSize:28}}>{l.icon}</div>
          <div style={{fontWeight:700,fontSize:12,color:l.color,marginTop:3}}>{l.name[lang]||l.name.pl}</div>
          <div style={{fontSize:10,color:C.mu}}>≥{l.min} ❤️</div>
        </div>)}
      </div>
      <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{pl?'Autorzy według ligi':'Authors by league'}</div>
      {leagueAuthors.length===0?<div style={{color:C.mu,textAlign:'center',padding:24}}>{pl?'Brak danych':'No data'}</div>:leagueAuthors.map((a,i)=><div key={a.id} style={{background:i===0?`${a.league.color}18`:C.dim,border:`1px solid ${i===0?a.league.color+'44':C.bd}`,borderRadius:8,padding:'9px 12px',display:'flex',alignItems:'center',gap:10,marginBottom:5}}>
        <span style={{fontSize:18,minWidth:24}}>{a.league.icon}</span>
        <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{a.name}</div><div style={{fontSize:11,color:C.mu}}>{a.league.name[lang]||a.league.name.pl}</div></div>
        <span style={{background:`${C.rd}22`,color:C.rd,borderRadius:6,padding:'3px 8px',fontWeight:800,fontSize:13}}>❤️{a.likes}</span>
      </div>)}
    </div>}
    {tab==='badges'&&<div>
      <div style={{color:C.mu,fontSize:11,marginBottom:12}}>{pl?'Twoje odznaki':'Your badges'}</div>
      {gam.badges?.length===0?<div style={{color:C.mu,textAlign:'center',padding:24}}>{pl?'Brak odznak. Gotuj, aby zdobywać!':'No badges yet. Start cooking!'}</div>
      :<div style={{display:'flex',flexWrap:'wrap',gap:8}}>
        {BADGES.filter(b=>gam.badges?.includes(b.id)).map(b=><div key={b.id} style={{background:`${C.am}18`,border:`1px solid ${C.am}44`,borderRadius:10,padding:'10px 14px',textAlign:'center'}}>
          <div style={{fontSize:28}}>{b.icon}</div>
          <div style={{fontSize:11,fontWeight:700,color:C.am,marginTop:3}}>{b.name}</div>
        </div>)}
      </div>}
    </div>}
  </div>);
}

/* ── RECIPE BATTLES ─────────────────────────────────────────── */
const BATTLE_KEY='kai_battle';
const BATTLE_SUBS_KEY='kai_battle_subs';
const getBattle=()=>{try{return JSON.parse(localStorage.getItem(BATTLE_KEY)||'null');}catch{return null;}};
const saveBattle=b=>localStorage.setItem(BATTLE_KEY,JSON.stringify(b));
const getBattleSubs=()=>{try{return JSON.parse(localStorage.getItem(BATTLE_SUBS_KEY)||'[]');}catch{return[];}};
const saveBattleSubs=s=>localStorage.setItem(BATTLE_SUBS_KEY,JSON.stringify(s));

function RecipeBattlesView({C,t,lang,sess,priv,pub}){
  const pl=lang==='pl';
  const [battle,setBattleState]=useState(getBattle);
  const [subs,setSubs]=useState([]);
  const [subsLoading,setSubsLoading]=useState(true);
  const [battleMsg,setBattleMsg]=useState(null);
  const mySub=subs.find(s=>s.userId===sess?.id);
  const daysLeft=battle?.endDate?Math.max(0,Math.ceil((new Date(battle.endDate)-Date.now())/86400000)):0;
  const BATTLE_HINT_KEY='kai_battle_hint_seen';
  const [hintSeen,setHintSeen]=useState(()=>{
    try{return JSON.parse(localStorage.getItem(BATTLE_HINT_KEY)||'{}');}catch{return{};}
  });
  useEffect(()=>{
    setSubsLoading(true);
    getBattleSubmissions().then(d=>{setSubs(d);setSubsLoading(false);}).catch(()=>{setSubs(getBattleSubs());setSubsLoading(false);});
  },[]);
  const vote=async(subId)=>{
    if(!sess)return;
    try{const newVotes=await voteBattleSubmission(subId,sess.id);setSubs(prev=>prev.map(s=>s.id===subId?{...s,votes:newVotes}:s));}
    catch{const next=subs.map(s=>({...s,votes:s.id===subId?(s.votes||[]).includes(sess.id)?s.votes:(s.votes||[]).concat(sess.id):(s.votes||[]).filter(v=>v!==sess.id)}));setSubs(next);}
    const g=getGam();
    const nextGam={...g,battleVotes:(g.battleVotes||0)+1};
    saveGam(nextGam);
    setBattleMsg({type:'ok',text:pl?'Dzięki za głos! Chcesz też obserwować autora?':'Thanks for voting! Maybe follow the author too?'});
  };
  const submit=async(recId)=>{
    if(!sess||mySub)return;
    const rec=priv.find(r=>r.id===recId)||pub.find(r=>r.id===recId);if(!rec)return;
    try{const s=await submitToBattle(sess.id,sess.username,rec.id,rec.title,rec.photo||null);setSubs(prev=>[...prev,s]);}
    catch(e){const s={id:gId(),userId:sess.id,username:sess.username,recipeId:rec.id,title:rec.title,photo:rec.photo||null,ts:Date.now(),votes:[]};const next=[...subs,s];saveBattleSubs(next);setSubs(next);}
    const g=getGam();
    const nextGam={...g,battleParticipations:(g.battleParticipations||0)+1};
    saveGam(nextGam);
    setBattleMsg({type:'ok',text:pl?'Przepis zgłoszony! Następny krok: oddaj głos na 3 inne przepisy.':'Submission sent! Next step: vote for 3 other recipes.'});
  };
  const sorted=[...subs].sort((a,b)=>(b.votes?.length||0)-(a.votes?.length||0));
  return(<div style={{flex:1,overflowY:'auto',padding:'20px 24px',color:C.tx,maxWidth:700,margin:'0 auto',width:'100%'}}>
    <h2 style={{fontFamily:FT,fontSize:22,color:C.am,marginBottom:4}}>⚔️ {pl?'Pojedynki przepisów':'Recipe Battles'}</h2>
    <div style={{color:C.mu,fontSize:12,marginBottom:18}}>{pl?'Cotygodniowe wyzwania kulinarne':'Weekly culinary challenges'}</div>
    {!battle||!battle.title?(<div style={{textAlign:'center',padding:'60px 0',color:C.mu}}>
      <div style={{fontSize:52,marginBottom:12}}>⚔️</div>
      <div style={{fontSize:18,fontFamily:FT,color:C.tx,marginBottom:6}}>{pl?'Brak aktywnego wyzwania':'No active challenge'}</div>
      <div style={{fontSize:13,color:C.mu}}>{pl?'Admin ogłosi kolejne wyzwanie wkrótce!':'The admin will announce the next challenge soon!'}</div>
    </div>):(
      <div>
        {!!battleMsg?.text&&<div style={{background:battleMsg.type==='ok'?`${C.gr}12`:`${C.rd}12`,border:`1px solid ${battleMsg.type==='ok'?C.gr:C.rd}33`,borderRadius:10,padding:'8px 12px',fontSize:12,color:battleMsg.type==='ok'?C.gr:C.rd,marginBottom:10}}>{battleMsg.text}</div>}
        {daysLeft<=2&&!mySub&&!hintSeen?.[battle?.title]&&<div style={{background:`${C.rd}12`,border:`1px solid ${C.rd}33`,borderRadius:10,padding:'8px 12px',fontSize:12,color:C.rd,marginBottom:10,display:'flex',justifyContent:'space-between',gap:8,alignItems:'center'}}>
          <span>{pl?'Wyzwanie kończy się wkrótce - zgłoś przepis, żeby nie stracić serii!':'Challenge ends soon - submit a recipe to keep your streak alive!'}</span>
          <button onClick={()=>{const next={...(hintSeen||{}),[battle?.title||'default']:1};setHintSeen(next);localStorage.setItem(BATTLE_HINT_KEY,JSON.stringify(next));}} style={{background:'none',border:'none',color:C.rd,cursor:'pointer',fontSize:11,textDecoration:'underline'}}>{pl?'Ukryj':'Hide'}</button>
        </div>}
        {/* Challenge card */}
        <div style={{background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:14,padding:'18px 20px',marginBottom:20}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:10}}>
            <div>
              <div style={{fontSize:11,color:C.am,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:4}}>{pl?'Wyzwanie tygodnia':'This week\'s challenge'}</div>
              <div style={{fontFamily:FT,fontSize:20,color:C.tx,marginBottom:6}}>{battle.title}</div>
              {battle.desc&&<div style={{fontSize:13,color:C.mu,lineHeight:1.6}}>{battle.desc}</div>}
            </div>
            {battle.endDate&&<div style={{flexShrink:0,textAlign:'center',background:daysLeft<=1?`${C.rd}22`:`${C.gr}18`,border:`1px solid ${daysLeft<=1?C.rd+'44':C.gr+'33'}`,borderRadius:10,padding:'8px 14px'}}>
              <div style={{fontFamily:FT,fontSize:22,color:daysLeft<=1?C.rd:C.gr,fontWeight:700}}>{daysLeft}</div>
              <div style={{fontSize:10,color:C.mu}}>{pl?'dni':'days'}</div>
            </div>}
          </div>
          {sess&&!mySub&&priv.length>0&&<div style={{marginTop:14,borderTop:`1px solid ${C.am}22`,paddingTop:14}}>
            <div style={{fontSize:12,color:C.mu,marginBottom:7}}>{pl?'Zgłoś swój przepis:':'Submit your recipe:'}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
              {priv.slice(0,10).map(r=><button key={r.id} onClick={()=>submit(r.id)} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:20,padding:'4px 11px',cursor:'pointer',fontSize:11,color:C.tx,fontFamily:FB}} onMouseEnter={e=>e.currentTarget.style.borderColor=C.am} onMouseLeave={e=>e.currentTarget.style.borderColor=C.bd}>{ME[r.meatType]||'🍽️'} {r.title}</button>)}
            </div>
          </div>}
          {mySub&&<div style={{marginTop:12,background:`${C.gr}12`,border:`1px solid ${C.gr}33`,borderRadius:8,padding:'7px 12px',fontSize:12,color:C.gr}}>✓ {pl?'Twój przepis':'Your recipe'}: <strong>{mySub.title}</strong></div>}
          {!sess&&<div style={{marginTop:12,fontSize:12,color:C.mu,textAlign:'center'}}>{pl?'Zaloguj się, aby wziąć udział':'Log in to participate'}</div>}
        </div>
        {/* Leaderboard */}
        {sorted.length>0&&<div>
          <div style={{color:C.mu,fontSize:11,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:10}}>{pl?'Wyniki':'Submissions'} ({sorted.length})</div>
          {sorted.map((s,i)=>{const hasVoted=(s.votes||[]).includes(sess?.id);return(<div key={s.id} style={{background:i===0?`${C.am}12`:C.dim,border:`1px solid ${i===0?C.am+'33':C.bd}`,borderRadius:10,padding:'10px 14px',marginBottom:7,display:'flex',alignItems:'center',gap:10}}>
            <span style={{fontWeight:800,fontSize:15,color:i===0?C.am:i===1?'#C0C0C0':i===2?'#cd7f32':C.mu,minWidth:22}}>{i===0?'🥇':i===1?'🥈':i===2?'🥉':`${i+1}.`}</span>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontWeight:600,fontSize:13,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{s.title}</div>
              <div style={{fontSize:10,color:C.mu}}>👤 {s.username}</div>
            </div>
            <button onClick={()=>vote(s.id)} disabled={!sess||s.userId===sess?.id} style={{background:hasVoted?`${C.rd}22`:C.dim,color:hasVoted?C.rd:C.mu,border:`1px solid ${hasVoted?C.rd+'44':C.bd}`,borderRadius:7,padding:'4px 10px',cursor:sess&&s.userId!==sess?.id?'pointer':'default',fontSize:12,fontFamily:FB,display:'flex',alignItems:'center',gap:4,flexShrink:0}}>
              ❤️ <strong>{s.votes?.length||0}</strong>
            </button>
          </div>);})}
        </div>}
      </div>
    )}
  </div>);
}

/* ── GROUPS LOCAL STORAGE ───────────────────────────────────── */
const GROUPS_KEY='kai_groups';const JOINED_KEY='kai_joined';
const getGroups=()=>{try{return JSON.parse(localStorage.getItem(GROUPS_KEY)||'null')||[
  {id:'pizza',icon:'🍕',name:'Miłośnicy pizzy',desc:'Wszystko o pizzy!',type:'public',members:['demo'],createdBy:'system',ts:0},
  {id:'asian',icon:'🍣',name:'Kuchnia azjatycka',desc:'Azjatyckie smaki',type:'public',members:[],createdBy:'system',ts:0},
  {id:'grill',icon:'🥩',name:'Grill Masters',desc:'BBQ i grillowanie',type:'public',members:[],createdBy:'system',ts:0},
  {id:'healthy',icon:'🥗',name:'Zdrowe gotowanie',desc:'Zdrowe przepisy',type:'public',members:[],createdBy:'system',ts:0},
  {id:'sweets',icon:'🍰',name:'Słodkości',desc:'Desery i wypieki',type:'public',members:[],createdBy:'system',ts:0},
];}catch{return[];}};
const saveGroups=g=>localStorage.setItem(GROUPS_KEY,JSON.stringify(g));
const getJoined=()=>{try{return JSON.parse(localStorage.getItem(JOINED_KEY)||'[]');}catch{return[];}};
const saveJoined=j=>localStorage.setItem(JOINED_KEY,JSON.stringify(j));

/* ── COMMUNITY VIEW ──────────────────────────────────────────── */
function CommunityView({C,t,lang,sess,pub,priv}){
  const pl=lang==='pl';
  const tier=getTier(sess);const tl=tierOf(tier,TIERS);
  const communityLimits=getCommunityLimitsByTier(tier,TIERS);
  const [tab,setTab]=useState('groups');
  const [groups,setGroups]=useState(getGroups);
  const [joined,setJoined]=useState(getJoined);
  const [newGrpName,setNewGrpName]=useState('');
  const [newGrpType,setNewGrpType]=useState('public');
  const [newGrpIcon,setNewGrpIcon]=useState('🍽️');
  const [showCreate,setShowCreate]=useState(false);
  const [selGroup,setSelGroup]=useState(null);
  const [grpTab,setGrpTab]=useState('recipes');
  const [grpChatMsgs,setGrpChatMsgs]=useState([]);
  const [grpChatIn,setGrpChatIn]=useState('');
  const [grpChatLoading,setGrpChatLoading]=useState(false);
  const [communityStatus,setCommunityStatus]=useState(()=>getSocialModuleStatus('community_groups'));
  const [communityChatStatus,setCommunityChatStatus]=useState(()=>getSocialModuleStatus('community_group_chat'));
  const [communityMsg,setCommunityMsg]=useState(null);
  const tabS=id=>getTabButtonStyle(C,tab===id);
  useEffect(()=>{
    if(!communityMsg?.text)return;
    const to=setTimeout(()=>setCommunityMsg(null),3500);
    return()=>clearTimeout(to);
  },[communityMsg]);
  useEffect(()=>{
    if(!selGroup?.id)return;
    const fresh=groups.find(g=>g.id===selGroup.id);
    if(fresh)setSelGroup(fresh);
  },[groups,selGroup?.id]);
  useEffect(()=>{
    if(grpTab!=='chat'||!selGroup?.id||!sess?.id)return;
    let alive=true;
    setGrpChatLoading(true);
    (async()=>{
      try{
        const data=await getCommunityGroupMessages(selGroup.id);
        if(alive){
          setGrpChatMsgs(data);
          setCommunityChatStatus(getSocialModuleStatus('community_group_chat'));
        }
      }catch{
        if(alive){
          setGrpChatMsgs([]);
          setCommunityChatStatus(getSocialModuleStatus('community_group_chat'));
        }
      }finally{
        if(alive)setGrpChatLoading(false);
      }
    })();
    const sub=subscribeCommunityGroupChat(selGroup.id,msg=>setGrpChatMsgs(prev=>mergeRealtimeMessages(prev,[msg],320)));
    return()=>{
      alive=false;
      unsubscribeCommunityGroupChat(sub);
    };
  },[grpTab,selGroup?.id,sess?.id]);
  const sendGroupChat=async()=>{
    if(!grpChatIn.trim()||!selGroup?.id||!sess?.id)return;
    if(!joined.includes(selGroup.id))return;
    const text=grpChatIn.trim().slice(0,500);
    setGrpChatIn('');
    try{
      await sendCommunityGroupMessage(selGroup.id,sess.id,sess.username,text);
      setCommunityChatStatus(getSocialModuleStatus('community_group_chat'));
      setCommunityMsg({type:'ok',text:pl?'Wiadomość grupowa wysłana.':'Group message sent.'});
    }catch{
      setCommunityChatStatus(getSocialModuleStatus('community_group_chat'));
      setCommunityMsg({type:'err',text:pl?'Nie udało się wysłać wiadomości grupowej.':'Failed to send group message.'});
      setGrpChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:gId(),groupId:selGroup.id,userId:sess.id,userName:sess.username,text,createdAt:new Date().toISOString()}],320));
    }
  };
  useEffect(()=>{
    if(!sess?.id)return;
    (async()=>{
      try{
        const remote=await getCommunityGroups();
        setGroups(remote);
        saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus('community_groups'));
        const j=remote.filter(g=>(g.memberUserIds||[]).includes(sess.id)).map(g=>g.id);
        setJoined(j);
        saveJoined(j);
      }catch{
        setCommunityStatus(getSocialModuleStatus('community_groups'));
      }
    })();
  },[sess?.id]);
  const myJoined=joined.length;
  const myCreated=groups.filter(g=>(g.createdById&&g.createdById===sess?.id)||(!g.createdById&&g.createdBy===sess?.username)).length;
  const canCreate=communityLimits.canCreate&&myCreated<communityLimits.maxCreated;
  const joinGroup=async id=>{
    if(joined.includes(id))return;
    const g=groups.find(x=>x.id===id);if(!g)return;
    if(myJoined>=communityLimits.maxJoined){alert(pl?`Możesz należeć do maksymalnie ${communityLimits.maxJoined} grup jednocześnie`:`You can join up to ${communityLimits.maxJoined} groups at a time`);return;}
    const username = sess?.username || '?';
    try{
      if(sess?.id){
        await joinCommunityGroup(id,sess.id,username);
        const remote=await getCommunityGroups();
        setGroups(remote);saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus('community_groups'));
        const j=remote.filter(gr=>(gr.memberUserIds||[]).includes(sess.id)).map(gr=>gr.id);
        setJoined(j);saveJoined(j);
        setCommunityMsg({type:'ok',text:pl?'Dołączono do grupy.':'Joined group.'});
        return;
      }
    }catch{
      setCommunityStatus(getSocialModuleStatus('community_groups'));
      setCommunityMsg({type:'err',text:pl?'Nie udało się dołączyć do grupy.':'Failed to join group.'});
    }
    const next=[...joined,id];saveJoined(next);setJoined(next);
    const updated=groups.map(x=>{
      if(x.id!==id) return x;
      const members = Array.from(new Set([...(x.members||[]), username]));
      return {...x,members};
    });
    saveGroups(updated);setGroups(updated);
    setCommunityMsg({type:'ok',text:pl?'Dołączono do grupy (lokalnie).':'Joined group (local).'});
  };
  const leaveGroup=async id=>{
    const username = sess?.username || '?';
    try{
      if(sess?.id){
        await leaveCommunityGroup(id,sess.id);
        const remote=await getCommunityGroups();
        setGroups(remote);saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus('community_groups'));
        const j=remote.filter(gr=>(gr.memberUserIds||[]).includes(sess.id)).map(gr=>gr.id);
        setJoined(j);saveJoined(j);
        setCommunityMsg({type:'ok',text:pl?'Opuszczono grupę.':'Left group.'});
        return;
      }
    }catch{
      setCommunityStatus(getSocialModuleStatus('community_groups'));
      setCommunityMsg({type:'err',text:pl?'Nie udało się opuścić grupy.':'Failed to leave group.'});
    }
    const next=joined.filter(x=>x!==id);saveJoined(next);setJoined(next);
    const updated = groups.map(x=>{
      if(x.id!==id) return x;
      return {...x, members:(x.members||[]).filter(m=>m!==username)};
    });
    saveGroups(updated);setGroups(updated);
    setCommunityMsg({type:'ok',text:pl?'Opuszczono grupę (lokalnie).':'Left group (local).'});
  };
  const createGroup=async()=>{
    if(!newGrpName.trim())return;
    if(!canCreate){alert(pl?`Tworzenie grup wymaga planu z funkcją społeczności (${communityLimits.maxCreated} własnych grup)`:`Group creation requires a social-enabled plan (${communityLimits.maxCreated} own groups)`);return;}
    try{
      if(sess?.id){
        await createCommunityGroup(sess.id,sess.username,newGrpName.trim(),newGrpType,newGrpIcon);
        const remote=await getCommunityGroups();
        setGroups(remote);saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus('community_groups'));
        const j=remote.filter(gr=>(gr.memberUserIds||[]).includes(sess.id)).map(gr=>gr.id);
        setJoined(j);saveJoined(j);
        setNewGrpName('');setShowCreate(false);
        setCommunityMsg({type:'ok',text:pl?'Grupa utworzona.':'Group created.'});
        return;
      }
    }catch{
      setCommunityStatus(getSocialModuleStatus('community_groups'));
      setCommunityMsg({type:'err',text:pl?'Nie udało się utworzyć grupy.':'Failed to create group.'});
    }
    const g={id:gId(),icon:newGrpIcon,name:newGrpName.trim(),desc:'',type:newGrpType,members:[sess?.username||'?'],createdBy:sess?.username,ts:Date.now()};
    const updated=[...groups,g];saveGroups(updated);setGroups(updated);
    const next=[...joined,g.id];saveJoined(next);setJoined(next);
    setNewGrpName('');setShowCreate(false);
    setCommunityMsg({type:'ok',text:pl?'Grupa utworzona lokalnie.':'Group created locally.'});
  };
  const myGroups=groups.filter(g=>joined.includes(g.id));
  return(<div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden',color:C.tx}}>
    {/* Family space banner for private Family tier */}
    {tl.family&&<div style={{background:`${C.pu}15`,borderBottom:`1px solid ${C.pu}33`,padding:'6px 14px',display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
      <span style={{fontSize:14}}>🏠</span>
      <span style={{fontSize:12,color:C.pu,fontWeight:700}}>{pl?'Prywatna Przestrzeń Rodziny jest dostępna w zakładce niżej':'Private Family Space is available in the tab below'}</span>
    </div>}
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,flexShrink:0,padding:'0 12px',background:C.card,overflowX:'auto'}}>
      {[[`🏘️ ${pl?'Grupy':'Groups'}`,'groups'],...(tl.family?[[`🏠 ${pl?'Rodzina':'Family'}`,'fam']]:[])].map(([lb,id])=><button key={id} onClick={()=>setTab(id)} style={tabS(id)}>{lb}</button>)}
    </div>
    {(communityStatus?.mode==='degraded' || communityChatStatus?.mode==='degraded')&&<div style={{background:`${C.rd}12`,borderBottom:`1px solid ${C.rd}33`,padding:'6px 14px',fontSize:11,color:C.rd}}>
      {pl?'Tryb awaryjny społeczności: część funkcji może działać lokalnie lub być ograniczona.':'Community degraded mode: some features may be local-only or limited.'}
    </div>}
    {!!communityMsg?.text&&<div style={{background:communityMsg.type==='err'?`${C.rd}12`:`${C.gr}12`,borderBottom:`1px solid ${communityMsg.type==='err'?C.rd:C.gr}33`,padding:'6px 14px',fontSize:11,color:communityMsg.type==='err'?C.rd:C.gr}}>{communityMsg.text}</div>}

    {tab==='groups'&&selGroup&&(<div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
        <div style={{background:C.dim,padding:'10px 16px',display:'flex',alignItems:'center',gap:10,borderBottom:`1px solid ${C.bd}`,flexShrink:0}}>
          <button onClick={()=>{setSelGroup(null);setGrpTab('recipes');}} style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>← Wróć</button>
          <span style={{fontSize:20}}>{selGroup.icon}</span>
          <div style={{flex:1}}><div style={{fontWeight:700,fontSize:14,color:C.tx}}>{selGroup.name}</div><div style={{fontSize:10,color:C.mu}}>{selGroup.members?.length||0} {pl?'członków':'members'} · {selGroup.type==='private'?'🔒 Prywatna':'🌍 Publiczna'}</div></div>
        </div>
        <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,flexShrink:0,background:C.card}}>
          {[[pl?'📖 Przepisy':'📖 Recipes','recipes'],[pl?'💬 Chat grupy':'💬 Group chat','chat'],[pl?'👥 Członkowie':'👥 Members','members']].map(([lb,id])=>(
            <button key={id} onClick={()=>setGrpTab(id)} style={{flex:1,padding:'8px',background:'none',border:'none',borderBottom:`2px solid ${grpTab===id?C.am:'transparent'}`,color:grpTab===id?C.am:C.mu,cursor:'pointer',fontSize:11,fontWeight:600,fontFamily:FB}}>{lb}</button>
          ))}
        </div>
        <div style={{flex:1,overflowY:'auto',padding:'14px 16px'}}>
          {grpTab==='recipes'&&(()=>{
            const grpRecipes=(pub||[]).filter(r=>(selGroup.members||[]).includes(r.authorName)).slice(0,20);
            if(grpRecipes.length===0) return <div style={{textAlign:'center',color:C.mu,padding:'40px 0',fontSize:13}}>{pl?'Brak przepisów w tej grupie.':'No recipes in this group yet.'}</div>;
            return <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(150px,1fr))',gap:8}}>
              {grpRecipes.map(r=>(
                <div key={r.id} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,overflow:'hidden'}}>
                  {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:80,objectFit:'cover'}}/>:<div style={{height:60,background:C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:24}}>{ME[r.meatType]||'🍽️'}</div>}
                  <div style={{padding:'6px 8px'}}>
                    <div style={{fontWeight:600,fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</div>
                    <div style={{fontSize:10,color:C.mu}}>{r.authorName} · {r.timeMinutes}m</div>
                  </div>
                </div>
              ))}
            </div>;
          })()}
          {grpTab==='chat'&&(
            <div style={{display:'flex',flexDirection:'column',height:'100%'}}>
              {!joined.includes(selGroup.id)
                ?<div style={{textAlign:'center',color:C.mu,padding:'40px 0',fontSize:13}}>{pl?'Dołącz do grupy, aby pisać na czacie.':'Join this group to use chat.'}</div>
                :<>
                  <div style={{flex:1,overflowY:'auto',maxHeight:280,display:'flex',flexDirection:'column',gap:6,paddingBottom:8}}>
                    {grpChatLoading&&<div style={{textAlign:'center',color:C.mu,fontSize:12,padding:'10px 0'}}>⏳</div>}
                    {!grpChatLoading&&grpChatMsgs.length===0&&<div style={{textAlign:'center',color:C.mu,fontSize:12,padding:'16px 0'}}>{pl?'Brak wiadomości. Napisz pierwszą!':'No messages yet. Be the first!'}</div>}
                    {grpChatMsgs.map(m=><div key={m.id} style={{alignSelf:m.userId===sess?.id?'flex-end':'flex-start',maxWidth:'82%',background:m.userId===sess?.id?`${C.am}22`:C.dim,border:`1px solid ${m.userId===sess?.id?C.am+'55':C.bd}`,borderRadius:10,padding:'7px 9px'}}>
                      <div style={{fontSize:10,color:C.mu,marginBottom:2,fontWeight:600}}>{m.userName}</div>
                      <div style={{fontSize:12,color:C.tx,lineHeight:1.45,whiteSpace:'pre-wrap'}}>{m.text}</div>
                      <div style={{fontSize:9,color:C.mu,marginTop:3,textAlign:'right'}}>{new Date(m.createdAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
                    </div>)}
                  </div>
                  <div style={{display:'flex',gap:6,paddingTop:8,borderTop:`1px solid ${C.bd}`}}>
                    <textarea value={grpChatIn} onChange={e=>setGrpChatIn(e.target.value)} maxLength={500} placeholder={pl?'Napisz wiadomość...':'Write a message...'} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'7px 9px',fontSize:12,fontFamily:FB,resize:'none',minHeight:52,outline:'none'}}/>
                    <button onClick={sendGroupChat} disabled={!grpChatIn.trim()} style={{background:grpChatIn.trim()?C.am:C.dim,color:grpChatIn.trim()?'#000':C.mu,border:'none',borderRadius:8,padding:'8px 12px',cursor:grpChatIn.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>➤</button>
                  </div>
                </>}
            </div>
          )}
          {grpTab==='members'&&(
            <div style={{display:'flex',flexDirection:'column',gap:5}}>
              {(selGroup.members||[]).length===0
                ?<div style={{color:C.mu,fontSize:13,textAlign:'center',padding:'20px 0'}}>{pl?'Brak członków':'No members yet'}</div>
                :(selGroup.members||[]).map((m,i)=>(
                  <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 10px',background:C.dim,borderRadius:8}}>
                    <span style={{fontSize:16}}>👤</span>
                    <span style={{fontSize:13,fontWeight:600,color:C.tx}}>{m}</span>
                    {selGroup.createdBy===m&&<span style={{fontSize:9,background:`${C.am}22`,color:C.am,borderRadius:4,padding:'1px 5px',fontWeight:700}}>ADMIN</span>}
                  </div>
                ))
              }
            </div>
          )}
        </div>
      </div>)}
    {tab==='groups'&&!selGroup&&(<div style={{flex:1,overflowY:'auto',padding:'16px 20px'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
        <span style={{fontFamily:FT,color:C.am,fontSize:18}}>🏘️ {pl?'Grupy kulinarne':'Culinary Groups'}</span>
        {canCreate&&<button onClick={()=>setShowCreate(v=>!v)} style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:7,padding:'5px 12px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>+ {pl?'Utwórz grupę':'Create group'}</button>}
      </div>
      {/* Tier info */}
      <div style={{background:`${C.bl}10`,border:`1px solid ${C.bl}22`,borderRadius:8,padding:'7px 11px',fontSize:11,color:C.mu,marginBottom:14}}>
        {pl?'Możesz dołączyć do max ':'You can join up to '}<strong style={{color:C.tx}}>{communityLimits.maxJoined}</strong>{pl?' grup jednocześnie':' groups at once'}{'. '}
        {canCreate
          ?<span style={{color:C.gr}}>{pl?`Możesz stworzyć ${communityLimits.maxCreated} własn${communityLimits.maxCreated===1?'ą':'e'} grup${communityLimits.maxCreated===1?'ę':'y'}`:`You can create up to ${communityLimits.maxCreated} own groups`}</span>
          :myCreated>=communityLimits.maxCreated&&communityLimits.maxCreated>0
            ?<span style={{color:C.am}}>{pl?'Masz już maksymalną liczbę własnych grup':'You reached your own-group limit'}</span>
            :<span style={{color:C.mu}}>{pl?'Tworzenie grup niedostępne w tym planie':'Group creation unavailable for this plan'}</span>}
      </div>
      {/* Create group form */}
      {showCreate&&<div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:10,padding:'14px',marginBottom:16}}>
        <div style={{fontWeight:700,fontSize:13,color:C.tx,marginBottom:10}}>{pl?'Nowa grupa':'New group'}</div>
        <div style={{display:'flex',gap:6,marginBottom:8}}>
          <select value={newGrpIcon} onChange={e=>setNewGrpIcon(e.target.value)} style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'5px',fontSize:18,cursor:'pointer',width:50}}>
            {['🍕','🍣','🥩','🥗','🍰','🍜','🍔','🌮','🍱','🥘','🍲','🧆','🥪','🌍','👨‍🍳'].map(ic=><option key={ic} value={ic}>{ic}</option>)}
          </select>
          <input value={newGrpName} onChange={e=>setNewGrpName(e.target.value)} placeholder={pl?'Nazwa grupy...':'Group name...'} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'5px 8px',fontSize:13,fontFamily:FB,outline:'none'}}/>
        </div>
        <div style={{display:'flex',gap:6,marginBottom:8}}>
          {[['public',pl?'🌍 Publiczna':'🌍 Public'],['private',pl?'🔒 Prywatna':'🔒 Private']].map(([v,lb])=><button key={v} onClick={()=>setNewGrpType(v)} style={{flex:1,background:newGrpType===v?`${C.am}22`:C.dim,color:newGrpType===v?C.am:C.mu,border:`1px solid ${newGrpType===v?C.am+'44':C.bd}`,borderRadius:6,padding:'5px',cursor:'pointer',fontSize:12,fontFamily:FB}}>{lb}</button>)}
        </div>
        <button onClick={createGroup} disabled={!newGrpName.trim()} style={{width:'100%',background:newGrpName.trim()?C.am:C.dim,color:newGrpName.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'7px',cursor:newGrpName.trim()?'pointer':'default',fontWeight:700,fontSize:13,fontFamily:FB}}>{pl?'Utwórz':'Create'}</button>
      </div>}
      {/* My groups */}
      {myGroups.length>0&&<div style={{marginBottom:16}}>
        <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{pl?'Moje grupy':'My groups'}</div>
        {myGroups.map(g=><div key={g.id} style={{background:`${C.pu}12`,border:`1px solid ${C.pu}33`,borderRadius:10,padding:'10px 13px',marginBottom:6,display:'flex',alignItems:'center',gap:10}}>
          <span style={{fontSize:22}}>{g.icon}</span>
          <div style={{flex:1}}><div style={{fontWeight:700,fontSize:13,color:C.tx}}>{g.name}</div><div style={{fontSize:10,color:C.mu}}>{g.members?.length||1} {pl?'członków':'members'} · {g.type==='private'?(pl?'🔒 Prywatna':'🔒 Private'):(pl?'🌍 Publiczna':'🌍 Public')}</div></div>
          <button onClick={()=>leaveGroup(g.id)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'Opuść':'Leave'}</button>
        </div>)}
      </div>}
      {/* All groups */}
      <div style={{color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:8}}>{pl?'Wszystkie grupy':'All groups'}</div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(170px,1fr))',gap:10}}>
        {groups.filter(g=>g.type==='public'||joined.includes(g.id)).map(g=>{const isJoined=joined.includes(g.id);return(<div key={g.id} style={{background:C.dim,border:`1px solid ${isJoined?C.am+'44':C.bd}`,borderRadius:12,padding:'13px',cursor:'pointer',transition:'all .15s'}} onMouseEnter={e=>e.currentTarget.style.borderColor=isJoined?C.am:C.am+'77'} onMouseLeave={e=>e.currentTarget.style.borderColor=isJoined?C.am+'44':C.bd} onClick={()=>{setSelGroup(g);setGrpTab('recipes');}}>
          <div style={{fontSize:28,marginBottom:5}}>{g.icon}</div>
          <div style={{fontWeight:700,color:C.tx,fontSize:13,marginBottom:2}}>{g.name}</div>
          <div style={{color:C.mu,fontSize:10,marginBottom:8}}>{g.members?.length||0} {pl?'os.':'mbrs'} {g.type==='private'?'🔒':''}</div>
          <button onClick={e=>{e.stopPropagation();isJoined?leaveGroup(g.id):joinGroup(g.id);}} style={{width:'100%',background:isJoined?`${C.gr}18`:C.am,color:isJoined?C.gr:'#000',border:`1px solid ${isJoined?C.gr+'44':'transparent'}`,borderRadius:8,padding:'4px',cursor:'pointer',fontSize:11,fontWeight:700,fontFamily:FB}}>
            {isJoined?(pl?'✓ Dołączyłeś':'✓ Joined'):(pl?'Dołącz':'Join')}
          </button>
        </div>);})}
      </div>
    </div>)}

    {tab==='fam'&&tl.family&&sess&&(
      <FamilySpace C={C} t={t} sess={sess} priv={priv||[]}/>
    )}
  </div>);
}

/* ── PROFILE PAGE THEMES ────────────────────────────────────── */
const PROF_PAGE_THEMES={
  none:       {name:'Brak',icon:'⬛',bg:null,free:true,decor:[]},
  aurora:     {name:'Aurora',icon:'🌌',bg:'linear-gradient(135deg,#0f0c29,#302b63,#24243e)',free:false,tier:'basic',
    decor:[{e:'✨',t:'8%',l:'6%',fs:20,op:0.7,ro:10},{e:'💫',t:'20%',r:'9%',fs:28,op:0.6,ro:-15},{e:'🌟',t:'60%',l:'3%',fs:16,op:0.5,ro:20},{e:'⭐',t:'70%',r:'4%',fs:22,op:0.6,ro:-5},{e:'🌌',t:'40%',l:'85%',fs:26,op:0.4,ro:0}]},
  sunset:     {name:'Zachód słońca',icon:'🌇',bg:'linear-gradient(135deg,#c0392b,#e67e22,#f39c12)',free:false,tier:'basic',
    decor:[{e:'🌇',t:'5%',l:'7%',fs:28,op:0.55,ro:0},{e:'🌅',t:'55%',r:'5%',fs:24,op:0.5,ro:0},{e:'🌤️',t:'15%',r:'12%',fs:22,op:0.45,ro:-8},{e:'☁️',t:'65%',l:'6%',fs:18,op:0.4,ro:5},{e:'✨',t:'35%',r:'8%',fs:14,op:0.6,ro:15}]},
  ocean:      {name:'Ocean',icon:'🌊',bg:'linear-gradient(160deg,#0d47a1,#1565c0,#0077b6)',free:false,tier:'basic',
    decor:[{e:'🌊',t:'10%',l:'5%',fs:26,op:0.55,ro:-10},{e:'🐚',t:'60%',r:'6%',fs:20,op:0.6,ro:15},{e:'🐠',t:'25%',r:'9%',fs:18,op:0.5,ro:-5},{e:'🌊',t:'70%',l:'4%',fs:22,op:0.4,ro:8},{e:'⚓',t:'40%',l:'88%',fs:16,op:0.45,ro:-12}]},
  forest:     {name:'Las',icon:'🌲',bg:'linear-gradient(135deg,#0a3d0a,#1a5e1a,#2d7a2d)',free:false,tier:'basic',
    decor:[{e:'🌲',t:'5%',l:'4%',fs:32,op:0.55,ro:-5},{e:'🌿',t:'55%',r:'5%',fs:22,op:0.6,ro:10},{e:'🍄',t:'65%',l:'6%',fs:18,op:0.55,ro:-8},{e:'🦋',t:'20%',r:'8%',fs:20,op:0.5,ro:15},{e:'🌱',t:'40%',l:'88%',fs:16,op:0.5,ro:0}]},
  autumn:     {name:'Jesień',icon:'🍂',bg:'linear-gradient(135deg,#7B2D00,#C0550A,#D4840A)',free:false,tier:'basic',
    decor:[{e:'🍂',t:'6%',l:'5%',fs:28,op:0.75,ro:-20},{e:'🍁',t:'12%',r:'7%',fs:24,op:0.7,ro:25},{e:'🍂',t:'55%',l:'3%',fs:20,op:0.6,ro:10},{e:'🌾',t:'62%',r:'5%',fs:22,op:0.65,ro:-12},{e:'🍁',t:'30%',l:'88%',fs:18,op:0.55,ro:35},{e:'🍂',t:'75%',l:'60%',fs:16,op:0.5,ro:-5}]},
  winter:     {name:'Zima',icon:'❄️',bg:'linear-gradient(135deg,#0d1b2a,#1b2838,#0f3460)',free:false,tier:'premium',
    decor:[{e:'❄️',t:'8%',l:'6%',fs:26,op:0.7,ro:0},{e:'❄️',t:'15%',r:'8%',fs:20,op:0.65,ro:45},{e:'⛄',t:'58%',r:'6%',fs:24,op:0.6,ro:0},{e:'❄️',t:'65%',l:'5%',fs:18,op:0.55,ro:-30},{e:'🌨️',t:'35%',l:'87%',fs:22,op:0.5,ro:15},{e:'❄️',t:'45%',l:'45%',fs:14,op:0.45,ro:60}]},
  candy:      {name:'Cukierki',icon:'🍬',bg:'linear-gradient(135deg,#c2185b,#e91e8c,#ad1457)',free:false,tier:'premium',
    decor:[{e:'🍬',t:'7%',l:'5%',fs:26,op:0.7,ro:-15},{e:'🍭',t:'18%',r:'7%',fs:24,op:0.65,ro:20},{e:'🍩',t:'58%',r:'5%',fs:22,op:0.6,ro:0},{e:'🍫',t:'65%',l:'4%',fs:20,op:0.55,ro:10},{e:'✨',t:'35%',l:'88%',fs:16,op:0.65,ro:0}]},
  gold:       {name:'Złoto',icon:'✨',bg:'linear-gradient(135deg,#b8860b,#daa520,#ffd700)',free:false,tier:'pro',
    decor:[{e:'✨',t:'8%',l:'6%',fs:22,op:0.8,ro:0},{e:'💛',t:'20%',r:'8%',fs:20,op:0.7,ro:-10},{e:'🏆',t:'58%',r:'5%',fs:26,op:0.65,ro:0},{e:'⭐',t:'65%',l:'4%',fs:18,op:0.7,ro:15},{e:'💫',t:'35%',l:'88%',fs:20,op:0.6,ro:-20}]},
  grill:      {name:'Grill 🔥',icon:'🔥',bg:'linear-gradient(135deg,#1a0800,#3d1100,#5c2000)',free:false,tier:'basic',
    decor:[{e:'🔥',t:'6%',l:'5%',fs:30,op:0.75,ro:-10},{e:'🥩',t:'18%',r:'7%',fs:26,op:0.65,ro:15},{e:'🍖',t:'55%',r:'5%',fs:24,op:0.6,ro:-8},{e:'🔥',t:'65%',l:'3%',fs:22,op:0.7,ro:5},{e:'🌭',t:'35%',l:'87%',fs:18,op:0.55,ro:-20},{e:'💨',t:'75%',l:'55%',fs:16,op:0.4,ro:0}]},
  italian:    {name:'Kuchnia włoska 🍕',icon:'🍕',bg:'linear-gradient(135deg,#8B0000,#a31515,#006400)',free:false,tier:'basic',
    decor:[{e:'🍕',t:'6%',l:'5%',fs:28,op:0.7,ro:-10},{e:'🍝',t:'18%',r:'7%',fs:24,op:0.65,ro:15},{e:'🫙',t:'58%',r:'5%',fs:22,op:0.6,ro:-8},{e:'🧄',t:'65%',l:'3%',fs:20,op:0.6,ro:0},{e:'🍷',t:'35%',l:'87%',fs:22,op:0.55,ro:-12}]},
  street:     {name:'Street Food 🌮',icon:'🌮',bg:'linear-gradient(135deg,#0a0a06,#1a1a0f,#252510)',free:false,tier:'basic',
    decor:[{e:'🌮',t:'7%',l:'5%',fs:28,op:0.7,ro:-15},{e:'🌯',t:'20%',r:'7%',fs:24,op:0.65,ro:20},{e:'🍟',t:'58%',r:'5%',fs:22,op:0.6,ro:-8},{e:'🌭',t:'65%',l:'3%',fs:20,op:0.6,ro:5},{e:'🥤',t:'35%',l:'87%',fs:20,op:0.55,ro:-10}]},
  finedining: {name:'Fine Dining 🍷',icon:'🍷',bg:'linear-gradient(135deg,#050505,#111111,#1a1a00)',free:false,tier:'premium',
    decor:[{e:'🍷',t:'7%',l:'5%',fs:26,op:0.7,ro:-10},{e:'🕯️',t:'18%',r:'7%',fs:24,op:0.65,ro:0},{e:'🌹',t:'58%',r:'5%',fs:22,op:0.6,ro:-8},{e:'🥂',t:'65%',l:'3%',fs:20,op:0.65,ro:15},{e:'✨',t:'35%',l:'87%',fs:18,op:0.6,ro:0}]},
  asian:      {name:'Azjatycka 🍜',icon:'🍜',bg:'linear-gradient(135deg,#08080f,#10101f,#16162a)',free:false,tier:'basic',
    decor:[{e:'🏮',t:'7%',l:'5%',fs:26,op:0.7,ro:-5},{e:'🍜',t:'18%',r:'7%',fs:24,op:0.65,ro:10},{e:'🎋',t:'58%',r:'5%',fs:22,op:0.6,ro:-15},{e:'🥢',t:'65%',l:'3%',fs:20,op:0.6,ro:30},{e:'🌸',t:'35%',l:'87%',fs:20,op:0.55,ro:0}]},
  desserts:   {name:'Desery 🍰',icon:'🍰',bg:'linear-gradient(135deg,#4a0020,#6d0030,#8c0040)',free:false,tier:'basic',
    decor:[{e:'🍰',t:'6%',l:'5%',fs:28,op:0.7,ro:-10},{e:'🧁',t:'18%',r:'7%',fs:26,op:0.65,ro:15},{e:'🍩',t:'58%',r:'5%',fs:24,op:0.6,ro:-8},{e:'🍫',t:'65%',l:'3%',fs:22,op:0.6,ro:5},{e:'🍒',t:'35%',l:'87%',fs:18,op:0.55,ro:-20}]},
  chefroyale: {name:'Chef Royale 👑',icon:'👑',bg:'linear-gradient(135deg,#120f1d,#2a1e46,#4b3a1c)',free:false,tier:'pro',
    decor:[{e:'👑',t:'8%',l:'6%',fs:26,op:0.75,ro:0},{e:'🍷',t:'18%',r:'8%',fs:22,op:0.6,ro:10},{e:'✨',t:'58%',r:'5%',fs:20,op:0.75,ro:-5},{e:'🍽️',t:'66%',l:'4%',fs:20,op:0.6,ro:8},{e:'🏆',t:'36%',l:'87%',fs:18,op:0.55,ro:-12}]},
  ironkitchen:{name:'Żelazna Kuchnia ⚔️',icon:'⚔️',bg:'linear-gradient(135deg,#0f1318,#1e2730,#2f1f16)',free:false,tier:'premium',
    decor:[{e:'⚔️',t:'8%',l:'6%',fs:24,op:0.68,ro:-10},{e:'🛡️',t:'20%',r:'8%',fs:22,op:0.62,ro:8},{e:'🔥',t:'58%',r:'5%',fs:22,op:0.68,ro:-6},{e:'🥘',t:'66%',l:'4%',fs:20,op:0.58,ro:12},{e:'⛓️',t:'36%',l:'87%',fs:18,op:0.5,ro:0}]},
};

/* ── PROFILE VIEW ───────────────────────────────────────────── */
const PROF_AVATAR_OPTIONS=['👨‍🍳','👩‍🍳','🧑‍🍳','🍳','🥗','🍕','🍜','🍱','🥩','🥞','🥪','🥘','🫕','🍲','🧆','🥧','🍰','🧁','🍩','🎂'];
const PROF_COLORS=['#f59e0b','#4ade80','#60a5fa','#a78bfa','#f87171','#fb923c','#34d399','#e879f9','#ffffff','#facc15'];
const PROF_ANIM_STYLE={
  none:{},
  glow:{textShadow:'0 0 8px currentColor'},
  rainbow:{animation:'rainbow 3s linear infinite'},
  pulse:{animation:'pulse 1.5s ease-in-out infinite'},
  fire:{animation:'fireNick 3s ease-in-out infinite alternate',display:'inline-block'},
  galaxy:{animation:'galaxyNick 6s linear infinite',display:'inline-block'},
};
function ProfileView({ui,data,actions,admin}){
  const { C, t, lang, setLang, appTheme } = ui;
  const { sess, pub, priv, shopList } = data;
  const { onThemeChange, onShowPerkShop, onSelRecipe, onAddPlannedToShopping, onSessionChange } = actions;
  const { isAdmin, onOpenAdminPanel, embeddedAdminView } = admin;
  const [prof,setProf]=useState(()=>normalizeProfileMeta(getProfApp(sess?.id)));
  const [bioTmp,setBioTmp]=useState(prof.bio||'');
  const [proIntroTmp,setProIntroTmp]=useState(prof.proIntro||'');
  const [socialTmp,setSocialTmp]=useState(()=>normalizeProfileMeta(prof).socialLinks||{instagram:'',tiktok:'',website:''});
  const [saveErr,setSaveErr]=useState('');
  const [showCols,setShowCols]=useState(false);
  const [showPlan,setShowPlan]=useState(false);
  const [showDiet,setShowDiet]=useState(false);
  const [showNut,setShowNut]=useState(false);
  const [showGam,setShowGam]=useState(false);
  const [showHist,setShowHist]=useState(false);
  const [showColorMdl,setShowColorMdl]=useState(false);
  const [tmpColor,setTmpColor]=useState(prof.color||PROF_COLORS[0]);
  const [tmpAnim,setTmpAnim]=useState(prof.animation||'none');
  const [tmpBg,setTmpBg]=useState(prof.profileTheme||'none');
  const [tmpFrame,setTmpFrame]=useState(prof.frameStyle||'none');
  const [tmpAccent,setTmpAccent]=useState(prof.accentStyle||'none');
  const [tmpEmblem,setTmpEmblem]=useState(prof.profileEmblem||'none');
  const [tmpProfileMilestone,setTmpProfileMilestone]=useState(prof.profileMilestone||'');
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
  const [isMobileProfile,setIsMobileProfile]=useState(()=>typeof window!=='undefined'&&window.innerWidth<BREAKPOINTS.md);
  const profileRootRef=useRef(null);
  useEffect(()=>{
    const onResize=()=>setIsMobileProfile(window.innerWidth<BREAKPOINTS.md);
    window.addEventListener('resize',onResize);
    return()=>window.removeEventListener('resize',onResize);
  },[]);
  useEffect(()=>{
    if(!showColorMdl)return;
    const onKey=e=>{
      if(e.key!=='Escape')return;
      const ae=document.activeElement;
      if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.tagName==='SELECT'||ae.isContentEditable))return;
      e.preventDefault();
      setShowColorMdl(false);
    };
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[showColorMdl]);
  useEffect(()=>{if(sess)(async()=>{try{const h=await getAiHistory(sess.id);setAiHist(h||[]);}catch{setAiHist([]);}})();},[sess]);
  useEffect(()=>{setLocalCols(getLocalCols(sess?.id));},[showCols,sess?.id]);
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
      }catch{/* keep existing prof */}
    })();
  },[sess?.id]);
  const save=async(p)=>{
    const np=normalizeProfileMeta({...prof,...p});
    saveProfApp(np,sess?.id);
    setProf(np);
    setSaveErr('');
    if(!sess?.id)return;
    try{
      await updateProfileMeta(sess.id,np);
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
      const msg=lang==='pl'?'✅ Newsletter włączony. Będziesz otrzymywać aktualizacje i bonusy.':'✅ Newsletter enabled. You will receive updates and bonuses.';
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
      const msg=lang==='pl'?'✅ Newsletter wyłączony. Nie będziemy już wysyłać tych wiadomości.':'✅ Newsletter disabled. These emails will no longer be sent.';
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
  const myPub=pub.filter(r=>r.authorId===sess?.id);
  const totalLikes=myPub.reduce((s,r)=>s+(r.likes?.length||0),0);
  const weekAgoTs=Date.now()-7*24*60*60*1000;
  const weeklyPublished=myPub.filter(r=>new Date(r.createdAt||r.publishedAt||0).getTime()>=weekAgoTs).length;
  const weeklyLikes=myPub.filter(r=>new Date(r.createdAt||r.publishedAt||0).getTime()>=weekAgoTs).reduce((s,r)=>s+(r.likes?.length||0),0);
  const league=getLeagueForLikes(totalLikes,LEAGUES)||LEAGUES[LEAGUES.length-1];
  const socialRivals=Object.values((pub||[]).reduce((acc,r)=>{
    const authorId=String(r.authorId||'');
    if(!authorId||authorId===String(sess?.id||''))return acc;
    const liked=(r.likes||[]).includes(sess?.id);
    const commented=(r.comments||[]).some(c=>c.userId===sess?.id);
    if(!liked&&!commented)return acc;
    if(!acc[authorId])acc[authorId]={id:authorId,name:r.authorName||'Chef',score:0};
    acc[authorId].score+=(liked?2:0)+(commented?3:0);
    return acc;
  },{})).sort((a,b)=>b.score-a.score).slice(0,3);
  const perkBadges=(prof.unlockedBadges||[]).map(k=>PERK_BADGES.find(b=>b.unlockKey===k)).filter(Boolean);
  const availableBadges=[...BADGES.filter(b=>(getGam().badges||[]).includes(b.id)),...perkBadges];
  const avgRatingVals=myPub.flatMap(r=>Object.values(r.ratings||{}));
  const avgRating=avgRatingVals.length?(avgRatingVals.reduce((a,b)=>a+b,0)/avgRatingVals.length).toFixed(1):null;
  const tier=getTier(sess);
  const isProTier=tier==='pro';
  const superUnlock=!!sess?.isAdmin||tier==='family';
  const openUpgrade=()=>onShowPerkShop&&onShowPerkShop();
  const profileMeta=normalizeProfileMeta(prof);
  const maxFeaturedSlots=3+Math.max(0,Number(profileMeta.showcaseSlotsBonus||0));
  const firstUnlockedFrame=(profileMeta.unlockedFrames||[])[0]||'none';
  const firstUnlockedAccent=(profileMeta.unlockedAccents||[])[0]||'none';
  const firstUnlockedEmblem=(profileMeta.unlockedEmblems||[])[0]||'none';
  const pendingPerkActivation=[
    profileMeta.frameStyle==='none'&&firstUnlockedFrame!=='none',
    profileMeta.accentStyle==='none'&&firstUnlockedAccent!=='none',
    profileMeta.profileEmblem==='none'&&firstUnlockedEmblem!=='none',
  ].filter(Boolean).length;
  const tl2=tierOf(tier,TIERS);
  const isSelfModerator=(()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]').includes(sess?.id);}catch{return false;}})();
  const profileScrollLogAtRef=useRef(0);
  const logProfileScroll=e=>{
    const now=Date.now();
    if(now-profileScrollLogAtRef.current<300)return;
    profileScrollLogAtRef.current=now;
  };
  const featureBtns=[
    {icon:'📚',label:lang==='pl'?'Kolekcje':'Collections',fn:()=>setShowCols(true)},
    {icon:'📅',label:lang==='pl'?'Planer':'Planner',fn:()=>{
      if(tl2.planner){
        setShowPlan(true);
      }else{
        alert(lang==='pl'?'Planer dostępny od planu Newsletter':'Planner available from Newsletter plan');
      }
    }},
    {icon:'🥗',label:lang==='pl'?'Dieta':'Diet',fn:()=>setShowDiet(true)},
    {icon:'🎯',label:lang==='pl'?'Cele':'Goals',fn:()=>tl2.planner?setShowNut(true):alert(lang==='pl'?'Cele żywieniowe dostępne od planu Newsletter':'Nutrition goals available from Newsletter plan')},
    {icon:'🏆',label:lang==='pl'?'Osiągnięcia':'Achievements',fn:()=>setShowGam(true)},
    {icon:'🎨',label:lang==='pl'?'Sklep':'Perk Shop',fn:()=>onShowPerkShop&&onShowPerkShop()},
    ...(isAdmin?[{icon:'⚙️',label:lang==='pl'?'Panel admina':'Admin panel',fn:()=>onOpenAdminPanel&&onOpenAdminPanel()}]:[]),
    {icon:'🎬',label:'Creator Program',fn:()=>alert(lang==='pl'?'Creator Program – już wkrótce! 🚀\nZdobywaj nagrody za tworzenie treści dla społeczności KuchniAI.':'Creator Program – coming soon! 🚀\nEarn rewards for creating content for the KuchniAI community.'),locked:true},
  ];
  return(<div ref={profileRootRef} style={{flex:1,minHeight:0,overflow:'hidden',WebkitOverflowScrolling:'touch',display:'flex',flexDirection:isMobileProfile?'column':'row',gap:0,color:C.tx}} onScroll={isMobileProfile?logProfileScroll:undefined}>
    <style>{`@keyframes rainbow{0%{color:#f87171}25%{color:#f59e0b}50%{color:#4ade80}75%{color:#60a5fa}100%{color:#f87171}}@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.5}}@keyframes fireNick{0%{color:#e05500;text-shadow:0 0 3px #ff6600}100%{color:#f59e0b;text-shadow:0 0 5px #ff880055}}@keyframes galaxyNick{0%{color:#c084fc;text-shadow:0 0 3px #7c3aed55}50%{color:#818cf8;text-shadow:0 0 3px #4338ca55}100%{color:#c084fc;text-shadow:0 0 3px #7c3aed55}}@keyframes profileHeroIn{0%{opacity:.86;transform:translateY(8px) scale(.99)}100%{opacity:1;transform:translateY(0) scale(1)}}`}</style>
    {/* LEFT SIDEBAR */}
    <div style={{width:isMobileProfile?'100%':260,flexShrink:0,minHeight:0,borderRight:isMobileProfile?'none':`1px solid ${C.bd}`,borderBottom:isMobileProfile?`1px solid ${C.bd}`:'none',padding:isMobileProfile?'14px 12px':'20px 16px',display:'flex',flexDirection:'column',gap:14,overflowY:isMobileProfile?'visible':'auto'}}>
      {/* Profile Edit — one entry point */}
      <div>
        <Lb C={C} ch={lang==='pl'?'Edytuj profil':'Edit profile'}/>
        <button onClick={()=>{
          setEditTab('identity');setTmpProfileMilestone(prof.profileMilestone||'');setTmpColor(prof.color||PROF_COLORS[0]);setTmpAnim(prof.animation||'none');setTmpBg(prof.profileTheme||'none');setTmpFrame(prof.frameStyle||'none');setTmpAccent(prof.accentStyle||'none');setTmpEmblem(prof.profileEmblem||'none');setBioTmp(prof.bio||'');setProIntroTmp(prof.proIntro||'');setSocialTmp(normalizeProfileMeta(prof).socialLinks||{instagram:'',tiktok:'',website:''});setShowColorMdl(true);
        }} style={{display:'flex',alignItems:'center',gap:8,background:C.dim,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'8px 10px',cursor:'pointer',width:'100%'}}>
          <span style={{width:18,height:18,borderRadius:'50%',background:prof.color||PROF_COLORS[0],display:'inline-block',flexShrink:0,border:`2px solid ${C.bd}`}}/>
          <span style={{fontSize:15}}>{PROF_PAGE_THEMES[prof.profileTheme||'none']?.icon||'🌑'}</span>
          <span style={{fontWeight:700,fontSize:13,fontFamily:FB,color:C.tx,textShadow:appTheme==='dark'?'0 0 0 transparent':'none'}}>{lang==='pl'?'Otwórz panel edycji':'Open edit panel'}</span>
          <span style={{marginLeft:'auto',color:C.mu,fontSize:11}}>{lang==='pl'?'Zmień':'Change'} ▶</span>
        </button>
        <div style={{fontSize:10,color:C.mu,marginTop:4}}>{lang==='pl'?'Awatar, bio, odznaki, nick i wygląd w jednym miejscu':'Avatar, bio, badges, username and visuals in one place'}</div>
      </div>
      {/* App Theme selector */}
      <div>
        <div style={{display:'flex',flexWrap:'wrap',gap:5}}>
          {Object.entries(THEME_META).filter(([id])=>!['dark','light'].includes(id)).map(([id,meta])=>{
            const owned=meta.free||hasPerk('th_'+id)||['basic','premium','pro','family'].includes(getTier(sess))||superUnlock;
            const active=appTheme===id;
            const pal=THEME_PALETTES[id];
            return(<button key={id} onClick={()=>{if(!owned){alert(lang==='pl'?`Kup perk "${meta.name}" w sklepie`:`Buy perk "${meta.name}" in the shop`);return;}onThemeChange&&onThemeChange(id);}} title={meta.name} style={{background:pal?.card||C.dim,border:`2px solid ${active?C.am:owned?C.bd:'#333'}`,borderRadius:7,width:34,height:34,cursor:owned?'pointer':'not-allowed',display:'flex',alignItems:'center',justifyContent:'center',fontSize:14,opacity:owned?1:0.45,position:'relative'}}>
              {active&&<span style={{position:'absolute',bottom:-4,right:-4,fontSize:9,background:C.am,borderRadius:'50%',width:12,height:12,display:'flex',alignItems:'center',justifyContent:'center',color:'#000',fontWeight:800}}>✓</span>}
              {(meta.name.match(/\p{Emoji}/u)||[meta.name[0]])[0]}
            </button>);
          })}
        </div>
      </div>
    </div>
    {/* RIGHT MAIN */}
    <div style={{flex:1,minHeight:0,overflowY:'auto',padding:isMobileProfile?'14px 12px':'20px 24px',display:'grid',gridAutoRows:'max-content',alignContent:'start',gap:20}}>
      <ProfileHeroCard C={C} lang={lang} username={sess?.username||'Chef'} profile={profileMeta} tierLabel={tier==='family'?'':TIERS[tier]?.label} tierColor={TIERS[tier]?.color} isAdmin={!!sess?.isAdmin} isModerator={isSelfModerator} isFamily={tier==='family'} stats={{recipes:priv.length,likes:totalLikes,rating:avgRating||'—'}}/>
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
          <button onClick={()=>setShowColorMdl(true)} style={{background:`${C.am}22`,color:C.am,border:`1px solid ${C.am}55`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:700}}>{lang==='pl'?'Personalizacja':'Personalize'}</button>
        </div>
      </div>}
      <div style={{background:sess?.newsletter?`${C.gr}0d`:C.card,border:`1px solid ${sess?.newsletter?C.gr+'33':C.bd}`,borderRadius:12,padding:'10px 12px'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:10,marginBottom:8}}>
          <div style={{fontWeight:700,fontSize:13,color:C.tx}}>📧 {lang==='pl'?'Klub KuchniAI':'KuchniAI Club'}</div>
          <span style={{display:'inline-flex',alignItems:'center',gap:6,fontSize:11,color:sess?.newsletter?C.gr:C.mu,fontWeight:700,background:sess?.newsletter?`${C.gr}16`:C.dim,border:`1px solid ${sess?.newsletter?C.gr+'44':C.bd}`,borderRadius:999,padding:'3px 8px'}}>
            <span style={{width:6,height:6,borderRadius:'50%',background:sess?.newsletter?C.gr:C.mu,display:'inline-block'}}/>
            {sess?.newsletter?(lang==='pl'?'Aktywny':'Active'):(lang==='pl'?'Nieaktywny':'Inactive')}
          </span>
        </div>
        <div style={{fontSize:11,color:C.mu,lineHeight:1.5,marginBottom:8}}>
          {lang==='pl'?'Zarządzaj członkostwem jednym kliknięciem.':'Manage membership with one click.'}
        </div>
        {!sess?.newsletter
          ?<button disabled={newsletterBusy} onClick={()=>setNewsletterDialogMode('enable')} style={{width:'100%',background:newsletterBusy?C.dim:`${C.rd}12`,color:newsletterBusy?C.mu:C.rd,border:`1px solid ${C.rd}44`,borderRadius:10,padding:'8px 11px',cursor:newsletterBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>
            {newsletterBusy?(lang==='pl'?'Zapisywanie...':'Saving...'):(lang==='pl'?'Włącz newsletter':'Enable newsletter')}
          </button>
          :<button disabled={newsletterBusy} onClick={()=>setNewsletterDialogMode('disable')} style={{width:'100%',background:newsletterBusy?C.dim:`${C.rd}12`,color:newsletterBusy?C.mu:C.rd,border:`1px solid ${C.rd}44`,borderRadius:10,padding:'8px 11px',cursor:newsletterBusy?'not-allowed':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>
            {newsletterBusy?(lang==='pl'?'Wyłączanie...':'Disabling...'):(lang==='pl'?'Wyłącz newsletter':'Disable newsletter')}
          </button>}
        {!!newsletterMsg&&<div style={{fontSize:11,color:newsletterMsg.startsWith('✅')?C.gr:C.rd,marginTop:7}}>{newsletterMsg}</div>}
      </div>
      {/* Feature buttons */}
      <div>
        <Lb C={C} ch={lang==='pl'?'Funkcje':'Features'}/>
        <div style={{display:'grid',gridTemplateColumns:isMobileProfile?'1fr 1fr':'repeat(auto-fit, minmax(170px, 1fr))',gap:8}}>
          {featureBtns.map(b=><button key={b.icon} onClick={b.fn} style={{background:b.locked?`${C.pu}10`:C.dim,border:`1px solid ${b.locked?C.pu+'33':C.bd}`,borderRadius:9,padding:'10px 14px',cursor:'pointer',display:'flex',alignItems:'center',gap:6,color:b.locked?C.pu:C.tx,fontFamily:FB,fontSize:13,transition:'background .1s',position:'relative'}} onMouseEnter={e=>e.currentTarget.style.background=b.locked?`${C.pu}18`:C.hov} onMouseLeave={e=>e.currentTarget.style.background=b.locked?`${C.pu}10`:C.dim}>
            <span style={{fontSize:18}}>{b.icon}</span><span>{b.label}</span>
            {b.locked&&<span style={{fontSize:9,background:C.pu,color:'#fff',borderRadius:4,padding:'1px 5px',fontWeight:700,marginLeft:2}}>SOON</span>}
          </button>)}
        </div>
      </div>
      <div>
        <Lb C={C} ch={lang==='pl'?'Showcase przepisów':'Recipe showcase'}/>
        <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px'}}>
          <div style={{fontSize:11,color:C.mu,marginBottom:8}}>
            {lang==='pl'
              ?`Przypnij do ${maxFeaturedSlots} przepisów, które mają być widoczne na górze profilu.`
              :`Pin up to ${maxFeaturedSlots} recipes to highlight at the top of your profile.`}
          </div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:10}}>
            {myPub.slice(0,16).map(r=>{
              const featured=(profileMeta.featuredRecipeIds||[]).includes(r.id);
              return(
                <button key={r.id} onClick={()=>{
                  const current=profileMeta.featuredRecipeIds||[];
                  const next=featured?current.filter(x=>x!==r.id):(current.length<maxFeaturedSlots?[...current,r.id]:[...current.slice(1),r.id]);
                  save({featuredRecipeIds:next});
                }} style={{background:featured?`${C.am}18`:C.dim,color:featured?C.am:C.tx,border:`1px solid ${featured?C.am+'55':C.bd}`,borderRadius:8,padding:'6px 9px',fontSize:11,cursor:'pointer',fontFamily:FB,display:'flex',alignItems:'center',gap:6,maxWidth:210}}>
                  <span>{featured?'⭐':'☆'}</span>
                  <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{getRecipeTitleForLang(r,lang)}</span>
                </button>
              );
            })}
            {myPub.length===0&&<div style={{fontSize:12,color:C.mu}}>{lang==='pl'?'Najpierw opublikuj przepis, aby dodać go do showcase.':'Publish a recipe first to add it to showcase.'}</div>}
          </div>
          {(profileMeta.featuredRecipeIds||[]).length>0&&<div style={{display:'grid',gridTemplateColumns:isMobileProfile?'1fr':`repeat(${Math.min(maxFeaturedSlots,5)},minmax(0,1fr))`,gap:8}}>
            {(profileMeta.featuredRecipeIds||[])
              .map(id=>myPub.find(r=>r.id===id))
              .filter(Boolean)
              .map(r=><button key={r.id} onClick={()=>onSelRecipe&&onSelRecipe(r,'pub')} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px',textAlign:'left',cursor:'pointer'}}>
                <div style={{fontSize:10,color:C.mu,marginBottom:3}}>⭐ Showcase</div>
                <div style={{fontSize:12,color:C.tx,fontWeight:700,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{getRecipeTitleForLang(r,lang)}</div>
                <div style={{fontSize:10,color:C.mu,marginTop:3}}>❤️ {r.likes?.length||0} · ★ {avgR(r.ratings)||'—'}</div>
              </button>)}
          </div>}
        </div>
      </div>
      <div>
        <Lb C={C} ch={lang==='pl'?'Publiczne kolekcje':'Public collections'}/>
        <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px'}}>
          <div style={{fontSize:11,color:C.mu,marginBottom:8}}>{lang==='pl'?'Wybierz do 3 kolekcji, które mają być widoczne dla innych użytkowników.':'Pick up to 3 collections visible to other users.'}</div>
          <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:10}}>
            {localCols.map(col=>{
              const current=profileMeta.publicCollections||[];
              const included=current.some(c=>c.id===col.id);
              return(
                <button key={col.id} onClick={()=>{
                  const next=included
                    ?current.filter(c=>c.id!==col.id)
                    :current.length<3
                      ?[...current,{id:col.id,name:col.name,recipeIds:col.recipeIds||[]}]
                      :[...current.slice(1),{id:col.id,name:col.name,recipeIds:col.recipeIds||[]}];
                  save({publicCollections:next});
                }} style={{background:included?`${C.bl}18`:C.dim,color:included?C.bl:C.tx,border:`1px solid ${included?C.bl+'55':C.bd}`,borderRadius:8,padding:'6px 9px',fontSize:11,cursor:'pointer',fontFamily:FB,maxWidth:220,display:'flex',alignItems:'center',gap:6}}>
                  <span>{included?'🌍':'◦'}</span>
                  <span style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{col.name}</span>
                </button>
              );
            })}
            {localCols.length===0&&<div style={{fontSize:12,color:C.mu}}>{lang==='pl'?'Brak kolekcji lokalnych. Utwórz je w sekcji Kolekcje.':'No local collections yet. Create them in Collections section.'}</div>}
          </div>
          {(profileMeta.publicCollections||[]).length>0&&<div style={{display:'flex',flexDirection:'column',gap:5}}>
            {(profileMeta.publicCollections||[]).map(col=><div key={col.id||col.name} style={{fontSize:11,color:C.mu,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'5px 8px'}}>🌍 {col.name} · {(col.recipeIds||[]).length} {lang==='pl'?'przepisów':'recipes'}</div>)}
          </div>}
        </div>
      </div>
      <div>
        <Lb C={C} ch={lang==='pl'?'Wyzwanie sezonowe':'Seasonal challenge'}/>
        {(()=>{
          const battle=getBattle();
          const activeSubs=(battleSubs||[]).filter(s=>String(s?.title||'').trim()&&battle?.title?String(s.title).toLowerCase()===String(battle.title).toLowerCase():true);
          const mySub=activeSubs.find(s=>s.userId===sess?.id)||null;
          const myVotes=(mySub?.votes||[]).length;
          const challengeBadges=[
            mySub?{id:'participant',icon:'🏅',label:lang==='pl'?'Uczestnik':'Participant'}:null,
            myVotes>=3?{id:'contender',icon:'⚔️',label:lang==='pl'?'Pretendent':'Contender'}:null,
            myVotes>=8?{id:'crowd',icon:'🌟',label:lang==='pl'?'Ulubieniec publiczności':'Crowd favorite'}:null,
          ].filter(Boolean);
          const ranking=activeSubs
            .map(s=>({id:s.id,userId:s.userId,username:s.username||'?',votes:(s.votes||[]).length,title:s.title||''}))
            .sort((a,b)=>b.votes-a.votes)
            .slice(0,5);
          return(
            <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px'}}>
              {!battle
                ?<div style={{fontSize:12,color:C.mu}}>{lang==='pl'?'Brak aktywnego wyzwania. Sprawdź zakładkę Pojedynki.' :'No active challenge. Check the Battles tab.'}</div>
                :<>
                  <div style={{fontSize:10,color:C.am,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:4}}>{lang==='pl'?'Aktywne wyzwanie':'Active challenge'}</div>
                  <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:4}}>{battle.title}</div>
                  {!!battle.desc&&<div style={{fontSize:12,color:C.mu,lineHeight:1.5,marginBottom:6}}>{battle.desc}</div>}
                  {!!battle.endDate&&<div style={{fontSize:11,color:C.mu}}>⏳ {lang==='pl'?'Do':'Until'}: {battle.endDate}</div>}
                  <div style={{marginTop:8,display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
                    <span style={{fontSize:11,color:C.mu}}>{battleSubsLoading?(lang==='pl'?'Ładowanie zgłoszeń...':'Loading submissions...'):`${activeSubs.length} ${lang==='pl'?'zgłoszeń':'submissions'}`}</span>
                    {mySub&&<span style={{fontSize:11,color:C.gr,background:`${C.gr}14`,border:`1px solid ${C.gr}33`,borderRadius:999,padding:'3px 8px'}}>✓ {lang==='pl'?'Twoje zgłoszenie aktywne':'Your submission is active'}</span>}
                  </div>
                  <div style={{marginTop:8}}>
                    <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:5}}>{lang==='pl'?'Odznaki sezonowe':'Seasonal badges'}</div>
                    {challengeBadges.length===0
                      ?<div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Dodaj zgłoszenie w zakładce Pojedynki, aby zdobywać odznaki sezonowe.':'Submit a battle entry to unlock seasonal badges.'}</div>
                      :<div style={{display:'flex',gap:6,flexWrap:'wrap'}}>{challengeBadges.map(b=><span key={b.id} style={{fontSize:11,color:C.tx,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:999,padding:'4px 8px'}}>{b.icon} {b.label}</span>)}</div>}
                  </div>
                  {ranking.length>0&&<div style={{marginTop:8}}>
                    <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:5}}>{lang==='pl'?'Mini ranking':'Mini leaderboard'}</div>
                    <div style={{display:'flex',flexDirection:'column',gap:4}}>
                      {ranking.map((r,i)=><div key={r.id||`${r.userId}-${i}`} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'5px 8px'}}>
                        <span style={{fontSize:11,color:C.tx,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{i+1}. {r.username}</span>
                        <span style={{fontSize:10,color:C.mu}}>❤️ {r.votes}</span>
                      </div>)}
                    </div>
                  </div>}
                </>}
            </div>
          );
        })()}
      </div>
      <div>
        <Lb C={C} ch={lang==='pl'?'Aktywność':'Activity'}/>
        <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px',display:'flex',flexDirection:'column',gap:8}}>
          <div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Ostatnie publikacje i wyniki społecznościowe':'Recent publishing and social performance'}</div>
          {myPub.slice(0,4).map(r=>(
            <div key={r.id} style={{display:'flex',alignItems:'center',gap:8,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 8px'}}>
              <span style={{fontSize:15}}>{ME[r.meatType]||'🍽️'}</span>
              <span style={{fontSize:12,color:C.tx,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{getRecipeTitleForLang(r,lang)}</span>
              <span style={{fontSize:10,color:C.mu}}>❤️{r.likes?.length||0}</span>
              <span style={{fontSize:10,color:C.mu}}>★{avgR(r.ratings)||'—'}</span>
            </div>
          ))}
          {myPub.length===0&&<div style={{fontSize:12,color:C.mu}}>{lang==='pl'?'Brak aktywności publicznej. Opublikuj pierwszy przepis!':'No public activity yet. Publish your first recipe!'}</div>}
        </div>
      </div>
      <div>
        <Lb C={C} ch={lang==='pl'?'Relacje / rywale':'Relations / rivals'}/>
        <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,padding:'10px 12px',display:'flex',flexDirection:'column',gap:7}}>
          {socialRivals.length===0
            ?<div style={{fontSize:12,color:C.mu}}>{lang==='pl'?'Polub lub skomentuj przepisy innych, aby budować relacje i rywalizacje.':'Like or comment on other creators to build relations and rivalries.'}</div>
            :socialRivals.map((u,i)=><div key={u.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 8px'}}>
              <span style={{fontSize:12,color:C.tx}}>{i+1}. {u.name}</span>
              <span style={{fontSize:10,color:C.am}}>⚔️ {u.score}</span>
            </div>)}
        </div>
      </div>
      {!!saveErr&&<div style={{fontSize:12,color:C.rd,background:`${C.rd}14`,border:`1px solid ${C.rd}33`,borderRadius:8,padding:'8px 10px'}}>{saveErr}</div>}
      {isAdmin&&embeddedAdminView&&<div onClick={()=>onOpenAdminPanel&&onOpenAdminPanel()} style={{position:'fixed',inset:0,zIndex:2000,background:'rgba(0,0,0,0.74)',backdropFilter:'blur(3px)'}}>
        <div onClick={e=>e.stopPropagation()} style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',width:'min(980px,94vw)',maxHeight:'86vh',overflow:'auto',background:C.card,border:`1px solid ${C.bd}`,borderRadius:14,padding:12}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
            <div style={{fontWeight:700,color:C.tx}}>{lang==='pl'?'Panel administratora':'Administrator panel'}</div>
            <button onClick={()=>onOpenAdminPanel&&onOpenAdminPanel()} style={{borderRadius:8,border:`1px solid ${C.bd}`,background:C.dim,color:C.tx,padding:'4px 8px',cursor:'pointer'}}>✕</button>
          </div>
          {embeddedAdminView}
        </div>
      </div>}
    </div>
    {/* Sub-modals rendered from ProfileView */}
    {showCols&&<CollectionsMdl C={C} t={t} recipes={[...priv,...pub.filter(r=>r.authorId===sess?.id)].filter((r,i,arr)=>arr.findIndex(x=>x.id===r.id)===i)} lang={lang} onClose={()=>setShowCols(false)} onSelect={r=>{setShowCols(false);onSelRecipe&&onSelRecipe(r,priv.some(p=>p.id===r.id)?'pr':'pub');}}/>}
    {showPlan&&sess&&<MealPlannerMdl C={C} t={t} lang={lang} recipes={[...priv,...pub]} shoppingRecipeIds={new Set((shopList||[]).map(r=>r.id))} onAddPlannedToShopping={onAddPlannedToShopping} onClose={()=>setShowPlan(false)} onSelectRecipe={r=>{setShowPlan(false);onSelRecipe&&onSelRecipe(r,priv.some(p=>p.id===r.id)?'pr':'pub');}}/>}
    {showDiet&&<DietPrefsMdl C={C} t={t} lang={lang} onClose={()=>setShowDiet(false)}/>}
    {showNut&&<NutritionGoalsMdl C={C} t={t} onClose={()=>setShowNut(false)}/>}
    {showGam&&<GamMdl C={C} t={t} sess={sess} pub={pub} onClose={()=>setShowGam(false)}/>}
    {showHist&&<HistMdl C={C} t={t} hist={aiHist} onCl={()=>setShowHist(false)} onSel={id=>{setShowHist(false);onSelRecipe&&onSelRecipe({id},'pr');}}/>}
    {showColorMdl&&(
      <Mdl o={()=>setShowColorMdl(false)} ti={lang==='pl'?'Edytuj profil':'Edit profile'} C={C}>
        <div style={{display:'flex',flexDirection:'column',gap:16,minWidth:300}}>
          <div style={{fontSize:11,color:C.mu,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'7px 9px',lineHeight:1.5}}>
            {lang==='pl'
              ?'Subskrypcja odblokowuje funkcje, a perki odblokowują stałe kosmetyczne dodatki.'
              :'Subscription unlocks features, while perks unlock permanent cosmetic extras.'}
          </div>
          <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
            {[
              ['identity',lang==='pl'?'Tożsamość':'Identity'],
              ['visuals',lang==='pl'?'Wygląd':'Visuals'],
              ['content',lang==='pl'?'Content':'Content'],
              ['premium',lang==='pl'?'Premium':'Premium'],
              ['progress',lang==='pl'?'Postęp':'Progress'],
            ].map(([id,label])=>(
              <button key={id} onClick={()=>setEditTab(id)} style={{background:editTab===id?`${C.am}22`:C.dim,color:editTab===id?C.am:C.mu,border:`1px solid ${editTab===id?C.am+'55':C.bd}`,borderRadius:999,padding:'5px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:700}}>
                {label}
              </button>
            ))}
          </div>
          {editTab==='identity'&&<div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div>
              <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Avatar':'Avatar'}</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:4,marginBottom:6}}>
                {PROF_AVATAR_OPTIONS.map(a=><button key={a} onClick={()=>save({avatar:a})} style={{fontSize:20,background:prof.avatar===a?`${C.am}22`:'none',border:`1px solid ${prof.avatar===a?C.am:C.bd}`,cursor:'pointer',padding:'3px 5px',borderRadius:6,lineHeight:1}} title={a}>{a}</button>)}
              </div>
              <div style={{display:'flex',flexWrap:'wrap',gap:4}}>
                {PERKS.filter(p=>p.cat==='avatar').map(p=>{const owned=superUnlock||hasPerk(p.id)||prof.avatar===p.value;return(<button key={p.id} onClick={()=>{if(owned){save({avatar:p.value});}else{alert(lang==='pl'?`Kup perk "${p.name}" w Sklepie Perków (${p.price} zł)`:`Buy perk "${p.name}" in the Perk Shop (${p.price} PLN)`);}}} style={{fontSize:20,background:owned?(prof.avatar===p.value?`${C.am}22`:`${C.gr}11`):`${C.rd}08`,border:`1px solid ${owned?(prof.avatar===p.value?C.am:C.gr+'44'):C.bd+'55'}`,cursor:'pointer',padding:'3px 5px',borderRadius:6,lineHeight:1,position:'relative',opacity:owned?1:0.55}}>{p.icon}</button>);})}
              </div>
            </div>
            <div>
              <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>Bio</div>
              <textarea value={bioTmp} onChange={e=>setBioTmp(e.target.value.slice(0,120))} placeholder={lang==='pl'?'Krótki opis profilu (max 120 znaków)':'Short profile bio (max 120 chars)'} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,resize:'vertical',minHeight:70,boxSizing:'border-box',fontFamily:FB,outline:'none'}}/>
              <div style={{fontSize:10,color:C.mu,marginTop:4,textAlign:'right'}}>{bioTmp.length}/120</div>
              <button onClick={()=>save({bio:bioTmp.trim()})} style={{marginTop:6,background:C.am,color:'#000',border:'none',borderRadius:8,padding:'7px 10px',fontWeight:700,fontSize:12,fontFamily:FB,cursor:'pointer'}}>{lang==='pl'?'Zapisz bio':'Save bio'}</button>
            </div>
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
                <button disabled={!isProTier} onClick={()=>save({proIntro:proIntroTmp.trim()})} style={{marginTop:6,background:isProTier?C.am:C.dim,color:isProTier?'#000':C.mu,border:'none',borderRadius:6,padding:'5px 10px',cursor:isProTier?'pointer':'not-allowed',fontSize:11,fontWeight:700,fontFamily:FB}}>{lang==='pl'?'Zapisz intro':'Save intro'}</button>
              </PremiumGate>
            </div>
            <div>
              <Lb C={C} ch={lang==='pl'?'Linki społecznościowe':'Social links'}/>
              <PremiumGate C={C} lang={lang} isUnlocked={isProTier} onUpgrade={openUpgrade}>
                <div style={{display:'grid',gap:6}}>
                  <input disabled={!isProTier} value={socialTmp.instagram||''} onChange={e=>setSocialTmp(s=>({...s,instagram:e.target.value.slice(0,64)}))} placeholder="Instagram" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.tiktok||''} onChange={e=>setSocialTmp(s=>({...s,tiktok:e.target.value.slice(0,64)}))} placeholder="TikTok" style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                  <input disabled={!isProTier} value={socialTmp.website||''} onChange={e=>setSocialTmp(s=>({...s,website:e.target.value.slice(0,140)}))} placeholder={lang==='pl'?'Strona / link':'Website / link'} style={{width:'100%',background:C.inp,color:!isProTier?C.mu:C.tx,border:`1px solid ${!isProTier?C.pu+'55':C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box',opacity:!isProTier?0.75:1}}/>
                </div>
                <button disabled={!isProTier} onClick={()=>save({socialLinks:{instagram:(socialTmp.instagram||'').trim(),tiktok:(socialTmp.tiktok||'').trim(),website:(socialTmp.website||'').trim()}})} style={{marginTop:6,background:isProTier?C.am:C.dim,color:isProTier?'#000':C.mu,border:'none',borderRadius:6,padding:'5px 10px',cursor:isProTier?'pointer':'not-allowed',fontSize:11,fontWeight:700,fontFamily:FB}}>{lang==='pl'?'Zapisz linki':'Save links'}</button>
              </PremiumGate>
            </div>
          </div>}
          {editTab==='content'&&<div style={{display:'flex',flexDirection:'column',gap:12}}>
            <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px'}}>
              <div style={{fontSize:11,color:C.mu,marginBottom:8}}>{lang==='pl'?`Showcase: do ${maxFeaturedSlots} przepisów`:`Showcase: up to ${maxFeaturedSlots} recipes`}</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {myPub.slice(0,16).map(r=>{
                  const featured=(profileMeta.featuredRecipeIds||[]).includes(r.id);
                  return <button key={r.id} onClick={()=>{const current=profileMeta.featuredRecipeIds||[];const next=featured?current.filter(x=>x!==r.id):(current.length<maxFeaturedSlots?[...current,r.id]:[...current.slice(1),r.id]);save({featuredRecipeIds:next});}} style={{background:featured?`${C.am}18`:C.dim,color:featured?C.am:C.tx,border:`1px solid ${featured?C.am+'55':C.bd}`,borderRadius:8,padding:'6px 8px',fontSize:11,cursor:'pointer',fontFamily:FB,maxWidth:220,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{featured?'⭐ ':'☆ '}{getRecipeTitleForLang(r,lang)}</button>;
                })}
              </div>
            </div>
            <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px'}}>
              <div style={{fontSize:11,color:C.mu,marginBottom:8}}>{lang==='pl'?'Publiczne kolekcje (max 3)':'Public collections (max 3)'}</div>
              <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                {localCols.map(col=>{
                  const current=profileMeta.publicCollections||[];
                  const included=current.some(c=>c.id===col.id);
                  return <button key={col.id} onClick={()=>{const next=included?current.filter(c=>c.id!==col.id):(current.length<3?[...current,{id:col.id,name:col.name,recipeIds:col.recipeIds||[]}]:[...current.slice(1),{id:col.id,name:col.name,recipeIds:col.recipeIds||[]}]);save({publicCollections:next});}} style={{background:included?`${C.bl}18`:C.dim,color:included?C.bl:C.tx,border:`1px solid ${included?C.bl+'55':C.bd}`,borderRadius:8,padding:'6px 8px',fontSize:11,cursor:'pointer',fontFamily:FB,maxWidth:220,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{included?'🌍 ':'◦ '}{col.name}</button>;
                })}
              </div>
            </div>
          </div>}
          {editTab==='premium'&&<div style={{display:'flex',flexDirection:'column',gap:10}}>
            <div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Zakup i aktywacja perków premium w jednym miejscu.':'Purchase and activate premium perks in one place.'}</div>
            <PerkShopMdl C={C} t={t} lang={lang} sess={sess} embedded onBought={()=>setProf(normalizeProfileMeta(getProfApp(sess?.id)))}/>
          </div>}
          {editTab==='progress'&&<div style={{display:'flex',flexDirection:'column',gap:10}}>
            <div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:9,padding:'8px 10px',fontSize:12,color:C.tx}}>
              🛡️ {lang==='pl'?'Ranga sezonu':'Season rank'}: <strong style={{color:league.color}}>{league.icon} {league.name[lang]||league.name.pl}</strong>
              <div style={{fontSize:11,color:C.mu,marginTop:4}}>{lang==='pl'?`Ten tydzień: +${weeklyPublished} publikacji, +${weeklyLikes} polubień`:`This week: +${weeklyPublished} publishes, +${weeklyLikes} likes`}</div>
            </div>
            <div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:9,padding:'8px 10px'}}>
              <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Kamień milowy sezonu':'Season milestone'}</div>
              <input value={tmpProfileMilestone} onChange={e=>setTmpProfileMilestone(e.target.value.slice(0,72))} placeholder={lang==='pl'?'np. Top 100 w tym tygodniu':'e.g. Top 100 this week'} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 9px',fontSize:12,fontFamily:FB,outline:'none',boxSizing:'border-box'}}/>
              <button onClick={()=>save({profileMilestone:tmpProfileMilestone.trim()})} style={{marginTop:6,background:C.am,color:'#000',border:'none',borderRadius:7,padding:'6px 10px',cursor:'pointer',fontSize:11,fontWeight:700,fontFamily:FB}}>
                {lang==='pl'?'Zapisz milestone':'Save milestone'}
              </button>
            </div>
            <div style={{fontSize:11,color:C.mu,lineHeight:1.6}}>
              {lang==='pl'
                ?'Sekcja postępu pokazuje Twoją rangę sezonu i aktywność tygodnia.'
                :'Progress section shows your seasonal rank and weekly activity.'}
            </div>
          </div>}
          {editTab==='visuals'&&<>
          <div>
            <div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Podgląd':'Preview'}</div>
            <ProfileHeroCard
              C={C}
              lang={lang}
              username={sess?.username||'Chef'}
              compact
              profile={normalizeProfileMeta({...prof,color:tmpColor,animation:tmpAnim,profileTheme:tmpBg,frameStyle:tmpFrame,accentStyle:tmpAccent,profileEmblem:tmpEmblem})}
              isAdmin={!!sess?.isAdmin}
              isModerator={isSelfModerator}
              isFamily={tier==='family'}
              stats={{recipes:12,likes:87,rating:'4.8'}}
            />
          </div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Kolor':'Color'}</div><div style={{display:'flex',flexWrap:'wrap',gap:6}}>{PROF_COLORS.map(c=><button key={c} onClick={()=>setTmpColor(c)} style={{width:26,height:26,borderRadius:'50%',background:c,border:`3px solid ${tmpColor===c?C.tx:C.bd}`,cursor:'pointer',padding:0,boxSizing:'border-box',boxShadow:tmpColor===c?`0 0 8px ${c}`:'none'}} title={c}/>)}{PERKS.filter(p=>p.effect==='nick_color'&&(superUnlock||hasPerk(p.id))).map(p=><button key={p.id} onClick={()=>setTmpColor(p.value)} style={{width:26,height:26,borderRadius:'50%',background:p.value,border:`3px solid ${tmpColor===p.value?C.tx:C.bd}`,cursor:'pointer',padding:0,boxSizing:'border-box',boxShadow:tmpColor===p.value?`0 0 8px ${p.value}`:'none'}} title={p.name}/>)}</div></div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Animacja':'Animation'}</div><div style={{display:'flex',gap:5,flexWrap:'wrap'}}>{(()=>{const ba=[{id:'none',label:'brak'},{id:'glow',label:'glow'},{id:'rainbow',label:'rainbow'},{id:'pulse',label:'pulse'}];const pa=[{id:'fire',label:'🔥 fire',perkId:'nick_fire_anim'},{id:'galaxy',label:'🌌 galaxy',perkId:'nick_galaxy'}];const all=[...ba,...pa.filter(p=>superUnlock||hasPerk(p.perkId))];const locked=pa.filter(p=>!(superUnlock||hasPerk(p.perkId)));return(<>{all.map(a=><button key={a.id} onClick={()=>setTmpAnim(a.id)} style={{background:tmpAnim===a.id?`${C.am}22`:C.dim,color:tmpAnim===a.id?C.am:C.mu,border:`1px solid ${tmpAnim===a.id?C.am+'66':C.bd}`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:tmpAnim===a.id?700:400}}>{a.label}</button>)}{locked.map(a=><button key={a.id} onClick={()=>{setShowColorMdl(false);onShowPerkShop&&onShowPerkShop();}} style={{background:C.dim,color:C.bd,border:`1px dashed ${C.bd}`,borderRadius:6,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,opacity:0.5}}>{a.label} 🔒</button>)}</>);})()}</div></div>
          <div><div style={{fontSize:11,color:C.mu,marginBottom:6,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Tło profilu':'Profile background'}</div><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{Object.entries(PROF_PAGE_THEMES).map(([id,meta])=>{const tr={free:0,newsletter:1,basic:2,premium:3,pro:4,family:5};const ur=tr[tier]||0;const rr=tr[meta.tier||'free']||0;const owned=meta.free||ur>=rr||hasPerk('th_'+id);const active=tmpBg===id;return(<button key={id} onClick={()=>{if(!owned){alert(lang==='pl'?`Wymagany plan ${meta.tier}`:`Requires ${meta.tier} plan`);return;}setTmpBg(id);}} title={meta.name+(owned?'':` (${meta.tier})`)} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:3,background:active?`${C.am}22`:C.dim,border:`2px solid ${active?C.am:owned?C.bd:'#333'}`,borderRadius:8,padding:'6px 8px',cursor:owned?'pointer':'not-allowed',opacity:owned?1:0.45,minWidth:52}}><span style={{fontSize:20}}>{meta.icon}</span><span style={{fontSize:9,color:active?C.am:C.mu,maxWidth:52,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{meta.name.split(' ')[0]}</span></button>);})}</div></div>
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
          <button onClick={()=>{save({color:tmpColor,animation:tmpAnim,profileTheme:tmpBg,frameStyle:tmpFrame,accentStyle:tmpAccent,profileEmblem:tmpEmblem});setShowColorMdl(false);}} style={{background:C.am,color:'#000',border:'none',borderRadius:8,padding:'9px',fontWeight:700,fontSize:14,fontFamily:FB,cursor:'pointer'}}>{lang==='pl'?'Zapisz':'Save'}</button>
          </>}
        </div>
      </Mdl>
    )}
    {newsletterDialogMode&&(
      <Mdl C={C} o={()=>setNewsletterDialogMode(null)} ti={newsletterDialogMode==='disable'?(lang==='pl'?'Potwierdź rezygnację':'Confirm unsubscribe'):(lang==='pl'?'Włącz Klub KuchniAI':'Enable KuchniAI Club')} mW={440}>
        <div style={{padding:16,display:'flex',flexDirection:'column',gap:10}}>
          <div style={{fontSize:13,color:C.tx,lineHeight:1.6,fontWeight:700}}>
            {newsletterDialogMode==='disable'
              ?(lang==='pl'?'Czy na pewno chcesz zrezygnować z Klubu KuchniAI?':'Are you sure you want to leave the KuchniAI Club?')
              :(lang==='pl'?'Dołącz do Klubu KuchniAI?':'Join the KuchniAI Club?')}
          </div>
          <div style={{background:newsletterDialogMode==='disable'?`${C.rd}10`:`${C.gr}10`,border:`1px solid ${newsletterDialogMode==='disable'?C.rd+'33':C.gr+'33'}`,borderRadius:9,padding:'8px 10px',fontSize:11,color:newsletterDialogMode==='disable'?C.rd:C.gr,lineHeight:1.5}}>
            {newsletterDialogMode==='disable'
              ?(lang==='pl'?'Po wyłączeniu nie będziemy już wysyłać tych wiadomości.':'After disabling, these emails will no longer be sent.')
              :(lang==='pl'?'Po włączeniu od razu aktywujesz korzyści Klubu KuchniAI.':'After enabling, Klub KuchniAI benefits are activated immediately.')}
          </div>
          <div style={{fontSize:12,color:C.mu,lineHeight:1.6}}>
            {lang==='pl'
              ?(newsletterDialogMode==='disable'?'Po rezygnacji przestaniesz otrzymywać maile z:':'W ramach Klubu KuchniAI otrzymasz maile z:')
              :(newsletterDialogMode==='disable'?'After unsubscribing, you will stop receiving emails with:':'With the KuchniAI Club you will receive emails with:')}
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

const HOME_FEED_CAT_ROWS=[
  {label:{pl:'🫕 Z piekarnika',en:'🫕 From the oven'},kw:['piekarnik','zapiekanka','ciasto','baking','oven','cake','pie']},
  {label:{pl:'💨 Airfryer',en:'💨 Air fryer'},kw:['airfryer','air fryer']},
  {label:{pl:'🍲 Zupy',en:'🍲 Soups'},kw:['zupa','rosół','krem','bulion','soup','broth']},
  {label:{pl:'🍳 Śniadania',en:'🍳 Breakfast'},kw:['śniadanie','jajka','omlet','naleśnik','płatki','breakfast','eggs','pancake']},
  {label:{pl:'🍰 Desery',en:'🍰 Desserts'},kw:['deser','ciasto','tort','ciasteczka','słodki','dessert','cookies','sweet']},
  {label:{pl:'⚡ Szybkie (<30 min)',en:'⚡ Quick (<30 min)'},kw:[],timeLt:30},
];

function HomeFeed({C,t,lang,pub,openSelection,setViewingUser,compact,onResetHome}){
  if(!pub?.length)return null;
  const pl=lang==='pl';
  const recOfDay=[...pub].sort((a,b)=>(b.likes?.length||0)-(a.likes?.length||0))[0];
  const recTitle=r=>getRecipeTitleForLang(r,lang);
  if(compact){
    if(!recOfDay||!onResetHome)return null;
    return(<div style={{marginBottom:16}}>
      <div style={{fontSize:11,color:C.mu,marginBottom:10,lineHeight:1.5}}>{t.homeCompactHint}</div>
      <div onClick={()=>openSelection(recOfDay.id,'pub')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSelection(recOfDay.id,'pub');}}} role="button" tabIndex={0} aria-label={`Open recipe of the day ${recTitle(recOfDay)}`} style={{background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:14,padding:'14px 16px',marginBottom:12,cursor:'pointer',display:'flex',gap:12,alignItems:'center'}} onMouseEnter={e=>e.currentTarget.style.background=`${C.am}20`} onMouseLeave={e=>e.currentTarget.style.background=`${C.am}12`}>
        <div style={{width:72,height:72,borderRadius:10,overflow:'hidden',flexShrink:0,background:C.dim,display:'flex',alignItems:'center',justifyContent:'center'}}>
          {recOfDay.photo?<img src={recOfDay.photo} alt={recTitle(recOfDay)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:30}}>{ME[recOfDay.meatType]||'🍽️'}</span>}
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:10,color:C.am,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:3}}>⭐ {pl?'Przepis dnia':'Recipe of the day'}</div>
          <div style={{fontFamily:FT,fontSize:15,color:C.tx,fontWeight:700,marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{recTitle(recOfDay)}</div>
          <div style={{fontSize:10,color:C.mu}}>⏱ {recOfDay.timeMinutes}m · ❤️ {recOfDay.likes?.length||0}</div>
        </div>
      </div>
      <button type="button" onClick={onResetHome} style={{background:C.dim,color:C.am,border:`1px solid ${C.am}44`,borderRadius:8,padding:'8px 14px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:700}}>{t.homeFullFeed}</button>
    </div>);
  }
  const sortNewest=(a,b)=>(new Date(b.publishedAt||b.createdAt||0).getTime()||0)-(new Date(a.publishedAt||a.createdAt||0).getTime()||0);
  const proNewest=pub.filter(r=>r.authorTier==='pro').sort(sortNewest);
  const otherNewest=pub.filter(r=>r.authorTier!=='pro').sort(sortNewest);
  const newest=[...proNewest,...otherNewest].slice(0,12);
  const authorMap={};
  pub.forEach(r=>{
    const k=r.authorId||r.authorName;
    if(!authorMap[k])authorMap[k]={name:r.authorName,id:r.authorId,recipes:0,likes:0,ratingsSum:0,ratingsCount:0,comments:0,lastTs:0,score:0};
    authorMap[k].recipes++;
    authorMap[k].likes+=(r.likes?.length||0);
    const rv=Object.values(r.ratings||{}).filter(Boolean);
    authorMap[k].ratingsSum+=rv.reduce((a,b)=>a+Number(b||0),0);
    authorMap[k].ratingsCount+=rv.length;
    authorMap[k].comments+=(r.comments?.length||0);
    authorMap[k].lastTs=Math.max(authorMap[k].lastTs,new Date(r.publishedAt||r.createdAt||0).getTime()||0);
  });
  const now=Date.now();
  const topChefs=Object.values(authorMap).map(ch=>{const avg=ch.ratingsCount?ch.ratingsSum/ch.ratingsCount:0;const freshness=Math.max(0,1-((now-ch.lastTs)/(1000*60*60*24*30)));return{...ch,score:(ch.recipes*3)+(ch.likes*1.5)+(avg*4)+(ch.comments*0.6)+(freshness*10)};}).sort((a,b)=>b.score-a.score).slice(0,6);
  const hScrollStyle={display:'flex',gap:10,overflowX:'auto',paddingBottom:6,scrollbarWidth:'none',WebkitOverflowScrolling:'touch',scrollSnapType:'x mandatory'};
  const miniCard=r=>(
    <div key={r.id} onClick={()=>openSelection(r.id,'pub')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSelection(r.id,'pub');}}} role="button" tabIndex={0} aria-label={`Open recipe ${recTitle(r)}`} style={{flexShrink:0,width:150,scrollSnapAlign:'start',background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,overflow:'hidden',cursor:'pointer'}} onMouseEnter={e=>e.currentTarget.style.borderColor=C.am+'88'} onMouseLeave={e=>e.currentTarget.style.borderColor=C.bd}>
      {r.photo?<img src={r.photo} alt={recTitle(r)} style={{width:'100%',height:80,objectFit:'cover'}}/>:<div style={{height:70,background:C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:26}}>{ME[r.meatType]||'🍽️'}</div>}
      <div style={{padding:'6px 8px'}}><div style={{fontWeight:600,fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',lineHeight:1.3}}>{recTitle(r)}</div><div style={{fontSize:10,color:C.mu,marginTop:2}}>⏱{r.timeMinutes}m · ❤️{r.likes?.length||0}</div></div>
    </div>
  );
  return(<div style={{marginBottom:16}}>
    {recOfDay&&<div onClick={()=>openSelection(recOfDay.id,'pub')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openSelection(recOfDay.id,'pub');}}} role="button" tabIndex={0} aria-label={`Open recipe of the day ${recTitle(recOfDay)}`} style={{background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:14,padding:'16px 18px',marginBottom:18,cursor:'pointer',display:'flex',gap:14,alignItems:'center'}} onMouseEnter={e=>e.currentTarget.style.background=`${C.am}20`} onMouseLeave={e=>e.currentTarget.style.background=`${C.am}12`}>
      <div style={{width:80,height:80,borderRadius:10,overflow:'hidden',flexShrink:0,background:C.dim,display:'flex',alignItems:'center',justifyContent:'center'}}>
        {recOfDay.photo?<img src={recOfDay.photo} alt={recTitle(recOfDay)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>:<span style={{fontSize:34}}>{ME[recOfDay.meatType]||'🍽️'}</span>}
      </div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:10,color:C.am,fontWeight:700,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:3}}>⭐ {pl?'Przepis dnia':'Recipe of the day'}</div>
        <div style={{fontSize:11,color:C.mu,marginBottom:4,lineHeight:1.4}}>{t.homeSubRotD}</div>
        <div style={{fontFamily:FT,fontSize:16,color:C.tx,fontWeight:700,marginBottom:4,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{recTitle(recOfDay)}</div>
        <div style={{display:'flex',gap:6,flexWrap:'wrap'}}><span style={{fontSize:10,color:C.mu}}>👤 {recOfDay.authorName}</span><span style={{fontSize:10,color:C.mu}}>⏱ {recOfDay.timeMinutes}m</span><span style={{fontSize:10,color:C.rd}}>❤️ {recOfDay.likes?.length||0}</span></div>
      </div>
    </div>}
    {topChefs.length>0&&<div style={{marginBottom:18}}>
      <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:4}}>👨‍🍳 {pl?'Odkryj naszych kucharzy':'Top chefs'}</div>
      <div style={{fontSize:11,color:C.mu,marginBottom:8,lineHeight:1.4}}>{t.homeSubChefs}</div>
      <div style={hScrollStyle}>
        {topChefs.map((ch,i)=><div key={ch.id||ch.name} onClick={()=>{if(!ch.id)return;setViewingUser({id:ch.id,username:ch.name});}} style={{flexShrink:0,width:100,scrollSnapAlign:'start',background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 8px',textAlign:'center',cursor:ch.id?'pointer':'not-allowed',opacity:ch.id?1:0.6}} onMouseEnter={e=>e.currentTarget.style.borderColor=C.am+'77'} onMouseLeave={e=>e.currentTarget.style.borderColor=C.bd}>
          <div style={{fontSize:26,marginBottom:4}}>{i===0?'🥇':i===1?'🥈':i===2?'🥉':'👤'}</div>
          <div style={{fontWeight:700,fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{ch.name}</div>
          <div style={{fontSize:9,color:C.mu,marginTop:2}}>{ch.recipes} {pl?'przepisów':'recipes'}</div>
          <div style={{fontSize:9,color:C.rd}}>❤️ {ch.likes}</div>
        </div>)}
      </div>
    </div>}
    {newest.length>0&&<div style={{marginBottom:18}}>
      <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:4}}>🆕 {pl?'Najnowsze przepisy':'Latest recipes'}</div>
      <div style={{fontSize:11,color:C.mu,marginBottom:8,lineHeight:1.4}}>{t.homeSubNew}</div>
      <div style={hScrollStyle}>{newest.map(r=>miniCard(r))}</div>
    </div>}
    {HOME_FEED_CAT_ROWS.map(cat=>{const lab=pl?cat.label.pl:cat.label.en;const catPub=pub.filter(r=>cat.timeLt?r.timeMinutes<=cat.timeLt:cat.kw.some(kw=>(r.title||'').toLowerCase().includes(kw)||(r.titleEN||'').toLowerCase().includes(kw)||(r.tags||[]).some(tg=>tg.toLowerCase().includes(kw)))).slice(0,12);if(catPub.length<2)return null;return(<div key={lab} style={{marginBottom:16}}>
      <div style={{fontFamily:FT,fontSize:13,color:C.tx,marginBottom:4}}>{lab}</div>
      <div style={{fontSize:11,color:C.mu,marginBottom:6,lineHeight:1.4}}>{t.homeSubCat}</div>
      <div style={hScrollStyle}>{catPub.map(r=>miniCard(r))}</div>
    </div>);})}
  </div>);
}

function BootSkeletonGrid({C}){
  return <div style={{ background: C.bg, minHeight: '100vh' }} />;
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
  const toggleShop=r=>{setShopList(sl=>sl.some(x=>x.id===r.id)?sl.filter(x=>x.id!==r.id):[...sl,r]);};
  const inShop=r=>shopList.some(x=>x.id===r?.id);
  const addPlannedToShopping=recIds=>{
    const ids=[...new Set((recIds||[]).filter(Boolean))];
    if(!ids.length){
      alert(lang==='pl'?'Brak zaplanowanych przepisów do dodania.':'No planned recipes to add.');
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
    if(added>0)alert(lang==='pl'?`Dodano ${added} przepis(y) z planera do listy zakupów.`:`Added ${added} planned recipe(s) to shopping list.`);
    else alert(lang==='pl'?'Wszystkie przepisy z planera są już na liście.':'All planned recipes are already in shopping list.');
  };
  const [viewingUser,setViewingUser]=useState(null);const [viewingUserFull,setViewingUserFull]=useState(null);
  const openShop=()=>setShowUnifiedShop(true);
  const openDMWithUser=user=>{
    const normalized=normalizeOpenDMUser(user);
    if(!normalized?.username)return;
    setInitialDMUser(normalized);
    setShowChatFloat(true);
  };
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
    return !!(cookRecipe||viewingUserFull||viewingUser||showReport||showOnboard||showPerkShop||showUnifiedShop||showSub||showUpgrade||showShop||showHist||showNotif||showNut||showCols||showPlan||showDiet||showGam||showAI||showMan||showAdd||showAuth);
  },[leafDepth,cookRecipe,viewingUserFull,viewingUser,showReport,showOnboard,showPerkShop,showUnifiedShop,showSub,showUpgrade,showShop,showHist,showNotif,showNut,showCols,showPlan,showDiet,showGam,showAI,showMan,showAdd,showAuth]);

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
  });

  const mobileBottomInset=isMobile?`calc(${LAYOUT.navMobileHeight}px + env(safe-area-inset-bottom) + 8px)`:0;
  useEffect(()=>{
    if(!appReady)return;
  },[isMobile,view,mobileBottomInset]);
  if(!appReady){
    return<BootSkeletonGrid C={C} bootStatus={bootStatus} lang={lang}/>;
  }
  return(<>
    <div
      aria-hidden={shellBlocked ? true : undefined}
      {...(shellBlocked ? { inert: '' } : {})}
      style={{fontFamily:FB,background:C.bg,color:C.tx,minHeight:'100vh',height:'100dvh',display:'flex',flexDirection:'column',fontSize:14,overflow:'hidden'}}
    >
      <HeaderBar
        ui={{ C, t, FT, FB, lang, isMobile, appTheme, dark, themePalettes: THEME_PALETTES }}
        session={{ sess, tier, nc, shopList, TIERS }}
        actions={{
          onGoHome: ()=>{setView('dis');resetSelection();setSrch('');},
          onOpenUnifiedShop: ()=>setShowUnifiedShop(true),
          onOpenNotif: ()=>setShowNotif(true),
          onOpenShop: ()=>setShowShop(true),
          onToggleTheme: ()=>{
            const isDark=appTheme==='dark'||(!THEME_PALETTES[appTheme]&&dark);
            const next=isDark?'light':'dark';
            setAppTheme(next);
            setAppTheme2(next);
            setDark(!isDark);
          },
          onToggleLang: ()=>setLang(l=>l==='pl'?'en':'pl'),
          onLogout: doOut,
          onOpenLogin: ()=>openAuth('login'),
          onOpenRegister: ()=>setShowAuth('register'),
        }}
      />
      <BootErrorBanner C={C} bootErr={bootErr} bootStatus={bootStatus} lang={lang} onRetry={()=>window.location.reload()} />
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
        state={{ view, sess, showProfileAdmin }}
        ui={{ C, t, lang, setLang, appTheme, isMobile, dark, ss2, FT, FB }}
        data={{
          pub, priv, favs, aiHist, tl, sel, selId, selT, disp, base, bootKey: perkShopKey, discoverTab, shopList,
          followingIds:(normalizeProfileMeta(getProfApp(sess?.id)).following||[]),
          srch, srchFocused, searchSuggestions, filtersActive, resetDiscoverFilters, sort, fM, fF, dragOverId,
        }}
        actions={{
          openSelection, setView, setShowPerkShop, setShowProfileAdmin, setShowAdd, setShowReport, setCookRecipe, setViewingUser,
          setShowAuth, setShowSub, setShowHist, setSrchFocused, resetSelection, setSort, setFM, setFF, setSrch, setDiscoverTab,
          tglFav, inShop, toggleShop, updPr, delPr, doShr, doUns, updPub, setPub, adminDeleteRecipe,
          onDragStartRecipe, onDragOverRecipe, onDropRecipe, clearDragOverRecipe, refPub, openDMWithUser,
          getRecipeTitleForLang, onThemeChange: id=>{setAppTheme(id);setAppTheme2(id);}, onAddPlannedToShopping: addPlannedToShopping,
          onSessionChange: setSess,
        }}
        components={{ ProfileView, AdminView, RankingsView, CommunityView, MainRecipePanel, HomeFeed, RCard, RRow, PubD, PrivD, RecipeBattlesView, FABBtn }}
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
      }}
      callbacks={{
        closeAuth, doLg, onUpgraded, openAI, openManual, closeAI, closeManual,
        aiDone, manDone, openSelection, setView, openDMWithUser,
      }}
      helpers={{ getProfileMeta, getProfApp, getOnboarded }}
    />
  </>);
}
