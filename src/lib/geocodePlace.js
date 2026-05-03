/**
 * Geokodowanie nazwy miejsca → współrzędne (OpenStreetMap Nominatim, bez klucza API).
 * @see https://operations.osmfoundation.org/policies/nominatim/
 *
 * Opcjonalnie w `.env`: `VITE_NOMINATIM_EMAIL` — zalecane przy większym ruchu (fair use).
 */

function nominatimEmail() {
  try {
    return typeof import.meta !== "undefined" && import.meta.env?.VITE_NOMINATIM_EMAIL
      ? String(import.meta.env.VITE_NOMINATIM_EMAIL).trim()
      : "";
  } catch {
    return "";
  }
}

/**
 * @param {string} query
 * @param {{ lang?: string, signal?: AbortSignal }} [opts]
 * @returns {Promise<{ lat: number, lng: number, displayName: string }>}
 */
export async function geocodePlaceName(query, opts = {}) {
  const q = String(query || "").trim();
  if (q.length < 2) {
    const err = new Error("query_too_short");
    err.code = "query_too_short";
    throw err;
  }
  const lang = opts.lang === "pl" ? "pl" : "en";
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("q", q);
  const em = nominatimEmail();
  if (em) url.searchParams.set("email", em);

  const res = await fetch(url.toString(), {
    signal: opts.signal,
    headers: {
      Accept: "application/json",
      "Accept-Language": lang === "pl" ? "pl,en;q=0.9" : "en",
    },
  });

  if (!res.ok) {
    const err = new Error(`geocoder_${res.status}`);
    err.code = "geocoder_http";
    throw err;
  }

  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) {
    const err = new Error("not_found");
    err.code = "not_found";
    throw err;
  }

  const hit = data[0];
  const lat = parseFloat(hit.lat);
  const lng = parseFloat(hit.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    const err = new Error("bad_coordinates");
    err.code = "bad_coordinates";
    throw err;
  }

  return {
    lat,
    lng,
    displayName: String(hit.display_name || q).slice(0, 240),
  };
}
