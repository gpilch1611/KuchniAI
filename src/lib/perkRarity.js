export const PERK_RARITY_META = {
  common: { pl: "Common", en: "Common", color: "#94a3b8" },
  rare: { pl: "Rare", en: "Rare", color: "#60a5fa" },
  epic: { pl: "Epic", en: "Epic", color: "#a78bfa" },
  legendary: { pl: "Legendary", en: "Legendary", color: "#f59e0b" },
};

export function getPerkRarity(perk) {
  if (perk.rarity) return perk.rarity;
  if ((perk.price || 0) >= 8) return "legendary";
  if ((perk.price || 0) >= 6) return "epic";
  if ((perk.price || 0) >= 5) return "rare";
  return "common";
}
