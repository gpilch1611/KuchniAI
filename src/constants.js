/* ── STAŁE KONFIGURACYJNE ─────────────────────────────────────── */

// maks. długość opisu dla AI
export const MC = 300;

export const TIERS = {
  free:       { label: 'Free',       aiDay: 1,   favLim: 5,    ads: true,  hourly: false, family: false, planner: false, color: '#5a5248',  groupMax: 0 },
  newsletter: { label: 'Newsletter', aiDay: 2,   favLim: 10,   ads: true,  hourly: false, family: false, planner: true,  color: '#60a5fa',  groupMax: 10 },
  basic:      { label: 'Basic',      aiDay: 5,   favLim: 25,   ads: false, hourly: true,  family: false, planner: true,  color: '#4ade80',  groupMax: 50 },
  premium:    { label: 'Premium',    aiDay: 12,  favLim: 9999, ads: false, hourly: false, family: false, planner: true,  color: '#f59e0b',  groupMax: 500 },
  pro:        { label: 'PRO ⭐',      aiDay: 25,  favLim: 9999, ads: false, hourly: false, family: false, planner: true,  color: '#a78bfa',  groupMax: 9999 },
  family:     { label: 'Family',     aiDay: 25,  favLim: 9999, ads: false, hourly: false, family: true,  planner: true,  color: '#c084fc',  groupMax: 9999 },
};

// czcionki
export const FT = "'Playfair Display',Georgia,serif";
export const FB = "'DM Sans',system-ui,sans-serif";

// UI/UX foundations (mobile-first)
export const BREAKPOINTS = {
  xs: 0,
  sm: 480,
  md: 768,
  lg: 1024,
  xl: 1366,
};

export const LAYOUT = {
  navMobileHeight: 58,
  navDesktopHeight: 42,
  headerHeight: 56,
  touchTargetMin: 44,
  contentMaxWidth: 1280,
  /** Above floating chat (1200) & mobile bottom nav (~2600); below newsletter toast (4200). */
  profileOverlayZ: 3500,
};

export const SPACING = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
};

export const TYPO = {
  xs: 12,
  sm: 13,
  md: 14,
  lg: 16,
  xl: 18,
};

export const BUTTON_PRESETS = {
  normal: { fontSize: 12, fontWeight: 600, padding: '7px 10px' },
  compact: { fontSize: 11, fontWeight: 600, padding: '6px 8px' },
};

// emoji dla typów mięsa
export const ME = { chicken: '🍗', beef: '🥩', pork: '🐷', fish: '🐟', shrimp: '🍤', eggs: '🥚', tofu: '🫘', other: '🍽️' };

// jednostki miary
export const UN    = ['g', 'kg', 'ml', 'l', 'szt', 'łyżka', 'łyżeczka', 'szklanka', 'garść'];
export const UN_EN = ['g', 'kg', 'ml', 'l', 'pcs', 'tablespoon', 'teaspoon', 'cup', 'handful'];

export const unitLabel = (u, lang) => {
  const i = UN.indexOf(u);
  return lang === 'en' && i >= 0 ? UN_EN[i] : u;
};

// odznaki gamifikacji
export const BADGES = [
  { id: 'first',   icon: '🍳', name: 'Pierwszy krok', desc: 'Ugotuj 1 przepis',     cond: g => g.totalCooked >= 1 },
  { id: 'five',    icon: '⭐', name: 'Kucharz',        desc: 'Ugotuj 5 przepisów',   cond: g => g.totalCooked >= 5 },
  { id: 'ten',     icon: '🌟', name: 'Szef kuchni',    desc: '10 ugotowanych',        cond: g => g.totalCooked >= 10 },
  { id: 'twenty',  icon: '👨‍🍳', name: 'Kuchmistrz',    desc: '20 ugotowanych',        cond: g => g.totalCooked >= 20 },
  { id: 'streak3', icon: '🔥', name: 'Seria 3 dni',    desc: '3 dni z rzędu',         cond: g => g.streak >= 3 },
  { id: 'streak7', icon: '💥', name: 'Seria 7 dni',    desc: 'Tydzień gotowania',     cond: g => g.streak >= 7 },
  { id: 'streak30',icon: '🏆', name: 'Mistrz serii',   desc: '30 dni z rzędu',        cond: g => g.streak >= 30 },
];

