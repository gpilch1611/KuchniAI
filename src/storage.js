/* ── LOKALNE PRZECHOWYWANIE DANYCH (localStorage) ─────────────── */
import { BADGES } from './constants.js';

/* klucze */
export const COOKED_KEY    = 'kai_cooked';
export const PROF_KEY      = 'kai_prof_app';
export const NUT_HIST_KEY  = 'kai_nut_hist';
export const GOALS_KEY     = 'kai_goals';
export const DAILY_KEY     = 'kai_daily';
export const COLL_KEY      = 'kai_collections';
export const PLAN_KEY      = 'kai_planner';
export const PREF_KEY      = 'kai_prefs';
export const PRICE_KEY     = 'kai_prices';
export const GAM_KEY       = 'kai_gam';
export const SHOP_KEY      = 'kai_shop';
export const SHOPPING_STATE_KEY = 'kai_shopping_state_v1';
export const REPORTS_KEY   = 'kai_reports';
export const ONBOARD_KEY   = 'kai_onboard';
export const APP_THEME_KEY = 'kai_theme';
export const GLOBAL_CHAT_KEY = 'kai_global_chat';
export const DM_KEY        = 'kai_dms';
export const BLOCKED_KEY   = 'kai_blocked';
export const DM_READ_KEY   = 'kai_dms_read_v1';
export const PLAN_DONE_KEY = 'kai_plan_done';
export const PLAN_HIST_KEY = 'kai_plan_hist';
export const UNAME_CNT_KEY = 'kai_uname_cnt';
export const GROUPS_KEY    = 'kai_groups';
export const JOINED_KEY    = 'kai_joined';
const SHOPPING_LEGACY_KEYS = ['kai_shopping_state', 'kai_shop_list', 'kai_shoplist'];
const SHOPPING_LEGACY_CHECKED_KEYS = ['kai_shop_checked', 'kai_shopping_checked'];

/* pomocnik do bezpiecznego parsowania */
const safe = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; }
  catch { return fallback; }
};
/* ── ugotowane przepisy ── */
export const getCooked   = () => safe(COOKED_KEY, []);
export const setCooked   = ids => localStorage.setItem(COOKED_KEY, JSON.stringify(ids));
export const toggleCooked = id => {
  const c = getCooked(); const i = c.indexOf(id);
  const next = i > -1 ? c.filter(x => x !== id) : [...c, id];
  setCooked(next); return next;
};

/* ── profil aplikacji ── */
const PROF_DEFAULT = { avatar: '👨‍🍳', color: '#f59e0b', animation: 'none', bio: '', country: '', pinnedBadges: [] };
export const getProfApp  = () => {
  const raw = safe(PROF_KEY, null);
  if (!raw || typeof raw !== 'object') return { ...PROF_DEFAULT };
  return { ...PROF_DEFAULT, ...raw };
};
export const saveProfApp = p  => localStorage.setItem(PROF_KEY, JSON.stringify(p));

/* ── historia odżywiania ── */
export const getNutHist  = () => safe(NUT_HIST_KEY, []);
export const saveNutHist = h  => localStorage.setItem(NUT_HIST_KEY, JSON.stringify(h));

/* ── cele i dzienne makro ── */
const GOALS_DEFAULT = { cal: 2000, prot: 150, carb: 200, fat: 60 };
export const getGoals  = () => safe(GOALS_KEY, null) || GOALS_DEFAULT;
export const saveGoals = g  => localStorage.setItem(GOALS_KEY, JSON.stringify(g));

export const todayStr = () => new Date().toISOString().slice(0, 10);

export const getDailyNut = () => {
  const d = safe(DAILY_KEY, null);
  if (d?.date === todayStr()) return d;
  return { date: todayStr(), cal: 0, prot: 0, carb: 0, fat: 0 };
};
export const logToDaily = (r, sc) => {
  const d = getDailyNut();
  d.cal  += Math.round((r.calories || 0) * sc);
  d.prot += Math.round((r.protein  || 0) * sc);
  d.carb += Math.round((r.carbs    || 0) * sc);
  d.fat  += Math.round((r.fat      || 0) * sc);
  localStorage.setItem(DAILY_KEY, JSON.stringify(d));
};
export const resetDailyNut = () => {
  const d = { date: todayStr(), cal: 0, prot: 0, carb: 0, fat: 0 };
  localStorage.setItem(DAILY_KEY, JSON.stringify(d));
  return d;
};
export const archiveDayNut = () => {
  const d = getDailyNut();
  if (!d.cal && !d.prot && !d.carb && !d.fat) return;
  const h = getNutHist().filter(x => x.date !== d.date);
  saveNutHist([d, ...h].slice(0, 30));
};

