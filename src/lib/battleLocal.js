const BATTLE_KEY = "kai_battle";
const BATTLE_SUBS_KEY = "kai_battle_subs";

export function getBattle() {
  try {
    return JSON.parse(localStorage.getItem(BATTLE_KEY) || "null");
  } catch {
    return null;
  }
}

export function saveBattle(b) {
  localStorage.setItem(BATTLE_KEY, JSON.stringify(b));
}

export function getBattleSubs() {
  try {
    return JSON.parse(localStorage.getItem(BATTLE_SUBS_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveBattleSubs(s) {
  localStorage.setItem(BATTLE_SUBS_KEY, JSON.stringify(s));
}