/** Odznaki odblokowywane przez perki sklepu (profil / pinned badges). */
export const PERK_BADGES = [
  { id: 'perk_chef_pro', icon: '🍴', name: 'Chef Pro', source: 'perk', unlockKey: 'chef_pro' },
  { id: 'perk_foodie', icon: '🌮', name: 'Foodie', source: 'perk', unlockKey: 'foodie' },
];

// perki do kupienia w sklepie (ceny PLN — cel: przystępnie; pakiety ~10% taniej niż suma pojedynczo)
export const PERKS = [
  { id: 'av_chef2',       cat: 'avatar', name: 'Chef Royale 👨‍🍳',    desc: 'Ekskluzywny awatar szefa',        price: 2,  icon: '👨‍🍳', effect: 'avatar',       value: '👨‍🍳', limit: null },
  { id: 'av_ramen',       cat: 'avatar', name: 'Ramen Master 🍜',    desc: 'Mistrz ramenu',                   price: 2,  icon: '🍜', effect: 'avatar',       value: '🍜', limit: null },
  { id: 'av_star',        cat: 'avatar', name: 'Star Cook ⭐',        desc: 'Gwiazda gotowania',               price: 3,  icon: '⭐', effect: 'avatar',       value: '⭐', limit: null },
  { id: 'av_fire',        cat: 'avatar', name: 'Fire Chef 🔥',        desc: 'Ogień w kuchni',                  price: 3,  icon: '🔥', effect: 'avatar',       value: '🔥', limit: null },
  { id: 'av_crown',       cat: 'avatar', name: 'Crown Chef 👑',       desc: 'Król kuchni – limitowany',        price: 6,  icon: '👑', effect: 'avatar',       value: '👑', limit: null, rarity: 'legendary' },
  { id: 'nick_gold',      cat: 'nick',   name: 'Złoty nick ✨',       desc: 'Kolor złoty z shimmerem',         price: 3,  icon: '✨', effect: 'nick_color',   value: '#FFD700', limit: null },
  { id: 'nick_neon',      cat: 'nick',   name: 'Neonowy nick 💚',     desc: 'Zielony neon',                    price: 3,  icon: '💚', effect: 'nick_color',   value: '#39FF14', limit: null },
  { id: 'nick_galaxy',    cat: 'nick',   name: 'Galaxy 🌌',           desc: 'Animacja galaktyczna',            price: 5,  icon: '🌌', effect: 'nick_anim',    value: 'galaxy', limit: null },
  { id: 'nick_fire_anim', cat: 'nick',   name: 'Fire Anim 🔥',        desc: 'Animacja płomieni',               price: 5,  icon: '🔥', effect: 'nick_anim',    value: 'fire', limit: null },
  { id: 'th_autumn',      cat: 'theme',  name: 'Jesień 🍂',           desc: 'Ciepłe, jesienne kolory',         price: 4,  icon: '🍂', effect: 'theme',        value: 'autumn', limit: null },
  { id: 'th_winter',      cat: 'theme',  name: 'Zima ❄️',             desc: 'Chłodny, zimowy klimat',          price: 4,  icon: '❄️', effect: 'theme',        value: 'winter', limit: null },
  { id: 'th_italian',     cat: 'theme',  name: 'Kuchnia włoska 🍕',   desc: 'Czerwień i zieleń Italii',        price: 4,  icon: '🍕', effect: 'theme',        value: 'italian', limit: null },
  { id: 'th_street',      cat: 'theme',  name: 'Street Food 🌮',      desc: 'Uliczny, energetyczny styl',      price: 4,  icon: '🌮', effect: 'theme',        value: 'street', limit: null },
  { id: 'th_finedining',  cat: 'theme',  name: 'Fine Dining 🍷',      desc: 'Elegancja czerni i złota',        price: 7,  icon: '🍷', effect: 'theme',        value: 'finedining', limit: null, rarity: 'legendary' },
  { id: 'th_asian',       cat: 'theme',  name: 'Azjatycka 🍜',        desc: 'Neonowy azjatycki klimat',        price: 4,  icon: '🍜', effect: 'theme',        value: 'asian', limit: null },
  { id: 'th_desserts',    cat: 'theme',  name: 'Desery 🍰',           desc: 'Słodki różowy motyw',             price: 4,  icon: '🍰', effect: 'theme',        value: 'desserts', limit: null },
  { id: 'th_grill',       cat: 'theme',  name: 'Grill 🔥',            desc: 'Ogień i dym na czarnym',          price: 4,  icon: '🔥', effect: 'theme',        value: 'grill', limit: null },
  { id: 'th_mist',        cat: 'theme',  name: 'Mgła poranna 🌫️',    desc: 'Delikatny, jasny mglisty gradient', price: 4, icon: '🌫️', effect: 'theme',        value: 'mist', limit: null },
  { id: 'app_twilight',   cat: 'app_theme', name: 'Królewski fiolet (motyw apki) 💜', desc: 'Głębsza lawenda, wyraźne obramowania', price: 5, icon: '💜', effect: 'app_theme', value: 'twilight', limit: null, rarity: 'epic' },
  { id: 'app_dawn',       cat: 'app_theme', name: 'Aksamitny róż (motyw apki) 🌸',   desc: 'Cieplejszy róż z mocniejszym kontrastem', price: 5, icon: '🌸', effect: 'app_theme', value: 'dawn', limit: null, rarity: 'epic' },
  { id: 'app_heritage',   cat: 'app_theme', name: 'Dziedzictwo dębu (motyw apki) 🪵', desc: 'Ciepły beż i złociste akcenty', price: 5, icon: '🪵', effect: 'app_theme', value: 'heritage', limit: null, rarity: 'epic' },
  { id: 'app_aurora',     cat: 'app_theme', name: 'Zorza morska (motyw apki) 🌊',   desc: 'Chłodny turkus i świeże tło', price: 5, icon: '🌊', effect: 'app_theme', value: 'aurora', limit: null, rarity: 'epic' },
  { id: 'app_graphite',   cat: 'app_theme', name: 'Mgła grafitu (motyw apki) ⬛',   desc: 'Chłodny szary metaliczny styl', price: 5, icon: '⬛', effect: 'app_theme', value: 'graphite', limit: null, rarity: 'epic' },
  { id: 'badge_chef',     cat: 'badge',  name: 'Badge: Chef Pro 🍴',  desc: 'Ekskluzywny badge kucharza',      price: 4,  icon: '🍴', effect: 'badge_unlock', value: 'chef_pro', limit: null },
  { id: 'badge_foodie',   cat: 'badge',  name: 'Badge: Foodie 🌮',    desc: 'Badge smakosza',                  price: 3,  icon: '🌮', effect: 'badge_unlock', value: 'foodie', limit: null },
  { id: 'frame_gold',       cat: 'profile', name: 'Ramka Złota 🟨',       desc: 'Elegancka złota ramka profilu',    price: 5,  icon: '🟨', effect: 'profile_frame', value: 'gold', limit: null, rarity: 'epic' },
  { id: 'frame_ember',      cat: 'profile', name: 'Ramka Ember 🔥',       desc: 'Płonąca ramka profilu',            price: 6,  icon: '🔥', effect: 'profile_frame', value: 'ember', limit: null, rarity: 'legendary' },
  { id: 'frame_obsidian',   cat: 'profile', name: 'Ramka Obsidian 🌑',    desc: 'Głęboka szklana czerń',          price: 6,  icon: '🌑', effect: 'profile_frame', value: 'obsidian', limit: null, rarity: 'epic' },
  { id: 'frame_sapphire',   cat: 'profile', name: 'Ramka Szafir 💎',      desc: 'Niebieski połysk klejnotu',      price: 6,  icon: '💎', effect: 'profile_frame', value: 'sapphire', limit: null, rarity: 'epic' },
  { id: 'frame_holo',       cat: 'profile', name: 'Ramka Holo 🌈',        desc: 'Tęczowy holograficzny obręcz',   price: 7,  icon: '🌈', effect: 'profile_frame', value: 'holo', limit: null, rarity: 'legendary' },
  { id: 'frame_rose_deluxe', cat: 'profile', name: 'Ramka Rose Deluxe 🌸', desc: 'Miękki róż z subtelną poświatą', price: 5,  icon: '🌸', effect: 'profile_frame', value: 'rose_deluxe', limit: null, rarity: 'epic' },
  { id: 'accent_crimson', cat: 'profile',name: 'Akcent Crimson ❤️',   desc: 'Karmazynowe akcenty interfejsu',  price: 4,  icon: '❤️', effect: 'profile_accent', value: 'crimson', limit: null, rarity: 'rare' },
  { id: 'accent_arcane',  cat: 'profile',name: 'Akcent Arcane ✨',    desc: 'Magiczne akcenty premium',        price: 5,  icon: '✨', effect: 'profile_accent', value: 'arcane', limit: null, rarity: 'epic' },
  { id: 'showcase_plus',  cat: 'profile',name: 'Showcase+ ⭐',        desc: 'Odblokuj +2 sloty showcase',      price: 6,  icon: '⭐', effect: 'showcase_slots', value: 2, limit: null, rarity: 'legendary' },
  { id: 'emblem_season',  cat: 'profile',name: 'Season Emblem 🍃',    desc: 'Sezonowy emblemat przy nicku',    price: 4,  icon: '🍃', effect: 'emblem_unlock', value: 'season', limit: null, rarity: 'rare' },
];

