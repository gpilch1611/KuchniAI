const REPORTS_KEY = "kai_reports";

export function getReportsLocal() {
  try {
    return JSON.parse(localStorage.getItem(REPORTS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveReportsLocal(r) {
  localStorage.setItem(REPORTS_KEY, JSON.stringify(r));
}
