import { useEffect, useState } from "react";
import { FB, FT, ME } from "../constants.js";
import { gId } from "../utils/coreHelpers.js";
import { getGam, saveGam } from "../lib/gamState.js";
import { getBattle, getBattleSubs, saveBattleSubs } from "../lib/battleLocal.js";
import { getBattleSubmissions, submitToBattle, voteBattleSubmission } from "../services/recipes.js";

const BATTLE_HINT_KEY = "kai_battle_hint_seen";

export default function RecipeBattlesView({ C, lang, sess, priv, pub }) {
  const pl = lang === "pl";
  const [battle] = useState(getBattle);
  const [subs, setSubs] = useState([]);
  const [, setSubsLoading] = useState(true);
  const [battleMsg, setBattleMsg] = useState(null);
  const mySub = subs.find((s) => s.userId === sess?.id);
  const daysLeft = battle?.endDate
    ? Math.max(0, Math.ceil((new Date(battle.endDate) - Date.now()) / 86400000))
    : 0;
  const [hintSeen, setHintSeen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(BATTLE_HINT_KEY) || "{}");
    } catch {
      return {};
    }
  });
  useEffect(() => {
    setSubsLoading(true);
    getBattleSubmissions()
      .then((d) => {
        setSubs(d);
        setSubsLoading(false);
      })
      .catch(() => {
        setSubs(getBattleSubs());
        setSubsLoading(false);
      });
  }, []);
  const vote = async (subId) => {
    if (!sess) return;
    try {
      const newVotes = await voteBattleSubmission(subId, sess.id);
      setSubs((prev) => prev.map((s) => (s.id === subId ? { ...s, votes: newVotes } : s)));
    } catch {
      const next = subs.map((s) => ({
        ...s,
        votes:
          s.id === subId
            ? (s.votes || []).includes(sess.id)
              ? s.votes
              : (s.votes || []).concat(sess.id)
            : (s.votes || []).filter((v) => v !== sess.id),
      }));
      setSubs(next);
    }
    const g = getGam();
    const nextGam = { ...g, battleVotes: (g.battleVotes || 0) + 1 };
    saveGam(nextGam);
    setBattleMsg({
      type: "ok",
      text: pl
        ? "Dzięki za głos! Chcesz też obserwować autora?"
        : "Thanks for voting! Maybe follow the author too?",
    });
  };
  const submit = async (recId) => {
    if (!sess || mySub) return;
    const rec = priv.find((r) => r.id === recId) || pub.find((r) => r.id === recId);
    if (!rec) return;
    try {
      const s = await submitToBattle(sess.id, sess.username, rec.id, rec.title, rec.photo || null);
      setSubs((prev) => [...prev, s]);
    } catch {
      const s = {
        id: gId(),
        userId: sess.id,
        username: sess.username,
        recipeId: rec.id,
        title: rec.title,
        photo: rec.photo || null,
        ts: Date.now(),
        votes: [],
      };
      const next = [...subs, s];
      saveBattleSubs(next);
      setSubs(next);
    }
    const g = getGam();
    const nextGam = { ...g, battleParticipations: (g.battleParticipations || 0) + 1 };
    saveGam(nextGam);
    setBattleMsg({
      type: "ok",
      text: pl
        ? "Przepis zgłoszony! Następny krok: oddaj głos na 3 inne przepisy."
        : "Submission sent! Next step: vote for 3 other recipes.",
    });
  };
  const sorted = [...subs].sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0));
  return (
    <div
      style={{
        flex: 1,
        overflowY: "auto",
        padding: "20px 24px",
        color: C.tx,
        maxWidth: 700,
        margin: "0 auto",
        width: "100%",
      }}
    >
      <h2 style={{ fontFamily: FT, fontSize: 22, color: C.am, marginBottom: 4 }}>
        ⚔️ {pl ? "Pojedynki przepisów" : "Recipe Battles"}
      </h2>
      <div style={{ color: C.mu, fontSize: 12, marginBottom: 18 }}>
        {pl ? "Cotygodniowe wyzwania kulinarne" : "Weekly culinary challenges"}
      </div>
      {!battle || !battle.title ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: C.mu }}>
          <div style={{ fontSize: 52, marginBottom: 12 }}>⚔️</div>
          <div style={{ fontSize: 18, fontFamily: FT, color: C.tx, marginBottom: 6 }}>
            {pl ? "Brak aktywnego wyzwania" : "No active challenge"}
          </div>
          <div style={{ fontSize: 13, color: C.mu }}>
            {pl
              ? "Admin ogłosi kolejne wyzwanie wkrótce!"
              : "The admin will announce the next challenge soon!"}
          </div>
        </div>
      ) : (
        <div>
          {!!battleMsg?.text && (
            <div
              style={{
                background: battleMsg.type === "ok" ? `${C.gr}12` : `${C.rd}12`,
                border: `1px solid ${battleMsg.type === "ok" ? C.gr : C.rd}33`,
                borderRadius: 10,
                padding: "8px 12px",
                fontSize: 12,
                color: battleMsg.type === "ok" ? C.gr : C.rd,
                marginBottom: 10,
              }}
            >
              {battleMsg.text}
            </div>
          )}
          {daysLeft <= 2 && !mySub && !hintSeen?.[battle?.title] && (
            <div
              style={{
                background: `${C.rd}12`,
                border: `1px solid ${C.rd}33`,
                borderRadius: 10,
                padding: "8px 12px",
                fontSize: 12,
                color: C.rd,
                marginBottom: 10,
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                alignItems: "center",
              }}
            >
              <span>
                {pl
                  ? "Wyzwanie kończy się wkrótce - zgłoś przepis, żeby nie stracić serii!"
                  : "Challenge ends soon - submit a recipe to keep your streak alive!"}
              </span>
              <button
                type="button"
                onClick={() => {
                  const next = { ...(hintSeen || {}), [battle?.title || "default"]: 1 };
                  setHintSeen(next);
                  localStorage.setItem(BATTLE_HINT_KEY, JSON.stringify(next));
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: C.rd,
                  cursor: "pointer",
                  fontSize: 11,
                  textDecoration: "underline",
                }}
              >
                {pl ? "Ukryj" : "Hide"}
              </button>
            </div>
          )}
          <div
            style={{
              background: `${C.am}12`,
              border: `1px solid ${C.am}33`,
              borderRadius: 14,
              padding: "18px 20px",
              marginBottom: 20,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 10,
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 11,
                    color: C.am,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: 4,
                  }}
                >
                  {pl ? "Wyzwanie tygodnia" : "This week's challenge"}
                </div>
                <div style={{ fontFamily: FT, fontSize: 20, color: C.tx, marginBottom: 6 }}>
                  {battle.title}
                </div>
                {battle.desc && (
                  <div style={{ fontSize: 13, color: C.mu, lineHeight: 1.6 }}>{battle.desc}</div>
                )}
              </div>
              {battle.endDate && (
                <div
                  style={{
                    flexShrink: 0,
                    textAlign: "center",
                    background: daysLeft <= 1 ? `${C.rd}22` : `${C.gr}18`,
                    border: `1px solid ${daysLeft <= 1 ? `${C.rd}44` : `${C.gr}33`}`,
                    borderRadius: 10,
                    padding: "8px 14px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: FT,
                      fontSize: 22,
                      color: daysLeft <= 1 ? C.rd : C.gr,
                      fontWeight: 700,
                    }}
                  >
                    {daysLeft}
                  </div>
                  <div style={{ fontSize: 10, color: C.mu }}>{pl ? "dni" : "days"}</div>
                </div>
              )}
            </div>
            {sess && !mySub && priv.length > 0 && (
              <div style={{ marginTop: 14, borderTop: `1px solid ${C.am}22`, paddingTop: 14 }}>
                <div style={{ fontSize: 12, color: C.mu, marginBottom: 7 }}>
                  {pl ? "Zgłoś swój przepis:" : "Submit your recipe:"}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {priv.slice(0, 10).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => submit(r.id)}
                      style={{
                        background: C.dim,
                        border: `1px solid ${C.bd}`,
                        borderRadius: 20,
                        padding: "4px 11px",
                        cursor: "pointer",
                        fontSize: 11,
                        color: C.tx,
                        fontFamily: FB,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = C.am;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = C.bd;
                      }}
                    >
                      {ME[r.meatType] || "🍽️"} {r.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mySub && (
              <div
                style={{
                  marginTop: 12,
                  background: `${C.gr}12`,
                  border: `1px solid ${C.gr}33`,
                  borderRadius: 8,
                  padding: "7px 12px",
                  fontSize: 12,
                  color: C.gr,
                }}
              >
                ✓ {pl ? "Twój przepis" : "Your recipe"}: <strong>{mySub.title}</strong>
              </div>
            )}
            {!sess && (
              <div style={{ marginTop: 12, fontSize: 12, color: C.mu, textAlign: "center" }}>
                {pl ? "Zaloguj się, aby wziąć udział" : "Log in to participate"}
              </div>
            )}
          </div>
          {sorted.length > 0 && (
            <div>
              <div
                style={{
                  color: C.mu,
                  fontSize: 11,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: 10,
                }}
              >
                {pl ? "Wyniki" : "Submissions"} ({sorted.length})
              </div>
              {sorted.map((s, i) => {
                const hasVoted = (s.votes || []).includes(sess?.id);
                return (
                  <div
                    key={s.id}
                    style={{
                      background: i === 0 ? `${C.am}12` : C.dim,
                      border: `1px solid ${i === 0 ? `${C.am}33` : C.bd}`,
                      borderRadius: 10,
                      padding: "10px 14px",
                      marginBottom: 7,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <span
                      style={{
                        fontWeight: 800,
                        fontSize: 15,
                        color: i === 0 ? C.am : i === 1 ? "#C0C0C0" : i === 2 ? "#cd7f32" : C.mu,
                        minWidth: 22,
                      }}
                    >
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13,
                          color: C.tx,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {s.title}
                      </div>
                      <div style={{ fontSize: 10, color: C.mu }}>👤 {s.username}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => vote(s.id)}
                      disabled={!sess || s.userId === sess?.id}
                      style={{
                        background: hasVoted ? `${C.rd}22` : C.dim,
                        color: hasVoted ? C.rd : C.mu,
                        border: `1px solid ${hasVoted ? `${C.rd}44` : C.bd}`,
                        borderRadius: 7,
                        padding: "4px 10px",
                        cursor: sess && s.userId !== sess?.id ? "pointer" : "default",
                        fontSize: 12,
                        fontFamily: FB,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        flexShrink: 0,
                      }}
                    >
                      ❤️ <strong>{s.votes?.length || 0}</strong>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
