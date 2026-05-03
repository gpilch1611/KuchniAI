/**
 * Tłumaczenie tytułu przepisu na angielski (glossary + opcjonalnie MyMemory).
 * Wydzielone z api.js, żeby warstwa API była czytelniejsza.
 */
const TITLE_TRANSLATION_GLOSSARY_EN = [
  ['kurczak', 'chicken'], ['wołowina', 'beef'], ['wieprzowina', 'pork'], ['ryż', 'rice'], ['makaron', 'pasta'],
  ['z', 'with'], ['w', 'in'], ['na', 'on'], ['po', 'style'], ['sosie', 'sauce'], ['sos', 'sauce'],
  ['grzybowym', 'mushroom'], ['truskawkami', 'strawberries'], ['placki', 'pancakes'], ['sernik', 'cheesecake'],
];

const escRx = s => String(s || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toTitle = s => String(s || '').replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1));

function applyGlossary(text, glossary) {
  let out = ` ${String(text || '').toLowerCase()} `;
  for (const [pl, en] of [...glossary].sort((a, b) => b[0].length - a[0].length)) {
    out = out.replace(new RegExp(`\\b${escRx(pl)}\\b`, 'gi'), en);
  }
  return out.trim().replace(/\s+/g, ' ');
}

function normalizeEnglishText(text) {
  return String(text || '')
    .replace(/\bchilli\b/gi, 'chili')
    .replace(/\bcapsium\b/gi, 'chili pepper')
    .replace(/\bcapsicum\b/gi, 'chili pepper')
    .replace(/\s+/g, ' ')
    .trim();
}

async function myMemoryTranslate(text, from, to) {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${from}|${to}`;
    const ac = new AbortController();
    const tid = setTimeout(() => ac.abort(), 12_000);
    try {
      const r = await fetch(url, { signal: ac.signal });
      const d = await r.json();
      return d?.responseStatus === 200 ? d.responseData?.translatedText || text : text;
    } finally {
      clearTimeout(tid);
    }
  } catch {
    return text;
  }
}

export async function ensureEnglishTitle(recipeLike) {
  const title = String(recipeLike?.title || '').trim();
  if (!title) return '';
  if (recipeLike?.titleEN && String(recipeLike.titleEN).trim()) return String(recipeLike.titleEN).trim();
  const fromGlossary = applyGlossary(title, TITLE_TRANSLATION_GLOSSARY_EN);
  if (fromGlossary && fromGlossary !== title.toLowerCase()) return normalizeEnglishText(toTitle(fromGlossary));
  return normalizeEnglishText(await myMemoryTranslate(title, 'pl', 'en'));
}