/** Suma cen pojedynczych perków (PLN). */
export const getPerkPriceSum = (perkIds) =>
  perkIds.reduce((sum, id) => sum + (PERKS.find((p) => p.id === id)?.price ?? 0), 0);

/** Oszczędność pakietu vs suma detaliczna (PLN). */
export const getPackageSavingsPln = (pkg) => Math.max(0, getPerkPriceSum(pkg.perks) - pkg.price);

// Tematyczne pakiety — cena ~10% niżej niż suma perków (getPerkPriceSum).
export const PERK_PACKAGES = [
  {
    id: 'pkg_zloty_kucharz',
    name: 'Złoty Kucharz 👑',
    price: 12,
    icon: '👑',
    desc: 'Crown Chef + złoty nick + badge Chef Pro',
    perks: ['av_crown', 'nick_gold', 'badge_chef'],
  },
  {
    id: 'pkg_neonowy_street',
    name: 'Neonowy Street 💚',
    price: 9,
    icon: '🌮',
    desc: 'Fire Chef + neonowy nick + motyw Street Food',
    perks: ['av_fire', 'nick_neon', 'th_street'],
  },
  {
    id: 'pkg_gwiezdny_kucharz',
    name: 'Gwiezdny Kucharz 🌌',
    price: 11,
    icon: '⭐',
    desc: 'Star Cook + Galaxy + motyw Azjatycka',
    perks: ['av_star', 'nick_galaxy', 'th_asian'],
  },
  {
    id: 'pkg_jesienny_ramen',
    name: 'Jesienny Ramen 🍜',
    price: 8,
    icon: '🍂',
    desc: 'Ramen Master + Jesień + badge Foodie',
    perks: ['av_ramen', 'th_autumn', 'badge_foodie'],
  },
  {
    id: 'pkg_ogien_i_dym',
    name: 'Ogień i Dym 🔥',
    price: 10,
    icon: '🔥',
    desc: 'Chef Royale + Fire Anim + motyw Grill',
    perks: ['av_chef2', 'nick_fire_anim', 'th_grill'],
  },
];

