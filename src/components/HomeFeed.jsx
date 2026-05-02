import { ME, FT, FB } from "../constants.js";
import { getRecipeTitleForLang } from "../lib/getRecipeTitleForLang.js";

const HOME_FEED_CAT_ROWS = [
  {
    label: { pl: "🫕 Z piekarnika", en: "🫕 From the oven" },
    kw: ["piekarnik", "zapiekanka", "ciasto", "baking", "oven", "cake", "pie"],
  },
  { label: { pl: "💨 Airfryer", en: "💨 Air fryer" }, kw: ["airfryer", "air fryer"] },
  {
    label: { pl: "🍲 Zupy", en: "🍲 Soups" },
    kw: ["zupa", "rosół", "krem", "bulion", "soup", "broth"],
  },
  {
    label: { pl: "🍳 Śniadania", en: "🍳 Breakfast" },
    kw: ["śniadanie", "jajka", "omlet", "naleśnik", "płatki", "breakfast", "eggs", "pancake"],
  },
  {
    label: { pl: "🍰 Desery", en: "🍰 Desserts" },
    kw: ["deser", "ciasto", "tort", "ciasteczka", "słodki", "dessert", "cookies", "sweet"],
  },
  { label: { pl: "⚡ Szybkie (<30 min)", en: "⚡ Quick (<30 min)" }, kw: [], timeLt: 30 },
];

/**
 * Odkryj / strona główna — sekcje „przepis dnia”, kucharze, kategorie.
 * Wyciągnięte z KuchniAI.jsx (redukcja monolitu, audyt 2026-05).
 */
