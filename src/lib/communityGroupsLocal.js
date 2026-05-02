const GROUPS_KEY = "kai_groups";
const JOINED_KEY = "kai_joined";

const defaultGroups = () => [
  {
    id: "pizza",
    icon: "🍕",
    name: "Miłośnicy pizzy",
    desc: "Wszystko o pizzy!",
    type: "public",
    members: ["demo"],
    createdBy: "system",
    ts: 0,
  },
  {
    id: "asian",
    icon: "🍣",
    name: "Kuchnia azjatycka",
    desc: "Azjatyckie smaki",
    type: "public",
    members: [],
    createdBy: "system",
    ts: 0,
  },
  {
    id: "grill",
    icon: "🥩",
    name: "Grill Masters",
    desc: "BBQ i grillowanie",
    type: "public",
    members: [],
    createdBy: "system",
    ts: 0,
  },
  {
    id: "healthy",
    icon: "🥗",
    name: "Zdrowe gotowanie",
    desc: "Zdrowe przepisy",
    type: "public",
    members: [],
    createdBy: "system",
    ts: 0,
  },
  {
    id: "sweets",
    icon: "🍰",
    name: "Słodkości",
    desc: "Desery i wypieki",
    type: "public",
    members: [],
    createdBy: "system",
    ts: 0,
  },
];

export function getGroups() {
  try {
    return JSON.parse(localStorage.getItem(GROUPS_KEY) || "null") || defaultGroups();
  } catch {
    return defaultGroups();
  }
}

export function saveGroups(g) {
  localStorage.setItem(GROUPS_KEY, JSON.stringify(g));
}

export function getJoined() {
  try {
    return JSON.parse(localStorage.getItem(JOINED_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveJoined(j) {
  localStorage.setItem(JOINED_KEY, JSON.stringify(j));
}
