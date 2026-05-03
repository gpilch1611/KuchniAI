import { useEffect, useMemo, useState } from "react";
import { BADGES } from "../constants.js";
import { getStreakLeaderboard } from "../services/profile.js";
import {
  avgR,
  getTopRatedRecipes,
  getTopAuthorsByLikes,
  getTopLikedRecipes,
  getLeagueAuthors,
  getLeagueForLikes,
  getRankingMedalStyle,
  getTabButtonStyle,
} from "../utils/coreHelpers.js";
import { getGam } from "../lib/gamState.js";
import { getAuthorCardChrome, pickAuthorCardMeta } from "../lib/authorCardChrome.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";

function mergeRankingRowChrome(C, rowMeta, index, reducedMotion) {
  const medal = getRankingMedalStyle(C, index);
  const picked =
    rowMeta?.authorCardMeta != null ? pickAuthorCardMeta(rowMeta.authorCardMeta) : null;
  const hasChrome = Boolean(picked?.profileTheme && picked.profileTheme !== "none");
  if (!hasChrome) {
    return { rowStyle: medal, chrome: null };
  }
  const chrome = getAuthorCardChrome({ profileMeta: picked, C, density: "feed", reducedMotion });
  const rowStyle = {
    marginBottom: medal.marginBottom,
    padding: medal.padding,
    ...chrome.shell,
    position: "relative",
    overflow: "hidden",
  };
  return { rowStyle, chrome };
}

/** Ranking row: medal placement + optional author card theme from `pub`. */
function RankingChromeRow({ C, index, rowMeta, reducedMotion, children }) {
  const { rowStyle, chrome } = mergeRankingRowChrome(C, rowMeta, index, reducedMotion);
  const br = rowStyle.borderRadius != null ? rowStyle.borderRadius : 8;
  if (!chrome) {
    return <div style={rowStyle}>{typeof children === "function" ? children(null) : children}</div>;
  }
  return (
    <div style={rowStyle}>
      {chrome.shellOverlay && <div style={{ ...chrome.shellOverlay, borderRadius: br }} aria-hidden />}
      {chrome.glossOverlay && <div style={{ ...chrome.glossOverlay, borderRadius: br }} aria-hidden />}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          gap: 10,
          width: "100%",
          minWidth: 0,
        }}
      >
        {typeof children === "function" ? children(chrome) : children}
      </div>
    </div>
  );
}

const LEAGUES = [
  { id: "diamond", icon: "💎", name: { pl: "Diament", en: "Diamond" }, color: "#00d4ff", min: 100 },
  { id: "platinum", icon: "🔮", name: { pl: "Platyna", en: "Platinum" }, color: "#a78bfa", min: 50 },
  { id: "gold", icon: "🏆", name: { pl: "Złoto", en: "Gold" }, color: "#f59e0b", min: 20 },
  { id: "silver", icon: "🥈", name: { pl: "Srebro", en: "Silver" }, color: "#C0C0C0", min: 5 },
  { id: "bronze", icon: "🥉", name: { pl: "Brąz", en: "Bronze" }, color: "#cd7f32", min: 0 },
];

