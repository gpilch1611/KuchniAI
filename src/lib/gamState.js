const GAM_KEY = "kai_gam";

export function getGam() {
  try {
    return (
      JSON.parse(localStorage.getItem(GAM_KEY) || "null") || {
        streak: 0,
        lastCook: null,
        totalCooked: 0,
        badges: [],
      }
    );
  } catch {
    return { streak: 0, lastCook: null, totalCooked: 0, badges: [] };
  }
}

export function saveGam(g) {
  localStorage.setItem(GAM_KEY, JSON.stringify(g));
}