// ligi społecznościowe
export const LEAGUES = [
  { id: 'diamond',  icon: '💎', name: { pl: 'Diament', en: 'Diamond' },  color: '#00d4ff', min: 100 },
  { id: 'platinum', icon: '🔮', name: { pl: 'Platyna', en: 'Platinum' }, color: '#a78bfa', min: 50 },
  { id: 'gold',     icon: '🏆', name: { pl: 'Złoto',   en: 'Gold' },     color: '#f59e0b', min: 20 },
  { id: 'silver',   icon: '🥈', name: { pl: 'Srebro',  en: 'Silver' },   color: '#C0C0C0', min: 5 },
  { id: 'bronze',   icon: '🥉', name: { pl: 'Brąz',    en: 'Bronze' },   color: '#cd7f32', min: 0 },
];

export const getLeague = totalLikes =>
  LEAGUES.find(l => totalLikes >= l.min) || LEAGUES[LEAGUES.length - 1];

// opcje personalizacji profilu
export const PROF_AVATAR_OPTIONS = [
  '👨‍🍳','👩‍🍳','🧑‍🍳','🍳','🥗','🍕','🍜','🍱','🥩','🥞','🥪','🥘','🫕','🍲','🧆','🥧','🍰','🧁','🍩','🎂',
];

