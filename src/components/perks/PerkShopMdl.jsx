import { useEffect, useState } from "react";
import { FB, PERK_PACKAGES, PERKS, getPerkPriceSum, getPackageSavingsPln } from "../../constants.js";
import { getScopedProfApp, saveScopedProfApp as saveProfApp } from "../../lib/profileAppScopedStorage.js";
import { getPerkRarity, PERK_RARITY_META } from "../../lib/perkRarity.js";
import { buyPerk, getShop, saveShop } from "../../lib/scopedShopStorage.js";
import { getUserPerks, grantUserPerk, updateProfileMeta } from "../../services/profile.js";
import { getTier } from "../../utils/coreHelpers.js";
import Mdl from "../Mdl.jsx";
import PerkPreviewTooltip from "./PerkPreviewTooltip.jsx";

export default function PerkShopMdl({
  C,
  t: _t,
  lang,
  sess,
  onClose,
  onBought,
  embedded,
  onPreviewPerkChange,
  onPreviewPackageChange,
}) {
  const [shop, setShopState] = useState(getShop);
  const [tab, setTab] = useState("all");
  const [buying, setBuying] = useState(null);
  const [msg, setMsg] = useState("");
  const PERK_NAME_EN = {
    av_chef2: "Chef Royale 👨‍🍳",
    av_ramen: "Ramen Master 🍜",
    av_star: "Star Cook ⭐",
    av_fire: "Fire Chef 🔥",
    av_crown: "Crown Chef 👑",
    nick_gold: "Golden Nick ✨",
    nick_neon: "Neon Nick 💚",
    nick_galaxy: "Galaxy 🌌",
    nick_fire_anim: "Fire Anim 🔥",
    th_autumn: "Autumn 🍂",
    th_winter: "Winter ❄️",
    th_italian: "Italian Cuisine 🍕",
    th_street: "Street Food 🌮",
    th_finedining: "Fine Dining 🍷",
    th_asian: "Asian 🍜",
    th_desserts: "Desserts 🍰",
    th_grill: "Grill 🔥",
    badge_chef: "Badge: Chef Pro 🍴",
    badge_foodie: "Badge: Foodie 🌮",
    frame_gold: "Frame: Gold 🟨",
    frame_ember: "Frame: Ember 🔥",
    frame_obsidian: "Frame: Obsidian 🌑",
    frame_sapphire: "Frame: Sapphire 💎",
    frame_holo: "Frame: Holo 🌈",
    frame_rose_deluxe: "Frame: Rose Deluxe 🌸",
    accent_crimson: "Accent: Crimson ❤️",
    accent_arcane: "Accent: Arcane ✨",
    showcase_plus: "Showcase+ ⭐",
    emblem_season: "Season Emblem 🍃",
    th_mist: "Morning mist 🌫️",
    app_twilight: "App theme: Royal violet 💜",
    app_dawn: "App theme: Velvet rose 🌸",
    app_heritage: "App theme: Heritage oak 🪵",
    app_aurora: "App theme: Aurora teal 🌊",
    app_graphite: "App theme: Graphite mist ⬛",
  };
  const PERK_DESC_EN = {
    av_chef2: "Exclusive chef avatar",
    av_ramen: "Ramen master avatar",
    av_star: "Cooking star avatar",
    av_fire: "Fire kitchen avatar",
    av_crown: "Kitchen king - limited",
    nick_gold: "Gold color with shimmer",
    nick_neon: "Green neon color",
    nick_galaxy: "Galaxy animation",
    nick_fire_anim: "Flame animation",
    th_autumn: "Warm autumn colors",
    th_winter: "Cool winter vibe",
    th_italian: "Italian red and green vibe",
    th_street: "Street energetic style",
    th_finedining: "Elegant black and gold",
    th_asian: "Asian neon vibe",
    th_desserts: "Sweet pink theme",
    th_grill: "Fire and smoke on dark",
    badge_chef: "Exclusive chef badge",
    badge_foodie: "Foodie badge",
    frame_gold: "Elegant golden profile frame",
    frame_ember: "Burning profile frame",
    frame_obsidian: "Deep glassy black frame",
    frame_sapphire: "Jewel-blue shimmer frame",
    frame_holo: "Rainbow holographic rim",
    frame_rose_deluxe: "Soft rose glow frame",
    accent_crimson: "Crimson interface accents",
    accent_arcane: "Arcane premium accents",
    showcase_plus: "Unlock +2 showcase slots",
    emblem_season: "Seasonal emblem next to nickname",
    th_mist: "Morning mist 🌫️",
    app_twilight: "Deeper lavender fields, stronger borders — premium light palette",
    app_dawn: "Warmer rose wash with higher contrast — premium light palette",
    app_heritage: "Warm parchment and bronze accents for the whole app",
    app_aurora: "Cool teal and crisp surfaces for the whole app",
    app_graphite: "Cool grey steel tones with clear structure for the whole app",
  };
  const PKG_NAME_EN = {
    pkg_zloty_kucharz: "Golden Chef 👑",
    pkg_neonowy_street: "Neon Street 💚",
    pkg_gwiezdny_kucharz: "Star Chef 🌌",
    pkg_jesienny_ramen: "Autumn Ramen 🍜",
    pkg_ogien_i_dym: "Fire & Smoke 🔥",
  };
  const PKG_DESC_EN = {
    pkg_zloty_kucharz: "Crown Chef + golden nick + Chef Pro badge",
    pkg_neonowy_street: "Fire Chef + neon nick + Street Food theme",
    pkg_gwiezdny_kucharz: "Star Cook + Galaxy + Asian theme",
    pkg_jesienny_ramen: "Ramen Master + Autumn + Foodie badge",
    pkg_ogien_i_dym: "Chef Royale + Fire Anim + Grill theme",
  };
  const cats =
    lang === "pl"
      ? [
          ["all", "🛒 Wszystko"],
          ["avatar", "🧑 Avatary"],
          ["nick", "✨ Nick"],
          ["theme", "🎨 Tematy"],
          ["badge", "🏅 Badge'e"],
          ["profile", "🛡️ Profil"],
          ["app_theme", "🖥️ Motyw apki"],
        ]
      : [
          ["all", "🛒 All"],
          ["avatar", "🧑 Avatars"],
          ["nick", "✨ Nick"],
          ["theme", "🎨 Themes"],
          ["badge", "🏅 Badges"],
          ["profile", "🛡️ Profile"],
          ["app_theme", "🖥️ App look"],
        ];
  const shopUi =
    lang === "pl"
      ? {
          info: "💡 Każdy perk możesz kupić raz. Płatności są symulowane (wersja demo).",
          packs: "🎁 Pakiety (najlepsza cena)",
          owned: "✓ Posiadasz",
          buyPkg: "Kup pakiet",
          buy: "Kup",
          already: "Posiadasz już ten perk.",
          bought: "✓ Kupiono:",
          boughtPkg: "✓ Kupiono pakiet:",
          confirmBuy: "Kup",
          confirmFor: "za",
          confirmDemo: "(Demo: symulacja płatności)",
          activateHint: "Aktywuj w Profil -> Personalizacja",
        }
      : {
          info: "💡 Each perk can be bought once. Payments are simulated (demo version).",
          packs: "🎁 Packages (best value)",
          owned: "✓ Owned",
          buyPkg: "Buy package",
          buy: "Buy",
          already: "You already own this perk.",
          bought: "✓ Purchased:",
          boughtPkg: "✓ Package purchased:",
          confirmBuy: "Buy",
          confirmFor: "for",
          confirmDemo: "(Demo: payment simulation)",
          activateHint: "Activate in Profile -> Personalization",
        };
  const isFamilyTier = getTier(sess) === "family";
  const [selectedPerk, setSelectedPerk] = useState(null);
  const [previewPackageId, setPreviewPackageId] = useState(null);
  const [selectedByCategory, setSelectedByCategory] = useState({});
  const [recentlyBought, setRecentlyBought] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("kai_recent_perks") || "[]") || [];
    } catch {
      return [];
    }
  });
  const markRecentlyBought = (id) => {
    setRecentlyBought((prev) => {
      const next = Array.from(new Set([id, ...(prev || [])])).slice(0, 8);
      try {
        sessionStorage.setItem("kai_recent_perks", JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };
  const canBuyPerk = (id) => {
    if (isFamilyTier) return false;
    const cnt = shop[id] || 0;
    return cnt < 1;
  };
  const getPerkCategoryKey = (perk) => {
    if (!perk) return "misc";
    if (perk.effect === "profile_frame") return "frame";
    if (perk.effect === "profile_accent") return "accent";
    if (perk.effect === "showcase_slots") return "showcase";
    if (perk.effect === "emblem_unlock") return "emblem";
    if (perk.effect === "theme") return "theme";
    if (perk.effect === "app_theme") return "app_theme";
    if (perk.effect === "avatar") return "avatar";
    if (perk.effect === "nick_color" || perk.effect === "nick_anim" || perk.effect === "nick_animation") return "nick";
    if (perk.effect === "badge_unlock") return "badge";
    return perk.cat || "misc";
  };
  const cartLabelMap =
    lang === "pl"
      ? {
          frame: "Ramka",
          accent: "Akcent",
          showcase: "Showcase",
          emblem: "Emblemat",
          theme: "Motyw",
          avatar: "Avatar",
          nick: "Nick",
          badge: "Odznaka",
          misc: "Inne",
          app_theme: "Motyw apki",
        }
      : {
          frame: "Frame",
          accent: "Accent",
          showcase: "Showcase",
          emblem: "Emblem",
          theme: "Theme",
          avatar: "Avatar",
          nick: "Nickname",
          badge: "Badge",
          misc: "Other",
          app_theme: "App theme",
        };
  const selectedIds = Object.values(selectedByCategory).filter(Boolean);
  const selectedPerks = selectedIds.map((id) => PERKS.find((p) => p.id === id)).filter(Boolean);
  const missingSelectedPerks = selectedPerks.filter((perk) => canBuyPerk(perk.id));
  const bundleTotal = missingSelectedPerks.reduce((sum, perk) => sum + Number(perk.price || 0), 0);
  useEffect(() => {
    if (typeof onPreviewPerkChange === "function") onPreviewPerkChange(selectedPerk || null);
  }, [selectedPerk, onPreviewPerkChange]);
  useEffect(() => {
    if (typeof onPreviewPackageChange === "function") onPreviewPackageChange(previewPackageId || null);
  }, [previewPackageId, onPreviewPackageChange]);
  useEffect(() => {
    if (!sess?.id) return;
    (async () => {
      try {
        const serverPerks = await getUserPerks(sess.id);
        if (!serverPerks.length) return;
        const local = getShop(sess.id);
        const merged = { ...local };
        serverPerks.forEach((id) => {
          merged[id] = 1;
        });
        saveShop(merged, sess.id);
        setShopState({ ...merged });
      } catch {
        /* ignore */
      }
    })();
  }, [sess?.id]);
  const syncPerkToProfile = async (perk) => {
    if (!sess?.id) return;
    try {
      const prof = getScopedProfApp(sess.id);
      const purchasedPerks = { ...(prof.purchasedPerks || {}), [perk.id]: 1 };
      if (perk.effect === "nick_color") {
        prof.color = perk.value;
        saveProfApp(prof, sess.id);
        await updateProfileMeta(sess.id, prof).catch(() => {});
      } else if (perk.effect === "nick_anim" || perk.effect === "nick_animation") {
        prof.animation = perk.value;
        saveProfApp(prof, sess.id);
        await updateProfileMeta(sess.id, prof).catch(() => {});
      } else if (perk.effect === "avatar") {
        const avs = prof.unlockedAvatars || [];
        if (!avs.includes(perk.value)) {
          prof.unlockedAvatars = [...avs, perk.value];
          saveProfApp(prof, sess.id);
          await updateProfileMeta(sess.id, prof).catch(() => {});
        }
      } else if (perk.effect === "theme") {
        const ths = prof.unlockedThemes || [];
        if (!ths.includes(perk.value)) {
          prof.unlockedThemes = [...ths, perk.value];
          saveProfApp(prof, sess.id);
          await updateProfileMeta(sess.id, prof).catch(() => {});
        }
      } else if (perk.effect === "badge_unlock") {
        const bds = prof.unlockedBadges || [];
        if (!bds.includes(perk.value)) {
          prof.unlockedBadges = [...bds, perk.value];
          saveProfApp(prof, sess.id);
          await updateProfileMeta(sess.id, prof).catch(() => {});
        }
      } else if (perk.effect === "profile_frame") {
        const frs = prof.unlockedFrames || [];
        if (!frs.includes(perk.value)) {
          prof.unlockedFrames = [...frs, perk.value];
          saveProfApp(prof, sess.id);
          await updateProfileMeta(sess.id, prof).catch(() => {});
        }
      } else if (perk.effect === "profile_accent") {
        const acs = prof.unlockedAccents || [];
        if (!acs.includes(perk.value)) {
          prof.unlockedAccents = [...acs, perk.value];
          saveProfApp(prof, sess.id);
          await updateProfileMeta(sess.id, prof).catch(() => {});
        }
      } else if (perk.effect === "showcase_slots") {
        prof.showcaseSlotsBonus = Math.max(0, Number(prof.showcaseSlotsBonus || 0), Number(perk.value || 0));
        saveProfApp(prof, sess.id);
        await updateProfileMeta(sess.id, prof).catch(() => {});
      } else if (perk.effect === "emblem_unlock") {
        const ems = prof.unlockedEmblems || [];
        if (!ems.includes(perk.value)) {
          prof.unlockedEmblems = [...ems, perk.value];
        }
        if (!prof.profileEmblem || prof.profileEmblem === "none") prof.profileEmblem = perk.value;
        saveProfApp(prof, sess.id);
        await updateProfileMeta(sess.id, prof).catch(() => {});
      } else if (perk.effect === "app_theme") {
        /* unlock tracked via user_perks + local shop; no profile_meta field required */
      }
      prof.purchasedPerks = purchasedPerks;
      saveProfApp(prof, sess.id);
      await updateProfileMeta(sess.id, prof).catch(() => {});
    } catch {
      /* ignore */
    }
  };
  const doBuy = async (perk) => {
    if (!canBuyPerk(perk.id)) {
      setMsg(shopUi.already);
      setTimeout(() => setMsg(""), 3000);
      return;
    }
    setBuying(perk.id);
    await new Promise((r) => setTimeout(r, 900));
    const perkName = lang === "en" ? PERK_NAME_EN[perk.id] || perk.name : perk.name;
    const ok = window.confirm(`${shopUi.confirmBuy} "${perkName}" ${shopUi.confirmFor} ${perk.price} zł?\n${shopUi.confirmDemo}`);
    if (ok) {
      buyPerk(perk.id, 1, sess?.id);
      if (sess?.id) {
        try {
          await grantUserPerk(sess.id, perk.id, "shop");
        } catch {
          /* ignore */
        }
      }
      setShopState({ ...getShop(sess.id) });
      markRecentlyBought(perk.id);
      setMsg(`${shopUi.bought} ${perkName} · ${shopUi.activateHint}`);
      await syncPerkToProfile(perk);
      onBought && onBought();
    }
    setBuying(null);
    setTimeout(() => setMsg(""), 4500);
  };
  const doBuyBundle = async () => {
    if (!missingSelectedPerks.length) {
      setMsg(lang === "pl" ? "Brak nowych elementów do kupienia w zestawie." : "No new items in the selected bundle.");
      setTimeout(() => setMsg(""), 3500);
      return;
    }
    const names = missingSelectedPerks.map((perk) => (lang === "en" ? PERK_NAME_EN[perk.id] || perk.name : perk.name)).join(", ");
    setBuying("bundle_checkout");
    await new Promise((r) => setTimeout(r, 500));
    const ok = window.confirm(
      `${lang === "pl" ? "Kup wybrany zestaw" : "Buy selected bundle"} (${missingSelectedPerks.length}) ${shopUi.confirmFor} ${bundleTotal} zł?\n${shopUi.confirmDemo}\n${lang === "pl" ? "Elementy" : "Items"}: ${names}`,
    );
    if (ok) {
      for (const perk of missingSelectedPerks) {
        buyPerk(perk.id, 1, sess?.id);
        if (sess?.id) {
          try {
            await grantUserPerk(sess.id, perk.id, "shop");
          } catch {
            /* ignore */
          }
        }
        markRecentlyBought(perk.id);
        await syncPerkToProfile(perk);
      }
      setShopState({ ...getShop(sess.id) });
      setMsg(`${lang === "pl" ? "✓ Kupiono zestaw:" : "✓ Bundle purchased:"} ${missingSelectedPerks.length} · ${shopUi.activateHint}`);
      onBought && onBought();
    }
    setBuying(null);
    setTimeout(() => setMsg(""), 4500);
  };
  const doBuyPkg = async (pkg) => {
    setBuying(pkg.id);
    await new Promise((r) => setTimeout(r, 900));
    const pkgName = lang === "en" ? PKG_NAME_EN[pkg.id] || pkg.name : pkg.name;
    const ok = window.confirm(
      `${shopUi.confirmBuy} "${pkgName}" ${shopUi.confirmFor} ${pkg.price} zł?\n${shopUi.confirmDemo}\n${lang === "pl" ? "Zawiera" : "Includes"}: ${pkg.perks.join(", ")}`,
    );
    if (ok) {
      const newlyBought = [];
      for (const id of pkg.perks) {
        const alreadyOwned = (getShop(sess.id)[id] || 0) > 0;
        if (alreadyOwned) continue;
        buyPerk(id, 1, sess?.id);
        newlyBought.push(id);
        if (sess?.id) {
          try {
            await grantUserPerk(sess.id, id, "package");
          } catch {
            /* ignore */
          }
        }
      }
      setShopState({ ...getShop(sess.id) });
      newlyBought.forEach(markRecentlyBought);
      setMsg(`${shopUi.boughtPkg} ${pkgName} · ${shopUi.activateHint}`);
      for (const id of pkg.perks) {
        const p = PERKS.find((x) => x.id === id);
        if (p) await syncPerkToProfile(p);
      }
      onBought && onBought();
      setPreviewPackageId(null);
    }
    setBuying(null);
    setTimeout(() => setMsg(""), 4500);
  };
  const filtered = tab === "all" ? PERKS : PERKS.filter((p) => p.cat === tab);
  const inner = (
    <div style={{ padding: "10px 14px" }}>
      <div style={{ marginBottom: 10, background: `${C.am}12`, border: `1px solid ${C.am}33`, borderRadius: 8, padding: "8px 12px", fontSize: 12, color: C.am }}>
        {isFamilyTier
          ? lang === "pl"
            ? "🔓 Tier Rodzina: wszystkie perki i pakiety są odblokowane bez limitu."
            : "🔓 Family tier: all perks and packages are unlocked with no limits."
          : shopUi.info}
      </div>
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 10, color: C.mu, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 7 }}>{shopUi.packs}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {PERK_PACKAGES.map((pkg) => {
            const allOwned = isFamilyTier || pkg.perks.every((id) => (shop[id] || 0) > 0);
            const retail = getPerkPriceSum(pkg.perks);
            const savePln = getPackageSavingsPln(pkg);
            const isPreview = previewPackageId === pkg.id;
            return (
              <div
                key={pkg.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (allOwned) return;
                  setPreviewPackageId(pkg.id);
                  setSelectedPerk(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!allOwned) {
                      setPreviewPackageId(pkg.id);
                      setSelectedPerk(null);
                    }
                  }
                }}
                style={{
                  flex: "1 1 180px",
                  background: C.dim,
                  border: `2px solid ${isPreview ? C.am : allOwned ? C.gr + "44" : C.bd}`,
                  borderRadius: 10,
                  padding: "12px",
                  position: "relative",
                  cursor: allOwned ? "default" : "pointer",
                  boxShadow: isPreview ? `0 0 0 1px ${C.am}44, 0 6px 20px rgba(0,0,0,0.25)` : "none",
                }}
              >
                <div style={{ fontSize: 22, marginBottom: 4 }}>{pkg.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 13, color: C.tx, marginBottom: 2 }}>{lang === "en" ? PKG_NAME_EN[pkg.id] || pkg.name : pkg.name}</div>
                <div style={{ fontSize: 11, color: C.mu, marginBottom: 6, lineHeight: 1.4 }}>{lang === "en" ? PKG_DESC_EN[pkg.id] || pkg.desc : pkg.desc}</div>
                <ul style={{ margin: "0 0 8px 0", paddingLeft: 18, fontSize: 10, color: C.tx, lineHeight: 1.45 }}>
                  {pkg.perks.map((pid) => {
                    const p = PERKS.find((x) => x.id === pid);
                    return (
                      <li key={pid}>
                        {p ? (lang === "en" ? PERK_NAME_EN[pid] || p.name : p.name) : pid}
                      </li>
                    );
                  })}
                </ul>
                <div style={{ fontSize: 10, color: C.mu, marginBottom: 6 }}>
                  {lang === "pl" ? (
                    <>
                      Osobno: <span style={{ textDecoration: "line-through", opacity: 0.85 }}>{retail} zł</span>
                      {savePln > 0 ? (
                        <>
                          {" "}
                          · oszczędzasz <span style={{ color: C.gr, fontWeight: 700 }}>{savePln} zł</span>
                        </>
                      ) : null}
                    </>
                  ) : (
                    <>
                      Separate: <span style={{ textDecoration: "line-through", opacity: 0.85 }}>{retail} PLN</span>
                      {savePln > 0 ? (
                        <>
                          {" "}
                          · save <span style={{ color: C.gr, fontWeight: 700 }}>{savePln} PLN</span>
                        </>
                      ) : null}
                    </>
                  )}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: 800, fontSize: 15, color: C.am }}>{pkg.price} zł</span>
                  <button
                    disabled={allOwned || buying === pkg.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      doBuyPkg(pkg);
                    }}
                    style={{
                      background: allOwned ? `${C.gr}22` : C.am,
                      color: allOwned ? C.gr : "#000",
                      border: `1px solid ${allOwned ? C.gr + "44" : "transparent"}`,
                      borderRadius: 7,
                      padding: "5px 11px",
                      cursor: allOwned ? "default" : "pointer",
                      fontSize: 12,
                      fontWeight: 700,
                      fontFamily: FB,
                    }}
                  >
                    {buying === pkg.id ? "..." : allOwned ? shopUi.owned : shopUi.buyPkg}
                  </button>
                </div>
                {!allOwned && (
                  <div style={{ fontSize: 9, color: C.am, marginTop: 6, fontWeight: 600 }}>
                    {lang === "pl" ? "Kliknij kartę — podgląd na profilu powyżej" : "Click card — preview on profile above"}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${C.bd}`, marginBottom: 10, overflowX: "auto" }}>
        {cats.map(([id, lb]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "5px 11px",
              background: "none",
              border: "none",
              borderBottom: `2px solid ${tab === id ? C.am : "transparent"}`,
              color: tab === id ? C.am : C.mu,
              cursor: "pointer",
              fontSize: 11,
              fontWeight: 600,
              fontFamily: FB,
              whiteSpace: "nowrap",
            }}
          >
            {lb}
          </button>
        ))}
      </div>
      <div style={{ fontSize: 10, color: C.mu, marginBottom: 8 }}>
        {lang === "pl"
          ? "Kliknij kartę, aby ustawić podgląd i dodać do zestawu. W każdej kategorii możesz mieć 1 wybrany perk."
          : "Click a card to preview and add it to your set. You can keep one selected perk per category."}
      </div>
      {!!selectedPerk && (
        <div style={{ marginBottom: 10, background: C.card, border: `1px solid ${C.bd}`, borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
          <PerkPreviewTooltip C={C} perk={PERKS.find((p) => p.id === selectedPerk)} sess={sess} />
          <div>
            <div style={{ fontSize: 11, color: C.mu, marginBottom: 2, textTransform: "uppercase", letterSpacing: "0.08em" }}>{lang === "pl" ? "Podgląd perka" : "Perk preview"}</div>
            <div style={{ fontSize: 13, color: C.tx, fontWeight: 700 }}>
              {lang === "en" ? PERK_NAME_EN[selectedPerk] || PERKS.find((p) => p.id === selectedPerk)?.name : PERKS.find((p) => p.id === selectedPerk)?.name}
            </div>
          </div>
        </div>
      )}
      <div style={{ marginBottom: 10, background: C.card, border: `1px solid ${C.bd}`, borderRadius: 10, padding: "9px 11px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <div style={{ fontSize: 11, color: C.mu, textTransform: "uppercase", letterSpacing: "0.08em" }}>{lang === "pl" ? "Twój zestaw" : "Your bundle"}</div>
          <div style={{ fontSize: 12, color: C.am, fontWeight: 800 }}>{bundleTotal} zł</div>
        </div>
        {selectedPerks.length === 0 ? (
          <div style={{ fontSize: 11, color: C.mu }}>{lang === "pl" ? "Brak wybranych perków." : "No perks selected yet."}</div>
        ) : (
          <div style={{ display: "grid", gap: 5 }}>
            {selectedPerks.map((perk) => {
              const catKey = getPerkCategoryKey(perk);
              const owned = !canBuyPerk(perk.id);
              return (
                <div
                  key={perk.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    background: C.dim,
                    border: `1px solid ${owned ? C.gr + "44" : C.bd}`,
                    borderRadius: 7,
                    padding: "5px 8px",
                  }}
                >
                  <div style={{ fontSize: 11, color: C.tx, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    <span style={{ color: C.mu }}>{cartLabelMap[catKey] || cartLabelMap.misc}:</span> {lang === "en" ? PERK_NAME_EN[perk.id] || perk.name : perk.name}
                  </div>
                  <div style={{ fontSize: 10, color: owned ? C.gr : C.am, fontWeight: 700 }}>{owned ? (lang === "pl" ? "POSIADASZ" : "OWNED") : `${perk.price} zł`}</div>
                </div>
              );
            })}
          </div>
        )}
        <button
          disabled={!selectedPerks.length || buying === "bundle_checkout"}
          onClick={doBuyBundle}
          style={{
            marginTop: 8,
            background: selectedPerks.length ? C.am : C.dim,
            color: selectedPerks.length ? "#000" : C.mu,
            border: "none",
            borderRadius: 7,
            padding: "7px 10px",
            cursor: selectedPerks.length ? "pointer" : "default",
            fontSize: 11,
            fontWeight: 700,
            fontFamily: FB,
            width: "100%",
          }}
        >
          {buying === "bundle_checkout" ? "..." : lang === "pl" ? "Kup cały zestaw" : "Buy full bundle"}
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 7, maxHeight: 320, overflowY: "auto" }}>
        {filtered.map((perk) => {
          const owned = isFamilyTier || (shop[perk.id] || 0) > 0;
          const fresh = recentlyBought.includes(perk.id);
          const rarity = getPerkRarity(perk);
          const rarityMeta = PERK_RARITY_META[rarity] || PERK_RARITY_META.common;
          const catKey = getPerkCategoryKey(perk);
          const selectedInCat = selectedByCategory[catKey] === perk.id;
          return (
            <div
              key={perk.id}
              onClick={() => {
                setPreviewPackageId(null);
                setSelectedPerk(perk.id);
                setSelectedByCategory((prev) => ({ ...prev, [catKey]: perk.id }));
              }}
              style={{
                background: C.dim,
                border: `1px solid ${selectedInCat ? C.am : owned ? C.gr + "33" : C.bd}`,
                borderRadius: 9,
                padding: "10px 10px 8px",
                position: "relative",
                cursor: "pointer",
                animation: fresh ? "profileHeroIn .35s ease-out" : "none",
                boxShadow: fresh ? "0 0 0 1px rgba(245,158,11,0.35), 0 0 16px rgba(245,158,11,0.22)" : "none",
              }}
            >
              {fresh && (
                <div style={{ position: "absolute", top: 7, left: 7, fontSize: 9, fontWeight: 700, color: C.am, background: `${C.am}22`, border: `1px solid ${C.am}55`, borderRadius: 10, padding: "1px 6px" }}>
                  {lang === "pl" ? "NOWE" : "NEW"}
                </div>
              )}
              <div
                style={{
                  position: "absolute",
                  top: 7,
                  right: 7,
                  fontSize: 9,
                  fontWeight: 700,
                  color: rarityMeta.color,
                  background: `${rarityMeta.color}22`,
                  border: `1px solid ${rarityMeta.color}55`,
                  borderRadius: 10,
                  padding: "1px 6px",
                }}
              >
                {lang === "pl" ? rarityMeta.pl : rarityMeta.en}
              </div>
              {selectedInCat && (
                <div style={{ position: "absolute", bottom: 36, right: 7, fontSize: 9, fontWeight: 700, color: C.am, background: `${C.am}22`, border: `1px solid ${C.am}55`, borderRadius: 10, padding: "1px 6px" }}>
                  {lang === "pl" ? "W ZESTAWIE" : "IN SET"}
                </div>
              )}
              <div style={{ fontSize: 24, marginBottom: 4 }}>{perk.icon}</div>
              <div style={{ fontWeight: 600, fontSize: 12, color: C.tx, marginBottom: 2, lineHeight: 1.3 }}>{lang === "en" ? PERK_NAME_EN[perk.id] || perk.name : perk.name}</div>
              <div style={{ fontSize: 10, color: C.mu, marginBottom: 7, lineHeight: 1.4 }}>{lang === "en" ? PERK_DESC_EN[perk.id] || perk.desc : perk.desc}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontWeight: 800, fontSize: 14, color: owned ? C.gr : C.am }}>{owned ? "✓" : perk.price + " zł"}</span>
                {owned ? (
                  <span style={{ fontSize: 10, fontWeight: 700, color: C.gr }}>{shopUi.owned}</span>
                ) : (
                  <button
                    disabled={buying === perk.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      doBuy(perk);
                    }}
                    style={{ background: C.am, color: "#000", border: "1px solid transparent", borderRadius: 6, padding: "3px 8px", cursor: "pointer", fontSize: 10, fontWeight: 700, fontFamily: FB }}
                  >
                    {buying === perk.id ? "..." : shopUi.buy}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {msg && (
        <div style={{ marginTop: 8, padding: "7px 11px", background: msg.startsWith("✓") ? `${C.gr}18` : `${C.rd}18`, color: msg.startsWith("✓") ? C.gr : C.rd, borderRadius: 7, fontSize: 12, textAlign: "center" }}>
          {msg}
        </div>
      )}
    </div>
  );
  return embedded ? inner : (
    <Mdl C={C} o={onClose} ti={lang === "pl" ? "🛒 Sklep z perkami" : "🛒 Perk shop"} mW={620}>
      {inner}
    </Mdl>
  );
}