export default function RankingsView({ C, pub, lang }) {
  const pl = lang === "pl";
  const reducedMotion = usePrefersReducedMotion();
  const [tab, setTab] = useState("recipes");
  const [streakBoard, setStreakBoard] = useState([]);
  useEffect(() => {
    if (tab === "streaks") getStreakLeaderboard().then((d) => setStreakBoard(d)).catch(() => {});
  }, [tab]);
  const tabs = [
    ["recipes", pl ? "🏆 Przepisy" : "🏆 Recipes"],
    ["authors", pl ? "👤 Autorzy" : "👤 Authors"],
    ["likes", pl ? "❤️ Polubienia" : "❤️ Likes"],
    ["streaks", pl ? "🔥 Streaki" : "🔥 Streaks"],
    ["leagues", pl ? "🎖️ Ligi" : "🎖️ Leagues"],
    ["badges", pl ? "🏅 Odznaki" : "🏅 Badges"],
  ];
  const topRecipes = getTopRatedRecipes(pub, 20);
  const authors = getTopAuthorsByLikes(pub, 20);
  const topLikes = getTopLikedRecipes(pub, 20);
  const gam = getGam();
  const leagueAuthors = getLeagueAuthors(pub, LEAGUES).map((a) => ({
    ...a,
    league: a.league || getLeagueForLikes(0, LEAGUES),
  }));
  const authorCardMetaByAuthorId = useMemo(() => {
    const m = new Map();
    for (const r of pub || []) {
      const id = r?.authorId;
      if (!id || r?.authorCardMeta == null) continue;
      const picked = pickAuthorCardMeta(r.authorCardMeta);
      if (!picked?.profileTheme || picked.profileTheme === "none") continue;
      if (!m.has(id)) m.set(id, r.authorCardMeta);
    }
    return m;
  }, [pub]);
  const medal = ["🥇", "🥈", "🥉"];
  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", color: C.tx }}>
      <h2
        style={{
          fontFamily: "'Playfair Display',Georgia,serif",
          fontSize: 22,
          color: C.am,
          marginBottom: 16,
        }}
      >
        🏅 {pl ? "Rankingi" : "Rankings"}
      </h2>
      <div
        style={{
          display: "flex",
          gap: 0,
          borderBottom: `1px solid ${C.bd}`,
          marginBottom: 18,
          overflowX: "auto",
        }}
      >
        {tabs.map(([id, lb]) => (
          <button key={id} type="button" onClick={() => setTab(id)} style={getTabButtonStyle(C, tab === id)}>
            {lb}
          </button>
        ))}
      </div>
      {tab === "recipes" && (
        <div>
          <div style={{ color: C.mu, fontSize: 11, marginBottom: 12 }}>
            {pl ? "Najwyżej oceniane przepisy (min. 1 ocena)" : "Top rated recipes (min. 1 rating)"}
          </div>
          {topRecipes.length === 0 ? (
            <div style={{ color: C.mu, textAlign: "center", padding: 24 }}>{pl ? "Brak danych" : "No data"}</div>
          ) : (
            topRecipes.map((r, i) => (
              <RankingChromeRow key={r.id} C={C} index={i} rowMeta={r} reducedMotion={reducedMotion}>
                {(ch) => (
                  <>
                    <span style={{ fontSize: 18, minWidth: 24 }}>{medal[i] || `${i + 1}.`}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          ...(ch?.title || { color: C.tx }),
                        }}
                      >
                        {r.title}
                      </div>
                      <div style={{ fontSize: 11, color: ch?.tagMuted ?? C.mu }}>
                        👤{r.authorName} · {Object.keys(r.ratings || {}).length} {pl ? "ocen" : "ratings"}
                      </div>
                    </div>
                    <span
                      style={{
                        borderRadius: 6,
                        padding: "3px 8px",
                        fontWeight: 800,
                        fontSize: 13,
                        ...(ch?.ratingBadge || { background: C.am, color: "#000" }),
                      }}
                    >
                      ★{avgR(r.ratings)}
                    </span>
                  </>
                )}
              </RankingChromeRow>
            ))
          )}
        </div>
      )}
      {tab === "authors" && (
        <div>
          <div style={{ color: C.mu, fontSize: 11, marginBottom: 12 }}>
            {pl ? "Autorzy z największą liczbą polubień" : "Authors sorted by total likes"}
          </div>
          {authors.map((a, i) => {
            const ac = authorCardMetaByAuthorId.get(a.id);
            const rowMeta = ac ? { authorCardMeta: ac } : {};
            return (
              <RankingChromeRow key={a.id} C={C} index={i} rowMeta={rowMeta} reducedMotion={reducedMotion}>
                {(ch) => (
                  <>
                    <span style={{ fontSize: 18, minWidth: 24 }}>{medal[i] || `${i + 1}.`}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, ...(ch?.title || { color: C.tx }) }}>{a.name}</div>
                      <div style={{ fontSize: 11, color: ch?.tagMuted ?? C.mu }}>
                        📖 {a.recipes} {pl ? "przepisów" : "recipes"} · ❤️ {a.likes}
                      </div>
                    </div>
                    {a.ratings.length > 0 && (
                      <span
                        style={{
                          background: ch ? `${ch.tagMeat || C.bl}33` : `${C.bl}22`,
                          color: ch?.tagMeat || C.bl,
                          borderRadius: 6,
                          padding: "3px 8px",
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        ★{(a.ratings.reduce((s, v) => s + v, 0) / a.ratings.length).toFixed(1)}
                      </span>
                    )}
                  </>
                )}
              </RankingChromeRow>
            );
          })}
        </div>
      )}
      {tab === "likes" && (
        <div>
          <div style={{ color: C.mu, fontSize: 11, marginBottom: 12 }}>
            {pl ? "Przepisy z największą liczbą polubień" : "Most liked recipes"}
          </div>
          {topLikes
            .filter((r) => (r.likes?.length || 0) > 0)
            .map((r, i) => (
              <RankingChromeRow key={r.id} C={C} index={i} rowMeta={r} reducedMotion={reducedMotion}>
                {(ch) => (
                  <>
                    <span style={{ fontSize: 18, minWidth: 24 }}>{medal[i] || `${i + 1}.`}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          ...(ch?.title || { color: C.tx }),
                        }}
                      >
                        {r.title}
                      </div>
                      <div style={{ fontSize: 11, color: ch?.tagMuted ?? C.mu }}>👤{r.authorName}</div>
                    </div>
                    <span
                      style={{
                        background: `${C.rd}22`,
                        color: C.rd,
                        borderRadius: 6,
                        padding: "3px 8px",
                        fontWeight: 800,
                        fontSize: 13,
                      }}
                    >
                      ❤️{r.likes.length}
                    </span>
                  </>
                )}
              </RankingChromeRow>
            ))}
        </div>
      )}
      {tab === "streaks" && (
        <div>
          <div style={{ color: C.mu, fontSize: 11, marginBottom: 12 }}>
            {pl ? "Twój streak + globalny ranking" : "Your streak + global leaderboard"}
          </div>
          <div
            style={{
              background: C.dim,
              border: `1px solid ${C.bd}`,
              borderRadius: 12,
              padding: "16px",
              textAlign: "center",
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 40 }}>🔥</div>
            <div
              style={{
                fontFamily: "'Playfair Display',Georgia,serif",
                fontSize: 30,
                color: C.am,
                fontWeight: 700,
              }}
            >
              {gam.streak}
            </div>
            <div style={{ color: C.mu, fontSize: 13 }}>{pl ? "dni z rzędu" : "days in a row"}</div>
            <div style={{ marginTop: 8, fontSize: 12, color: C.mu }}>
              🍳 {pl ? "Łącznie:" : "Total:"} {gam.totalCooked}
            </div>
          </div>
          {streakBoard.length > 0 && (
            <div>
              <div
                style={{
                  color: C.mu,
                  fontSize: 10,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: 8,
                }}
              >
                {pl ? "Globalny ranking streakov" : "Global streak leaderboard"}
              </div>
              {streakBoard.map((u, i) => (
                <div key={u.id} style={getRankingMedalStyle(C, i)}>
                  <span style={{ fontSize: 16, minWidth: 22 }}>{medal[i] || `${i + 1}.`}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{u.username}</div>
                    <div style={{ fontSize: 11, color: C.mu }}>🍳 {u.total_cooked || 0}</div>
                  </div>
                  <span
                    style={{
                      background: `${C.am}22`,
                      color: C.am,
                      borderRadius: 6,
                      padding: "3px 8px",
                      fontWeight: 800,
                      fontSize: 13,
                    }}
                  >
                    🔥{u.streak}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {tab === "leagues" && (
        <div>
          <div style={{ color: C.mu, fontSize: 11, marginBottom: 14 }}>
            {pl ? "Ligi oparte na łącznej liczbie polubień przepisów" : "Leagues based on total recipe likes"}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
            {[...LEAGUES].reverse().map((l) => (
              <div
                key={l.id}
                style={{
                  background: `${l.color}18`,
                  border: `2px solid ${l.color}44`,
                  borderRadius: 10,
                  padding: "10px 16px",
                  textAlign: "center",
                  minWidth: 90,
                }}
              >
                <div style={{ fontSize: 28 }}>{l.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 12, color: l.color, marginTop: 3 }}>
                  {l.name[lang] || l.name.pl}
                </div>
                <div style={{ fontSize: 10, color: C.mu }}>
                  ≥{l.min} ❤️
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              color: C.mu,
              fontSize: 10,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            {pl ? "Autorzy według ligi" : "Authors by league"}
          </div>
          {leagueAuthors.length === 0 ? (
            <div style={{ color: C.mu, textAlign: "center", padding: 24 }}>{pl ? "Brak danych" : "No data"}</div>
          ) : (
            leagueAuthors.map((a, i) => {
              const ac = authorCardMetaByAuthorId.get(a.id);
              const rowMeta = ac ? { authorCardMeta: ac } : {};
              return (
                <RankingChromeRow key={a.id} C={C} index={i} rowMeta={rowMeta} reducedMotion={reducedMotion}>
                  {(ch) => (
                    <>
                      <span style={{ fontSize: 18, minWidth: 24 }}>{a.league.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, ...(ch?.title || { color: C.tx }) }}>{a.name}</div>
                        <div style={{ fontSize: 11, color: ch?.tagMuted ?? C.mu }}>
                          {a.league.name[lang] || a.league.name.pl}
                        </div>
                      </div>
                      <span
                        style={{
                          background: `${C.rd}22`,
                          color: C.rd,
                          borderRadius: 6,
                          padding: "3px 8px",
                          fontWeight: 800,
                          fontSize: 13,
                        }}
                      >
                        ❤️{a.likes}
                      </span>
                    </>
                  )}
                </RankingChromeRow>
              );
            })
          )}
        </div>
      )}
      {tab === "badges" && (
        <div>
          <div style={{ color: C.mu, fontSize: 11, marginBottom: 12 }}>{pl ? "Twoje odznaki" : "Your badges"}</div>
          {gam.badges?.length === 0 ? (
            <div style={{ color: C.mu, textAlign: "center", padding: 24 }}>
              {pl ? "Brak odznak. Gotuj, aby zdobywać!" : "No badges yet. Start cooking!"}
            </div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {BADGES.filter((b) => gam.badges?.includes(b.id)).map((b) => (
                <div
                  key={b.id}
                  style={{
                    background: `${C.am}18`,
                    border: `1px solid ${C.am}44`,
                    borderRadius: 10,
                    padding: "10px 14px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 28 }}>{b.icon}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.am, marginTop: 3 }}>{b.name}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