/* ── kolekcje ── */
export const getLocalCols  = () => safe(COLL_KEY, []);
export const saveLocalCols = c  => localStorage.setItem(COLL_KEY, JSON.stringify(c));

/* ── planer ── */
export const getPlan      = () => safe(PLAN_KEY, {});
export const savePlan     = p  => localStorage.setItem(PLAN_KEY, JSON.stringify(p));
export const getPlanDone  = () => safe(PLAN_DONE_KEY, {});
export const savePlanDone = d  => localStorage.setItem(PLAN_DONE_KEY, JSON.stringify(d));
export const getPlanHist  = () => safe(PLAN_HIST_KEY, []);
export const savePlanHist = h  => localStorage.setItem(PLAN_HIST_KEY, JSON.stringify(h));

/* ── shopping list (lista + checked) ── */
const normalizeShoppingState = raw => {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const recipes = Array.isArray(obj.recipes)
    ? obj.recipes.filter(r => r && typeof r === 'object' && r.id != null)
    : Array.isArray(raw)
      ? raw.filter(r => r && typeof r === 'object' && r.id != null)
      : [];
  const checked = obj.checked && typeof obj.checked === 'object' && !Array.isArray(obj.checked) ? obj.checked : {};
  return { recipes, checked };
};

export const getShoppingState = () => {
  const current = normalizeShoppingState(safe(SHOPPING_STATE_KEY, null));
  if (current.recipes.length || Object.keys(current.checked).length) return current;

  // Defensive migration from older keys/shapes.
  for (const key of SHOPPING_LEGACY_KEYS) {
    const legacy = safe(key, null);
    const migrated = normalizeShoppingState(legacy);
    if (!migrated.recipes.length && !Object.keys(migrated.checked).length) continue;
    for (const checkedKey of SHOPPING_LEGACY_CHECKED_KEYS) {
      const legacyChecked = safe(checkedKey, null);
      if (legacyChecked && typeof legacyChecked === 'object' && !Array.isArray(legacyChecked)) {
        migrated.checked = legacyChecked;
        break;
      }
    }
    localStorage.setItem(SHOPPING_STATE_KEY, JSON.stringify(migrated));
    return migrated;
  }

  const onlyChecked = SHOPPING_LEGACY_CHECKED_KEYS.reduce((acc, key) => {
    if (Object.keys(acc).length) return acc;
    const parsed = safe(key, null);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    return acc;
  }, {});
  return { recipes: [], checked: onlyChecked };
};

export const saveShoppingState = s => {
  const normalized = normalizeShoppingState(s);
  localStorage.setItem(SHOPPING_STATE_KEY, JSON.stringify(normalized));
};

/* ── preferencje diety ── */
export const getPrefs  = () => safe(PREF_KEY, null) || { diets: [], allergies: [] };
export const savePrefs = p  => localStorage.setItem(PREF_KEY, JSON.stringify(p));

/* ── ceny składników ── */
export const getPrices  = () => safe(PRICE_KEY, {});
export const savePrices = p  => localStorage.setItem(PRICE_KEY, JSON.stringify(p));

/* ── gamifikacja ── */
const GAM_DEFAULT = { streak: 0, lastCook: null, totalCooked: 0, badges: [] };
export const getGam  = () => safe(GAM_KEY, null) || GAM_DEFAULT;
export const saveGam = g  => localStorage.setItem(GAM_KEY, JSON.stringify(g));

export const updateGamification = () => {
  const g = getGam(); const today = todayStr();
  if (g.lastCook === today) return g;
  const prev = g.lastCook ? new Date(g.lastCook) : null;
  const diff = prev ? Math.floor((new Date(today) - prev) / 86400000) : 999;
  const newStreak = diff === 1 ? g.streak + 1 : 1;
  const newG = { ...g, streak: newStreak, lastCook: today, totalCooked: (g.totalCooked || 0) + 1 };
  const newBadges = BADGES.filter(b => b.cond(newG) && !(g.badges || []).includes(b.id)).map(b => b.id);
  newG.badges = [...(g.badges || []), ...newBadges];
  saveGam(newG); return newG;
};

/* ── sklep z perkami ── */
export const getShop  = () => safe(SHOP_KEY, {});
export const saveShop = s  => localStorage.setItem(SHOP_KEY, JSON.stringify(s));
export const hasPerk  = id => (getShop()[id] || 0) > 0;
export const buyPerk  = (id, count = 1) => { const s = getShop(); s[id] = (s[id] || 0) + count; saveShop(s); };