export const PROF_COLORS = [
  '#f59e0b','#4ade80','#60a5fa','#a78bfa','#f87171','#fb923c','#34d399','#e879f9','#ffffff','#facc15',
];

export const PROF_ANIM_STYLE = {
  none:    {},
  glow:    { textShadow: '0 0 8px currentColor' },
  rainbow: { animation: 'rainbow 3s linear infinite' },
  pulse:   { animation: 'pulse 1.5s ease-in-out infinite' },
  fire:    { animation: 'fireNick 0.4s ease-in-out infinite alternate', display: 'inline-block' },
  galaxy:  { animation: 'galaxyNick 2.5s linear infinite', display: 'inline-block' },
};

// tła strony profilu
export const PROF_PAGE_THEMES = {
  none:       { name: 'Brak',              icon: '⬛', bg: null, free: true, decor: [] },
  aurora:     { name: 'Aurora',            icon: '🌌', bg: 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)', free: false, tier: 'basic',
    decor: [{ e:'✨',t:'8%',l:'6%',fs:20,op:0.7,ro:10 },{ e:'💫',t:'20%',r:'9%',fs:28,op:0.6,ro:-15 },{ e:'🌟',t:'60%',l:'3%',fs:16,op:0.5,ro:20 },{ e:'⭐',t:'70%',r:'4%',fs:22,op:0.6,ro:-5 },{ e:'🌌',t:'40%',l:'85%',fs:26,op:0.4,ro:0 }] },
  sunset:     { name: 'Zachód słońca',     icon: '🌇', bg: 'linear-gradient(135deg,#c0392b,#e67e22,#f39c12)', free: false, tier: 'basic',
    decor: [{ e:'🌇',t:'5%',l:'7%',fs:28,op:0.55,ro:0 },{ e:'🌅',t:'55%',r:'5%',fs:24,op:0.5,ro:0 },{ e:'🌤️',t:'15%',r:'12%',fs:22,op:0.45,ro:-8 },{ e:'☁️',t:'65%',l:'6%',fs:18,op:0.4,ro:5 },{ e:'✨',t:'35%',r:'8%',fs:14,op:0.6,ro:15 }] },
  ocean:      { name: 'Ocean',             icon: '🌊', bg: 'linear-gradient(160deg,#0d47a1,#1565c0,#0077b6)', free: false, tier: 'basic',
    decor: [{ e:'🌊',t:'10%',l:'5%',fs:26,op:0.55,ro:-10 },{ e:'🐚',t:'60%',r:'6%',fs:20,op:0.6,ro:15 },{ e:'🐠',t:'25%',r:'9%',fs:18,op:0.5,ro:-5 },{ e:'🌊',t:'70%',l:'4%',fs:22,op:0.4,ro:8 },{ e:'⚓',t:'40%',l:'88%',fs:16,op:0.45,ro:-12 }] },
  forest:     { name: 'Las',               icon: '🌲', bg: 'linear-gradient(135deg,#0a3d0a,#1a5e1a,#2d7a2d)', free: false, tier: 'basic',
    decor: [{ e:'🌲',t:'5%',l:'4%',fs:32,op:0.55,ro:-5 },{ e:'🌿',t:'55%',r:'5%',fs:22,op:0.6,ro:10 },{ e:'🍄',t:'65%',l:'6%',fs:18,op:0.55,ro:-8 },{ e:'🦋',t:'20%',r:'8%',fs:20,op:0.5,ro:15 },{ e:'🌱',t:'40%',l:'88%',fs:16,op:0.5,ro:0 }] },
  autumn:     { name: 'Jesień',            icon: '🍂', bg: 'linear-gradient(135deg,#7B2D00,#C0550A,#D4840A)', free: false, tier: 'basic',
    decor: [{ e:'🍂',t:'6%',l:'5%',fs:28,op:0.75,ro:-20 },{ e:'🍁',t:'12%',r:'7%',fs:24,op:0.7,ro:25 },{ e:'🍂',t:'55%',l:'3%',fs:20,op:0.6,ro:10 },{ e:'🌾',t:'62%',r:'5%',fs:22,op:0.65,ro:-12 },{ e:'🍁',t:'30%',l:'88%',fs:18,op:0.55,ro:35 },{ e:'🍂',t:'75%',l:'60%',fs:16,op:0.5,ro:-5 }] },
  winter:     { name: 'Zima',              icon: '❄️', bg: 'linear-gradient(135deg,#0d1b2a,#1b2838,#0f3460)', free: false, tier: 'premium',
    decor: [{ e:'❄️',t:'8%',l:'6%',fs:26,op:0.7,ro:0 },{ e:'❄️',t:'15%',r:'8%',fs:20,op:0.65,ro:45 },{ e:'⛄',t:'58%',r:'6%',fs:24,op:0.6,ro:0 },{ e:'❄️',t:'65%',l:'5%',fs:18,op:0.55,ro:-30 },{ e:'🌨️',t:'35%',l:'87%',fs:22,op:0.5,ro:15 },{ e:'❄️',t:'45%',l:'45%',fs:14,op:0.45,ro:60 }] },
  candy:      { name: 'Cukierki',          icon: '🍬', bg: 'linear-gradient(135deg,#c2185b,#e91e8c,#ad1457)', free: false, tier: 'premium',
    decor: [{ e:'🍬',t:'7%',l:'5%',fs:26,op:0.7,ro:-15 },{ e:'🍭',t:'18%',r:'7%',fs:24,op:0.65,ro:20 },{ e:'🍩',t:'58%',r:'5%',fs:22,op:0.6,ro:0 },{ e:'🍫',t:'65%',l:'4%',fs:20,op:0.55,ro:10 },{ e:'✨',t:'35%',l:'88%',fs:16,op:0.65,ro:0 }] },
  gold:       { name: 'Złoto',             icon: '✨', bg: 'linear-gradient(135deg,#b8860b,#daa520,#ffd700)', free: false, tier: 'pro',
    decor: [{ e:'✨',t:'8%',l:'6%',fs:22,op:0.8,ro:0 },{ e:'💛',t:'20%',r:'8%',fs:20,op:0.7,ro:-10 },{ e:'🏆',t:'58%',r:'5%',fs:26,op:0.65,ro:0 },{ e:'⭐',t:'65%',l:'4%',fs:18,op:0.7,ro:15 },{ e:'💫',t:'35%',l:'88%',fs:20,op:0.6,ro:-20 }] },
  grill:      { name: 'Grill 🔥',          icon: '🔥', bg: 'linear-gradient(135deg,#1a0800,#3d1100,#5c2000)', free: false, tier: 'basic',
    decor: [{ e:'🔥',t:'6%',l:'5%',fs:30,op:0.75,ro:-10 },{ e:'🥩',t:'18%',r:'7%',fs:26,op:0.65,ro:15 },{ e:'🍖',t:'55%',r:'5%',fs:24,op:0.6,ro:-8 },{ e:'🔥',t:'65%',l:'3%',fs:22,op:0.7,ro:5 },{ e:'🌭',t:'35%',l:'87%',fs:18,op:0.55,ro:-20 },{ e:'💨',t:'75%',l:'55%',fs:16,op:0.4,ro:0 }] },
  italian:    { name: 'Kuchnia włoska 🍕', icon: '🍕', bg: 'linear-gradient(135deg,#8B0000,#a31515,#006400)', free: false, tier: 'basic',
    decor: [{ e:'🍕',t:'6%',l:'5%',fs:28,op:0.7,ro:-10 },{ e:'🍝',t:'18%',r:'7%',fs:24,op:0.65,ro:15 },{ e:'🫙',t:'58%',r:'5%',fs:22,op:0.6,ro:-8 },{ e:'🧄',t:'65%',l:'3%',fs:20,op:0.6,ro:0 },{ e:'🍷',t:'35%',l:'87%',fs:22,op:0.55,ro:-12 }] },
  street:     { name: 'Street Food 🌮',    icon: '🌮', bg: 'linear-gradient(135deg,#0a0a06,#1a1a0f,#252510)', free: false, tier: 'basic',
    decor: [{ e:'🌮',t:'7%',l:'5%',fs:28,op:0.7,ro:-15 },{ e:'🌯',t:'20%',r:'7%',fs:24,op:0.65,ro:20 },{ e:'🍟',t:'58%',r:'5%',fs:22,op:0.6,ro:-8 },{ e:'🌭',t:'65%',l:'3%',fs:20,op:0.6,ro:5 },{ e:'🥤',t:'35%',l:'87%',fs:20,op:0.55,ro:-10 }] },
  finedining: { name: 'Fine Dining 🍷',    icon: '🍷', bg: 'linear-gradient(135deg,#050505,#111111,#1a1a00)', free: false, tier: 'premium',
    decor: [{ e:'🍷',t:'7%',l:'5%',fs:26,op:0.7,ro:-10 },{ e:'🕯️',t:'18%',r:'7%',fs:24,op:0.65,ro:0 },{ e:'🌹',t:'58%',r:'5%',fs:22,op:0.6,ro:-8 },{ e:'🥂',t:'65%',l:'3%',fs:20,op:0.65,ro:15 },{ e:'✨',t:'35%',l:'87%',fs:18,op:0.6,ro:0 }] },
  asian:      { name: 'Azjatycka 🍜',      icon: '🍜', bg: 'linear-gradient(135deg,#08080f,#10101f,#16162a)', free: false, tier: 'basic',
    decor: [{ e:'🏮',t:'7%',l:'5%',fs:26,op:0.7,ro:-5 },{ e:'🍜',t:'18%',r:'7%',fs:24,op:0.65,ro:10 },{ e:'🎋',t:'58%',r:'5%',fs:22,op:0.6,ro:-15 },{ e:'🥢',t:'65%',l:'3%',fs:20,op:0.6,ro:30 },{ e:'🌸',t:'35%',l:'87%',fs:20,op:0.55,ro:0 }] },
  desserts:   { name: 'Desery 🍰',         icon: '🍰', bg: 'linear-gradient(135deg,#4a0020,#6d0030,#8c0040)', free: false, tier: 'basic',
    decor: [{ e:'🍰',t:'6%',l:'5%',fs:28,op:0.7,ro:-10 },{ e:'🧁',t:'18%',r:'7%',fs:26,op:0.65,ro:15 },{ e:'🍩',t:'58%',r:'5%',fs:24,op:0.6,ro:-8 },{ e:'🍫',t:'65%',l:'3%',fs:22,op:0.6,ro:5 },{ e:'🍒',t:'35%',l:'87%',fs:18,op:0.55,ro:-20 }] },
};

