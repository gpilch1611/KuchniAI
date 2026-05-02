/* ── NARZĘDZIA POMOCNICZE ─────────────────────────────────────── */
import { UN, UN_EN, TIERS } from "./constants.js";
import { getAiUsage, recordAdReward } from "./lib/api.js";
import { todayStr } from "./storage.js";

/* unikalny id */
export const gId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

/* średnia ocena przepisu */
export const avgR = (r) => {
  const v = Object.values(r || {});
  return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null;
};

/* przelicznik jednostek (metryczne ↔ imperialne) */
export const cvt = (amount, unit, imp, lang) => {
  if (imp) {
    const u = (unit || "").toLowerCase();
    if (u === "g") return { a: (amount * 0.03527).toFixed(1), u: "oz" };
    if (u === "kg") return { a: (amount * 2.205).toFixed(2), u: "lb" };
    if (u === "ml") return { a: (amount * 0.03381).toFixed(1), u: "fl oz" };
    if (u === "l") return { a: (amount * 4.227).toFixed(2), u: "cups" };
    return { a: amount, u: unit };
  }
  return { a: amount, u: lang === "en" ? unitLabel(unit, "en") : unit };
};

export const unitLabel = (u, lang) => {
  const i = UN.indexOf(u);
  return lang === "en" && i >= 0 ? UN_EN[i] : u;
};

/* formatowanie czasu w ms → "1m 30s" */
export const fmtC = (ms) => {
  const s = Math.ceil(ms / 1000),
    m = Math.floor(s / 60);
  return m ? `${m}m ${s % 60}s` : `${s}s`;
};

/* kompresja zdjęcia do base64 */
export const cmp = (f) =>
  new Promise((res) => {
    const fr = new FileReader();
    fr.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const M = 480;
        let w = img.width,
          h = img.height;
        if (w > h && w > M) {
          h = Math.round((h * M) / w);
          w = M;
        } else if (h > M) {
          w = Math.round((w * M) / h);
          h = M;
        }
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        cv.getContext("2d").drawImage(img, 0, 0, w, h);
        res(cv.toDataURL("image/jpeg", 0.72));
      };
      img.src = e.target.result;
    };
    fr.readAsDataURL(f);
  });

/* drukowanie przepisu */
export const printRecipe = (r) => {
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(
    `<!DOCTYPE html><html><head><title>${r.title}</title><meta charset="utf-8"><style>body{font-family:Georgia,serif;max-width:680px;margin:40px auto;color:#1c1917;line-height:1.6;padding:0 20px}h1{font-size:26px;margin-bottom:4px;color:#1c1917}h2{font-size:17px;color:#d97706;margin-top:24px;border-bottom:1px solid #e5e0d5;padding-bottom:4px}.meta{color:#777;font-size:13px;margin-bottom:14px}.mac{display:inline-block;background:#fdf6e7;border:1px solid #f0e0b0;padding:3px 10px;border-radius:16px;margin:2px;font-size:12px}li{margin-bottom:6px;font-size:14px}.foot{margin-top:40px;font-size:11px;color:#aaa;border-top:1px solid #eee;padding-top:10px}@media print{.np{display:none}}</style></head><body><button class="np" onclick="window.print()" style="background:#d97706;color:#fff;border:none;padding:7px 18px;border-radius:6px;cursor:pointer;margin-bottom:20px;font-size:13px">🖨️ Drukuj / Zapisz PDF</button><h1>${r.title}</h1>${r.titleEN ? `<div style="color:#999;font-style:italic;font-size:13px;margin-bottom:6px">${r.titleEN}</div>` : ""}<div class="meta">⏱ ${r.timeMinutes} min &nbsp;|&nbsp; 🍽 ${r.portions} porcji${r.authorName ? ` &nbsp;|&nbsp; 👤 ${r.authorName}` : ""}</div>${r.calories ? `<div style="margin-bottom:14px"><span class="mac">🔥 ${r.calories} kcal</span>${r.protein ? `<span class="mac">💪 ${r.protein}g białko</span>` : ""}${r.carbs ? `<span class="mac">🌾 ${r.carbs}g węgle</span>` : ""}${r.fat ? `<span class="mac">🥑 ${r.fat}g tłuszcze</span>` : ""}${r.tags?.length ? `<span class="mac">${r.tags.join(" ")}</span>` : ""}</div>` : ""}<h2>Składniki</h2><ul>${(r.ingredients || []).map((ig) => `<li><strong>${ig.amount}${ig.unit}</strong> ${ig.name}</li>`).join("")}</ul>${
      (r.steps || []).filter((s) => s.trim()).length
        ? `<h2>Przygotowanie</h2><ol>${r.steps
            .filter((s) => s.trim())
            .map((s) => `<li>${s}</li>`)
            .join("")}</ol>`
        : ""
    }<div class="foot">Wygenerowano przez KuchniAI</div></body></html>`
  );
  w.document.close();
};