export const getBadgeSlots = tier => {
  const base  = { free: 1, newsletter: 1, basic: 2, premium: 2, pro: 3 }[tier] || 1;
  const s     = getShop();
  const extra = (s['badge_slot2'] > 0 && base < 2 ? 1 : 0)
              + (s['badge_slot3'] > 0 && base < 3 && tier === 'premium' ? 1 : 0);
  return Math.min(3, base + extra);
};

/* ── czat globalny ── */
export const getGlobalChat  = () => safe(GLOBAL_CHAT_KEY, []);
export const saveGlobalChat = c  => localStorage.setItem(GLOBAL_CHAT_KEY, JSON.stringify(c));

/* ── wiadomości prywatne ── */
export const getDMs  = () => safe(DM_KEY, {});
export const saveDMs = d  => localStorage.setItem(DM_KEY, JSON.stringify(d));

/* ── zablokowani użytkownicy ── */
export const getBlocked  = () => safe(BLOCKED_KEY, []);
export const saveBlocked = b  => localStorage.setItem(BLOCKED_KEY, JSON.stringify(b));

/* ── PW: znaczniki przeczytania per peer ── */
export const getDMReadMap = userId => {
  try {
    return JSON.parse(localStorage.getItem(`${DM_READ_KEY}:${userId}`) || '{}');
  } catch {
    return {};
  }
};
export const saveDMReadMap = (userId, map) => {
  if (!userId) return;
  localStorage.setItem(`${DM_READ_KEY}:${userId}`, JSON.stringify(map || {}));
};

/* ── zgłoszenia ── */
export const getReports  = () => safe(REPORTS_KEY, []);
export const saveReports = r  => localStorage.setItem(REPORTS_KEY, JSON.stringify(r));

/* ── onboarding ── */
export const getOnboarded = () => localStorage.getItem(ONBOARD_KEY) === '1';
export const setOnboarded = () => localStorage.setItem(ONBOARD_KEY, '1');

/* ── motyw aplikacji ── */
import { THEME_PALETTES } from './app/themeConfig.js';
export const getAppTheme = () => {
  const t = localStorage.getItem(APP_THEME_KEY) || 'dark';
  return THEME_PALETTES[t] ? t : 'dark';
};
export const setAppTheme = t => localStorage.setItem(APP_THEME_KEY, t);

/* ── zmiana nazwy użytkownika ── */
export const getUnameCnt  = () => { try { return parseInt(localStorage.getItem(UNAME_CNT_KEY) || '0', 10); } catch { return 0; } };
export const saveUnameCnt = n  => localStorage.setItem(UNAME_CNT_KEY, String(n));

/* ── grupy ── */
const GROUPS_DEFAULT = [
  { id: 'pizza',   icon: '🍕', name: 'Miłośnicy pizzy',    desc: 'Wszystko o pizzy!',   type: 'public', members: ['demo'], createdBy: 'system', ts: 0 },
  { id: 'asian',   icon: '🍣', name: 'Kuchnia azjatycka',  desc: 'Azjatyckie smaki',    type: 'public', members: [], createdBy: 'system', ts: 0 },
  { id: 'grill',   icon: '🥩', name: 'Grill Masters',      desc: 'BBQ i grillowanie',   type: 'public', members: [], createdBy: 'system', ts: 0 },
  { id: 'healthy', icon: '🥗', name: 'Zdrowe gotowanie',   desc: 'Zdrowe przepisy',     type: 'public', members: [], createdBy: 'system', ts: 0 },
  { id: 'sweets',  icon: '🍰', name: 'Słodkości',          desc: 'Desery i wypieki',    type: 'public', members: [], createdBy: 'system', ts: 0 },
];
export const getGroups  = () => safe(GROUPS_KEY, null) || GROUPS_DEFAULT;
export const saveGroups = g  => localStorage.setItem(GROUPS_KEY, JSON.stringify(g));
export const getJoined  = () => safe(JOINED_KEY, []);
export const saveJoined = j  => localStorage.setItem(JOINED_KEY, JSON.stringify(j));

/* ── bitwy ── */
import { BATTLE_KEY, BATTLE_SUBS_KEY } from './constants.js';
export const getBattle     = () => safe(BATTLE_KEY, null);
export const saveBattle    = b  => localStorage.setItem(BATTLE_KEY, JSON.stringify(b));
export const getBattleSubs = () => safe(BATTLE_SUBS_KEY, []);
export const saveBattleSubs = s => localStorage.setItem(BATTLE_SUBS_KEY, JSON.stringify(s));