// flagi krajów
export const COUNTRY_FLAGS = [
  { c: '🇵🇱', n: 'Polska' },    { c: '🇩🇪', n: 'Niemcy' },   { c: '🇬🇧', n: 'UK' },
  { c: '🇺🇸', n: 'USA' },       { c: '🇫🇷', n: 'Francja' },  { c: '🇮🇹', n: 'Włochy' },
  { c: '🇪🇸', n: 'Hiszpania' }, { c: '🇯🇵', n: 'Japonia' },  { c: '🇰🇷', n: 'Korea' },
  { c: '🇨🇳', n: 'Chiny' },     { c: '🇧🇷', n: 'Brazylia' }, { c: '🇨🇦', n: 'Kanada' },
  { c: '🇦🇺', n: 'Australia' }, { c: '🇳🇱', n: 'Holandia' }, { c: '🇸🇪', n: 'Szwecja' },
  { c: '🇳🇴', n: 'Norwegia' },  { c: '🇩🇰', n: 'Dania' },    { c: '🇨🇿', n: 'Czechy' },
  { c: '🇸🇰', n: 'Słowacja' },  { c: '🇺🇦', n: 'Ukraina' },  { c: '🇹🇷', n: 'Turcja' },
  { c: '🇷🇺', n: 'Rosja' },     { c: '🇲🇽', n: 'Meksyk' },   { c: '🇦🇷', n: 'Argentyna' },
  { c: '🇮🇳', n: 'Indie' },     { c: '🇹🇭', n: 'Tajlandia' },{ c: '🇻🇳', n: 'Wietnam' },
  { c: '🌍', n: 'Inna' },
];

// klucze localStorage
export const BATTLE_KEY     = 'kai_battle';
export const BATTLE_SUBS_KEY = 'kai_battle_subs';