/* tłumaczenie przez MyMemory API */
export const myMemoryTranslate = async (text, from, to) => {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
    const r = await fetch(url);
    const d = await r.json();
    return d.responseStatus === 200 ? d.responseData.translatedText : text;
  } catch {
    return text;
  }
};

/* ── tier logic ── */
export const getTier = (sess) => sess?.tier || "free";
export const tierOf = (t) => TIERS[t] || TIERS.free;

export const canGenAI = async (sess) => {
  const t = getTier(sess);
  const lim = tierOf(t);
  if (lim.aiDay >= 9999) return { can: true };
  const today = todayStr();
  const usage = await getAiUsage(sess.id);
  const count = usage.date === today ? usage.count : 0;
  if (count >= lim.aiDay) return { can: false, reason: "daily", count, max: lim.aiDay };
  if (lim.hourly && usage.date === today && count > 0 && Date.now() - usage.last_used < 3600000)
    return { can: false, reason: "hourly", msLeft: 3600000 - (Date.now() - usage.last_used) };
  return { can: true, count, max: lim.aiDay, today };
};

export const getRewardLeft = async (sess) => {
  const u = await getAiUsage(sess.id);
  const today = todayStr();
  return 3 - (u.date === today ? u.reward_count : 0);
};

export const recordReward = async (sess) => recordAdReward(sess.id);

export const canAddFav = async (sess, favs) => favs.length < tierOf(getTier(sess)).favLim;

/* ── fuzzy search helpers (diacritic-insensitive) ───────────────── */
export const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

export const levenshtein = (a, b) => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array(b.length + 1)
    .fill(0)
    .map((_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, prev + 1, dp[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
    dp[0] = i;
  }
  return dp[b.length];
};

export const fuzzyTextMatch = (text, q) => {
  const t = norm(text);
  const nq = norm(q);
  if (!nq) return true;
  if (t.includes(nq)) return true;
  if (nq.length >= 3 && t.includes(nq.slice(0, Math.max(3, nq.length - 1)))) return true;
  const words = t.split(/[^a-z0-9]+/).filter(Boolean);
  const maxDist = nq.length <= 4 ? 1 : 2;
  return words.some((w) => Math.abs(w.length - nq.length) <= 2 && levenshtein(w, nq) <= maxDist);
};

export const recipeMatches = (recipe, q) =>
  fuzzyTextMatch(recipe.title, q) ||
  fuzzyTextMatch(recipe.titleEN || "", q) ||
  (recipe.tags || []).some((tag) => fuzzyTextMatch(tag, q)) ||
  (recipe.ingredients || []).some((ig) => fuzzyTextMatch(ig.name, q));

export const filterRecipes = (
  list,
  { meatFilter = "all", flavorFilter = "all", search = "" } = {}
) =>
  (list || [])
    .filter((r) => meatFilter === "all" || r.meatType === meatFilter)
    .filter((r) => flavorFilter === "all" || r.flavor === flavorFilter)
    .filter((r) => !search || recipeMatches(r, search));

export const sortRecipes = (list, sortMode, isPublicList) =>
  [...(list || [])].sort((a, b) => {
    if (isPublicList) {
      if (sortMode === "rat")
        return (parseFloat(avgR(b.ratings)) || 0) - (parseFloat(avgR(a.ratings)) || 0);
      if (sortMode === "pop") return (b.likes?.length || 0) - (a.likes?.length || 0);
      if (sortMode === "dis") return (b.comments?.length || 0) - (a.comments?.length || 0);
      return new Date(b.publishedAt) - new Date(a.publishedAt);
    }
    if (sortMode === "rat") return (b.rating ?? -1) - (a.rating ?? -1);
    if (sortMode === "tim") return a.timeMinutes - b.timeMinutes;
    if (sortMode === "unr") return (a.rating == null ? -1 : 1) - (b.rating == null ? -1 : 1);
    return new Date(b.createdAt) - new Date(a.createdAt);
  });