export default function HomeFeed({
  C,
  t,
  lang,
  pub,
  openSelection,
  setViewingUser,
  compact,
  onResetHome,
}) {
  if (!pub?.length) return null;
  const pl = lang === "pl";
  const recOfDay = [...pub].sort((a, b) => (b.likes?.length || 0) - (a.likes?.length || 0))[0];
  const recTitle = (r) => getRecipeTitleForLang(r, lang);
  if (compact) {
    if (!recOfDay || !onResetHome) return null;
    return (
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, color: C.mu, marginBottom: 10, lineHeight: 1.5 }}>
          {t.homeCompactHint}
        </div>
        <div
          onClick={() => openSelection(recOfDay.id, "pub")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openSelection(recOfDay.id, "pub");
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={`Open recipe of the day ${recTitle(recOfDay)}`}
          style={{
            background: `${C.am}12`,
            border: `1px solid ${C.am}33`,
            borderRadius: 14,
            padding: "14px 16px",
            marginBottom: 12,
            cursor: "pointer",
            display: "flex",
            gap: 12,
            alignItems: "center",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = `${C.am}20`)}
          onMouseLeave={(e) => (e.currentTarget.style.background = `${C.am}12`)}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 10,
              overflow: "hidden",
              flexShrink: 0,
              background: C.dim,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {recOfDay.photo ? (
              <img
                src={recOfDay.photo}
                alt={recTitle(recOfDay)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span style={{ fontSize: 30 }}>{ME[recOfDay.meatType] || "🍽️"}</span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 10,
                color: C.am,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 3,
              }}
            >
              ⭐ {pl ? "Przepis dnia" : "Recipe of the day"}
            </div>
            <div
              style={{
                fontFamily: FT,
                fontSize: 15,
                color: C.tx,
                fontWeight: 700,
                marginBottom: 3,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {recTitle(recOfDay)}
            </div>
            <div style={{ fontSize: 10, color: C.mu }}>
              ⏱ {recOfDay.timeMinutes}m · ❤️ {recOfDay.likes?.length || 0}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetHome}
          style={{
            background: C.dim,
            color: C.am,
            border: `1px solid ${C.am}44`,
            borderRadius: 8,
            padding: "8px 14px",
            cursor: "pointer",
            fontSize: 12,
            fontFamily: FB,
            fontWeight: 700,
          }}
        >
          {t.homeFullFeed}
        </button>
      </div>
    );
  }
  const sortNewest = (a, b) =>
    (new Date(b.publishedAt || b.createdAt || 0).getTime() || 0) -
    (new Date(a.publishedAt || a.createdAt || 0).getTime() || 0);
  const proNewest = pub.filter((r) => r.authorTier === "pro").sort(sortNewest);
  const otherNewest = pub.filter((r) => r.authorTier !== "pro").sort(sortNewest);
  const newest = [...proNewest, ...otherNewest].slice(0, 12);
  const authorMap = {};
  pub.forEach((r) => {
    const k = r.authorId || r.authorName;
    if (!authorMap[k])
      authorMap[k] = {
        name: r.authorName,
        id: r.authorId,
        recipes: 0,
        likes: 0,
        ratingsSum: 0,
        ratingsCount: 0,
        comments: 0,
        lastTs: 0,
        score: 0,
      };
    authorMap[k].recipes++;
    authorMap[k].likes += r.likes?.length || 0;
    const rv = Object.values(r.ratings || {}).filter(Boolean);
    authorMap[k].ratingsSum += rv.reduce((a, b) => a + Number(b || 0), 0);
    authorMap[k].ratingsCount += rv.length;
    authorMap[k].comments += r.comments?.length || 0;
    authorMap[k].lastTs = Math.max(
      authorMap[k].lastTs,
      new Date(r.publishedAt || r.createdAt || 0).getTime() || 0
    );
  });
  const now = Date.now();
  const topChefs = Object.values(authorMap)
    .map((ch) => {
      const avg = ch.ratingsCount ? ch.ratingsSum / ch.ratingsCount : 0;
      const freshness = Math.max(0, 1 - (now - ch.lastTs) / (1000 * 60 * 60 * 24 * 30));
      return {
        ...ch,
        score: ch.recipes * 3 + ch.likes * 1.5 + avg * 4 + ch.comments * 0.6 + freshness * 10,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);
  const hScrollStyle = {
    display: "flex",
    gap: 10,
    overflowX: "auto",
    paddingBottom: 6,
    scrollbarWidth: "none",
    WebkitOverflowScrolling: "touch",
    scrollSnapType: "x mandatory",
  };
  const miniCard = (r) => (
    <div
      key={r.id}
      onClick={() => openSelection(r.id, "pub")}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openSelection(r.id, "pub");
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Open recipe ${recTitle(r)}`}
      style={{
        flexShrink: 0,
        width: 150,
        scrollSnapAlign: "start",
        background: C.card,
        border: `1px solid ${C.bd}`,
        borderRadius: 10,
        overflow: "hidden",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = C.am + "88")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.bd)}
    >
      {r.photo ? (
        <img
          src={r.photo}
          alt={recTitle(r)}
          style={{ width: "100%", height: 80, objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            height: 70,
            background: C.dim,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
          }}
        >
          {ME[r.meatType] || "🍽️"}
        </div>
      )}
      <div style={{ padding: "6px 8px" }}>
        <div
          style={{
            fontWeight: 600,
            fontSize: 11,
            color: C.tx,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            lineHeight: 1.3,
          }}
        >
          {recTitle(r)}
        </div>
        <div style={{ fontSize: 10, color: C.mu, marginTop: 2 }}>
          ⏱{r.timeMinutes}m · ❤️{r.likes?.length || 0}
        </div>
      </div>
    </div>
  );
  return (
    <div style={{ marginBottom: 16 }}>
      {recOfDay && (
        <div
          onClick={() => openSelection(recOfDay.id, "pub")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openSelection(recOfDay.id, "pub");
            }
          }}
          role="button"
          tabIndex={0}
          aria-label={`Open recipe of the day ${recTitle(recOfDay)}`}
          style={{
            background: `${C.am}12`,
            border: `1px solid ${C.am}33`,
            borderRadius: 14,
            padding: "16px 18px",
            marginBottom: 18,
            cursor: "pointer",
            display: "flex",
            gap: 14,
            alignItems: "center",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = `${C.am}20`)}
          onMouseLeave={(e) => (e.currentTarget.style.background = `${C.am}12`)}
        >
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: 10,
              overflow: "hidden",
              flexShrink: 0,
              background: C.dim,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {recOfDay.photo ? (
              <img
                src={recOfDay.photo}
                alt={recTitle(recOfDay)}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span style={{ fontSize: 34 }}>{ME[recOfDay.meatType] || "🍽️"}</span>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 10,
                color: C.am,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: 3,
              }}
            >
              ⭐ {pl ? "Przepis dnia" : "Recipe of the day"}
            </div>
            <div style={{ fontSize: 11, color: C.mu, marginBottom: 4, lineHeight: 1.4 }}>
              {t.homeSubRotD}
            </div>
            <div
              style={{
                fontFamily: FT,
                fontSize: 16,
                color: C.tx,
                fontWeight: 700,
                marginBottom: 4,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {recTitle(recOfDay)}
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 10, color: C.mu }}>👤 {recOfDay.authorName}</span>
              <span style={{ fontSize: 10, color: C.mu }}>⏱ {recOfDay.timeMinutes}m</span>
              <span style={{ fontSize: 10, color: C.rd }}>❤️ {recOfDay.likes?.length || 0}</span>
            </div>
          </div>
        </div>
      )}
      {topChefs.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: FT, fontSize: 14, color: C.tx, marginBottom: 4 }}>
            👨‍🍳 {pl ? "Odkryj naszych kucharzy" : "Top chefs"}
          </div>
          <div style={{ fontSize: 11, color: C.mu, marginBottom: 8, lineHeight: 1.4 }}>
            {t.homeSubChefs}
          </div>
          <div style={hScrollStyle}>
            {topChefs.map((ch, i) => (
              <div
                key={ch.id || ch.name}
                onClick={() => {
                  if (!ch.id) return;
                  setViewingUser({ id: ch.id, username: ch.name });
                }}
                style={{
                  flexShrink: 0,
                  width: 100,
                  scrollSnapAlign: "start",
                  background: C.card,
                  border: `1px solid ${C.bd}`,
                  borderRadius: 10,
                  padding: "10px 8px",
                  textAlign: "center",
                  cursor: ch.id ? "pointer" : "not-allowed",
                  opacity: ch.id ? 1 : 0.6,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = C.am + "77")}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.bd)}
              >
                <div style={{ fontSize: 26, marginBottom: 4 }}>
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "👤"}
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 11,
                    color: C.tx,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {ch.name}
                </div>
                <div style={{ fontSize: 9, color: C.mu, marginTop: 2 }}>
                  {ch.recipes} {pl ? "przepisów" : "recipes"}
                </div>
                <div style={{ fontSize: 9, color: C.rd }}>❤️ {ch.likes}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {newest.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontFamily: FT, fontSize: 14, color: C.tx, marginBottom: 4 }}>
            🆕 {pl ? "Najnowsze przepisy" : "Latest recipes"}
          </div>
          <div style={{ fontSize: 11, color: C.mu, marginBottom: 8, lineHeight: 1.4 }}>
            {t.homeSubNew}
          </div>
          <div style={hScrollStyle}>{newest.map((r) => miniCard(r))}</div>
        </div>
      )}
      {HOME_FEED_CAT_ROWS.map((cat) => {
        const lab = pl ? cat.label.pl : cat.label.en;
        const catPub = pub
          .filter((r) =>
            cat.timeLt
              ? r.timeMinutes <= cat.timeLt
              : cat.kw.some(
                  (kw) =>
                    (r.title || "").toLowerCase().includes(kw) ||
                    (r.titleEN || "").toLowerCase().includes(kw) ||
                    (r.tags || []).some((tg) => tg.toLowerCase().includes(kw))
                )
          )
          .slice(0, 12);
        if (catPub.length < 2) return null;
        return (
          <div key={lab} style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: FT, fontSize: 13, color: C.tx, marginBottom: 4 }}>{lab}</div>
            <div style={{ fontSize: 11, color: C.mu, marginBottom: 6, lineHeight: 1.4 }}>
              {t.homeSubCat}
            </div>
            <div style={hScrollStyle}>{catPub.map((r) => miniCard(r))}</div>
          </div>
        );
      })}
    </div>
  );
}
