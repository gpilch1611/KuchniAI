import { useEffect, useState } from "react";
import { FB, FT, ME, TIERS } from "../constants.js";
import FamilySpace from "../components/FamilySpace.jsx";
import {
  getTier,
  tierOf,
  getCommunityLimitsByTier,
  gId,
  mergeRealtimeMessages,
  getTabButtonStyle,
} from "../utils/coreHelpers.js";
import { getGroups, saveGroups, getJoined, saveJoined } from "../lib/communityGroupsLocal.js";
import {
  createCommunityGroup,
  getCommunityGroupMessages,
  getCommunityGroups,
  joinCommunityGroup,
  leaveCommunityGroup,
  sendCommunityGroupMessage,
  subscribeCommunityGroupChat,
  unsubscribeCommunityGroupChat,
  getSocialModuleStatus,
} from "../services/social.js";

export default function CommunityView({ C, t, lang, sess, pub, priv }) {
  const pl = lang === "pl";
  const tier = getTier(sess);
  const tl = tierOf(tier, TIERS);
  const communityLimits = getCommunityLimitsByTier(tier, TIERS);
  const [tab, setTab] = useState("groups");
  const [groups, setGroups] = useState(getGroups);
  const [joined, setJoined] = useState(getJoined);
  const [newGrpName, setNewGrpName] = useState("");
  const [newGrpType, setNewGrpType] = useState("public");
  const [newGrpIcon, setNewGrpIcon] = useState("🍽️");
  const [showCreate, setShowCreate] = useState(false);
  const [selGroup, setSelGroup] = useState(null);
  const [grpTab, setGrpTab] = useState("recipes");
  const [grpChatMsgs, setGrpChatMsgs] = useState([]);
  const [grpChatIn, setGrpChatIn] = useState("");
  const [grpChatLoading, setGrpChatLoading] = useState(false);
  const [communityStatus, setCommunityStatus] = useState(() =>
    getSocialModuleStatus("community_groups")
  );
  const [communityChatStatus, setCommunityChatStatus] = useState(() =>
    getSocialModuleStatus("community_group_chat")
  );
  const [communityMsg, setCommunityMsg] = useState(null);
  const tabS = (id) => getTabButtonStyle(C, tab === id);
  useEffect(() => {
    if (!communityMsg?.text) return;
    const to = setTimeout(() => setCommunityMsg(null), 3500);
    return () => clearTimeout(to);
  }, [communityMsg]);
  useEffect(() => {
    if (!selGroup?.id) return;
    const fresh = groups.find((g) => g.id === selGroup.id);
    if (fresh) setSelGroup(fresh);
  }, [groups, selGroup?.id]);
  useEffect(() => {
    if (grpTab !== "chat" || !selGroup?.id || !sess?.id) return;
    let alive = true;
    setGrpChatLoading(true);
    (async () => {
      try {
        const data = await getCommunityGroupMessages(selGroup.id);
        if (alive) {
          setGrpChatMsgs(data);
          setCommunityChatStatus(getSocialModuleStatus("community_group_chat"));
        }
      } catch {
        if (alive) {
          setGrpChatMsgs([]);
          setCommunityChatStatus(getSocialModuleStatus("community_group_chat"));
        }
      } finally {
        if (alive) setGrpChatLoading(false);
      }
    })();
    const sub = subscribeCommunityGroupChat(selGroup.id, (msg) =>
      setGrpChatMsgs((prev) => mergeRealtimeMessages(prev, [msg], 320))
    );
    return () => {
      alive = false;
      unsubscribeCommunityGroupChat(sub);
    };
  }, [grpTab, selGroup?.id, sess?.id]);
  const sendGroupChat = async () => {
    if (!grpChatIn.trim() || !selGroup?.id || !sess?.id) return;
    if (!joined.includes(selGroup.id)) return;
    const text = grpChatIn.trim().slice(0, 500);
    setGrpChatIn("");
    try {
      await sendCommunityGroupMessage(selGroup.id, sess.id, sess.username, text);
      setCommunityChatStatus(getSocialModuleStatus("community_group_chat"));
      setCommunityMsg({
        type: "ok",
        text: pl ? "Wiadomość grupowa wysłana." : "Group message sent.",
      });
    } catch {
      setCommunityChatStatus(getSocialModuleStatus("community_group_chat"));
      setCommunityMsg({
        type: "err",
        text: pl ? "Nie udało się wysłać wiadomości grupowej." : "Failed to send group message.",
      });
      setGrpChatMsgs((prev) =>
        mergeRealtimeMessages(
          prev,
          [
            {
              id: gId(),
              groupId: selGroup.id,
              userId: sess.id,
              userName: sess.username,
              text,
              createdAt: new Date().toISOString(),
            },
          ],
          320
        )
      );
    }
  };
  useEffect(() => {
    if (!sess?.id) return;
    (async () => {
      try {
        const remote = await getCommunityGroups();
        setGroups(remote);
        saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus("community_groups"));
        const j = remote.filter((g) => (g.memberUserIds || []).includes(sess.id)).map((g) => g.id);
        setJoined(j);
        saveJoined(j);
      } catch {
        setCommunityStatus(getSocialModuleStatus("community_groups"));
      }
    })();
  }, [sess?.id]);
  const myJoined = joined.length;
  const myCreated = groups.filter(
    (g) =>
      (g.createdById && g.createdById === sess?.id) ||
      (!g.createdById && g.createdBy === sess?.username)
  ).length;
  const canCreate = communityLimits.canCreate && myCreated < communityLimits.maxCreated;
  const joinGroup = async (id) => {
    if (joined.includes(id)) return;
    const g = groups.find((x) => x.id === id);
    if (!g) return;
    if (myJoined >= communityLimits.maxJoined) {
      setCommunityMsg({
        type: "err",
        text: pl
          ? `Możesz należeć do maksymalnie ${communityLimits.maxJoined} grup jednocześnie`
          : `You can join up to ${communityLimits.maxJoined} groups at a time`,
      });
      return;
    }
    const username = sess?.username || "?";
    try {
      if (sess?.id) {
        await joinCommunityGroup(id, sess.id, username);
        const remote = await getCommunityGroups();
        setGroups(remote);
        saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus("community_groups"));
        const j = remote
          .filter((gr) => (gr.memberUserIds || []).includes(sess.id))
          .map((gr) => gr.id);
        setJoined(j);
        saveJoined(j);
        setCommunityMsg({ type: "ok", text: pl ? "Dołączono do grupy." : "Joined group." });
        return;
      }
    } catch {
      setCommunityStatus(getSocialModuleStatus("community_groups"));
      setCommunityMsg({
        type: "err",
        text: pl ? "Nie udało się dołączyć do grupy." : "Failed to join group.",
      });
    }
    const next = [...joined, id];
    saveJoined(next);
    setJoined(next);
    const updated = groups.map((x) => {
      if (x.id !== id) return x;
      const members = Array.from(new Set([...(x.members || []), username]));
      return { ...x, members };
    });
    saveGroups(updated);
    setGroups(updated);
    setCommunityMsg({
      type: "ok",
      text: pl ? "Dołączono do grupy (lokalnie)." : "Joined group (local).",
    });
  };
  const leaveGroup = async (id) => {
    const username = sess?.username || "?";
    try {
      if (sess?.id) {
        await leaveCommunityGroup(id, sess.id);
        const remote = await getCommunityGroups();
        setGroups(remote);
        saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus("community_groups"));
        const j = remote
          .filter((gr) => (gr.memberUserIds || []).includes(sess.id))
          .map((gr) => gr.id);
        setJoined(j);
        saveJoined(j);
        setCommunityMsg({ type: "ok", text: pl ? "Opuszczono grupę." : "Left group." });
        return;
      }
    } catch {
      setCommunityStatus(getSocialModuleStatus("community_groups"));
      setCommunityMsg({
        type: "err",
        text: pl ? "Nie udało się opuścić grupy." : "Failed to leave group.",
      });
    }
    const next = joined.filter((x) => x !== id);
    saveJoined(next);
    setJoined(next);
    const updated = groups.map((x) => {
      if (x.id !== id) return x;
      return { ...x, members: (x.members || []).filter((m) => m !== username) };
    });
    saveGroups(updated);
    setGroups(updated);
    setCommunityMsg({
      type: "ok",
      text: pl ? "Opuszczono grupę (lokalnie)." : "Left group (local).",
    });
  };
  const createGroup = async () => {
    if (!newGrpName.trim()) return;
    if (!canCreate) {
      setCommunityMsg({
        type: "err",
        text: pl
          ? `Tworzenie grup wymaga planu z funkcją społeczności (${communityLimits.maxCreated} własnych grup)`
          : `Group creation requires a social-enabled plan (${communityLimits.maxCreated} own groups)`,
      });
      return;
    }
    try {
      if (sess?.id) {
        await createCommunityGroup(
          sess.id,
          sess.username,
          newGrpName.trim(),
          newGrpType,
          newGrpIcon
        );
        const remote = await getCommunityGroups();
        setGroups(remote);
        saveGroups(remote);
        setCommunityStatus(getSocialModuleStatus("community_groups"));
        const j = remote
          .filter((gr) => (gr.memberUserIds || []).includes(sess.id))
          .map((gr) => gr.id);
        setJoined(j);
        saveJoined(j);
        setNewGrpName("");
        setShowCreate(false);
        setCommunityMsg({ type: "ok", text: pl ? "Grupa utworzona." : "Group created." });
        return;
      }
    } catch {
      setCommunityStatus(getSocialModuleStatus("community_groups"));
      setCommunityMsg({
        type: "err",
        text: pl ? "Nie udało się utworzyć grupy." : "Failed to create group.",
      });
    }
    const g = {
      id: gId(),
      icon: newGrpIcon,
      name: newGrpName.trim(),
      desc: "",
      type: newGrpType,
      members: [sess?.username || "?"],
      createdBy: sess?.username,
      ts: Date.now(),
    };
    const updated = [...groups, g];
    saveGroups(updated);
    setGroups(updated);
    const next = [...joined, g.id];
    saveJoined(next);
    setJoined(next);
    setNewGrpName("");
    setShowCreate(false);
    setCommunityMsg({
      type: "ok",
      text: pl ? "Grupa utworzona lokalnie." : "Group created locally.",
    });
  };
  const myGroups = groups.filter((g) => joined.includes(g.id));
  return (
    <div
      style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", color: C.tx }}
    >
      {/* Family space banner for private Family tier */}
      {tl.family && (
        <div
          style={{
            background: `${C.pu}15`,
            borderBottom: `1px solid ${C.pu}33`,
            padding: "6px 14px",
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 14 }}>🏠</span>
          <span style={{ fontSize: 12, color: C.pu, fontWeight: 700 }}>
            {pl
              ? "Prywatna Przestrzeń Rodziny jest dostępna w zakładce niżej"
              : "Private Family Space is available in the tab below"}
          </span>
        </div>
      )}
      <div
        style={{
          display: "flex",
          borderBottom: `1px solid ${C.bd}`,
          flexShrink: 0,
          padding: "0 12px",
          background: C.card,
          overflowX: "auto",
        }}
      >
        {[
          [`🏘️ ${pl ? "Grupy" : "Groups"}`, "groups"],
          ...(tl.family ? [[`🏠 ${pl ? "Rodzina" : "Family"}`, "fam"]] : []),
        ].map(([lb, id]) => (
          <button key={id} onClick={() => setTab(id)} style={tabS(id)}>
            {lb}
          </button>
        ))}
      </div>
      {(communityStatus?.mode === "degraded" || communityChatStatus?.mode === "degraded") && (
        <div
          style={{
            background: `${C.rd}12`,
            borderBottom: `1px solid ${C.rd}33`,
            padding: "6px 14px",
            fontSize: 11,
            color: C.rd,
          }}
        >
          {pl
            ? "Tryb awaryjny społeczności: część funkcji może działać lokalnie lub być ograniczona."
            : "Community degraded mode: some features may be local-only or limited."}
        </div>
      )}
      {!!communityMsg?.text && (
        <div
          style={{
            background: communityMsg.type === "err" ? `${C.rd}12` : `${C.gr}12`,
            borderBottom: `1px solid ${communityMsg.type === "err" ? C.rd : C.gr}33`,
            padding: "6px 14px",
            fontSize: 11,
            color: communityMsg.type === "err" ? C.rd : C.gr,
          }}
        >
          {communityMsg.text}
        </div>
      )}

      {tab === "groups" && selGroup && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div
            style={{
              background: C.dim,
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              borderBottom: `1px solid ${C.bd}`,
              flexShrink: 0,
            }}
          >
            <button
              onClick={() => {
                setSelGroup(null);
                setGrpTab("recipes");
              }}
              style={{
                background: `${C.am}18`,
                color: C.am,
                border: `1px solid ${C.am}44`,
                borderRadius: 7,
                padding: "5px 10px",
                cursor: "pointer",
                fontSize: 12,
                fontFamily: FB,
                fontWeight: 600,
              }}
            >
              ← Wróć
            </button>
            <span style={{ fontSize: 20 }}>{selGroup.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 14, color: C.tx }}>{selGroup.name}</div>
              <div style={{ fontSize: 10, color: C.mu }}>
                {selGroup.members?.length || 0} {pl ? "członków" : "members"} ·{" "}
                {selGroup.type === "private" ? "🔒 Prywatna" : "🌍 Publiczna"}
              </div>
            </div>
          </div>
          <div
            style={{
              display: "flex",
              borderBottom: `1px solid ${C.bd}`,
              flexShrink: 0,
              background: C.card,
            }}
          >
            {[
              [pl ? "📖 Przepisy" : "📖 Recipes", "recipes"],
              [pl ? "💬 Chat grupy" : "💬 Group chat", "chat"],
              [pl ? "👥 Członkowie" : "👥 Members", "members"],
            ].map(([lb, id]) => (
              <button
                key={id}
                onClick={() => setGrpTab(id)}
                style={{
                  flex: 1,
                  padding: "8px",
                  background: "none",
                  border: "none",
                  borderBottom: `2px solid ${grpTab === id ? C.am : "transparent"}`,
                  color: grpTab === id ? C.am : C.mu,
                  cursor: "pointer",
                  fontSize: 11,
                  fontWeight: 600,
                  fontFamily: FB,
                }}
              >
                {lb}
              </button>
            ))}
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "14px 16px" }}>
            {grpTab === "recipes" &&
              (() => {
                const grpRecipes = (pub || [])
                  .filter((r) => (selGroup.members || []).includes(r.authorName))
                  .slice(0, 20);
                if (grpRecipes.length === 0)
                  return (
                    <div
                      style={{ textAlign: "center", color: C.mu, padding: "40px 0", fontSize: 13 }}
                    >
                      {pl ? "Brak przepisów w tej grupie." : "No recipes in this group yet."}
                    </div>
                  );
                return (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))",
                      gap: 8,
                    }}
                  >
                    {grpRecipes.map((r) => (
                      <div
                        key={r.id}
                        style={{
                          background: C.card,
                          border: `1px solid ${C.bd}`,
                          borderRadius: 10,
                          overflow: "hidden",
                        }}
                      >
                        {r.photo ? (
                          <img
                            src={r.photo}
                            alt=""
                            style={{ width: "100%", height: 80, objectFit: "cover" }}
                          />
                        ) : (
                          <div
                            style={{
                              height: 60,
                              background: C.dim,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: 24,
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
                            }}
                          >
                            {r.title}
                          </div>
                          <div style={{ fontSize: 10, color: C.mu }}>
                            {r.authorName} · {r.timeMinutes}m
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            {grpTab === "chat" && (
              <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
                {!joined.includes(selGroup.id) ? (
                  <div
                    style={{ textAlign: "center", color: C.mu, padding: "40px 0", fontSize: 13 }}
                  >
                    {pl ? "Dołącz do grupy, aby pisać na czacie." : "Join this group to use chat."}
                  </div>
                ) : (
                  <>
                    <div
                      style={{
                        flex: 1,
                        overflowY: "auto",
                        maxHeight: 280,
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        paddingBottom: 8,
                      }}
                    >
                      {grpChatLoading && (
                        <div
                          style={{
                            textAlign: "center",
                            color: C.mu,
                            fontSize: 12,
                            padding: "10px 0",
                          }}
                        >
                          ⏳
                        </div>
                      )}
                      {!grpChatLoading && grpChatMsgs.length === 0 && (
                        <div
                          style={{
                            textAlign: "center",
                            color: C.mu,
                            fontSize: 12,
                            padding: "16px 0",
                          }}
                        >
                          {pl
                            ? "Brak wiadomości. Napisz pierwszą!"
                            : "No messages yet. Be the first!"}
                        </div>
                      )}
                      {grpChatMsgs.map((m) => (
                        <div
                          key={m.id}
                          style={{
                            alignSelf: m.userId === sess?.id ? "flex-end" : "flex-start",
                            maxWidth: "82%",
                            background: m.userId === sess?.id ? `${C.am}22` : C.dim,
                            border: `1px solid ${m.userId === sess?.id ? C.am + "55" : C.bd}`,
                            borderRadius: 10,
                            padding: "7px 9px",
                          }}
                        >
                          <div
                            style={{ fontSize: 10, color: C.mu, marginBottom: 2, fontWeight: 600 }}
                          >
                            {m.userName}
                          </div>
                          <div
                            style={{
                              fontSize: 12,
                              color: C.tx,
                              lineHeight: 1.45,
                              whiteSpace: "pre-wrap",
                            }}
                          >
                            {m.text}
                          </div>
                          <div
                            style={{ fontSize: 9, color: C.mu, marginTop: 3, textAlign: "right" }}
                          >
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        paddingTop: 8,
                        borderTop: `1px solid ${C.bd}`,
                      }}
                    >
                      <textarea
                        value={grpChatIn}
                        onChange={(e) => setGrpChatIn(e.target.value)}
                        maxLength={500}
                        placeholder={pl ? "Napisz wiadomość..." : "Write a message..."}
                        style={{
                          flex: 1,
                          background: C.inp,
                          color: C.tx,
                          border: `1px solid ${C.bd}`,
                          borderRadius: 8,
                          padding: "7px 9px",
                          fontSize: 12,
                          fontFamily: FB,
                          resize: "none",
                          minHeight: 52,
                          outline: "none",
                        }}
                      />
                      <button
                        onClick={sendGroupChat}
                        disabled={!grpChatIn.trim()}
                        style={{
                          background: grpChatIn.trim() ? C.am : C.dim,
                          color: grpChatIn.trim() ? "#000" : C.mu,
                          border: "none",
                          borderRadius: 8,
                          padding: "8px 12px",
                          cursor: grpChatIn.trim() ? "pointer" : "default",
                          fontWeight: 700,
                          fontSize: 12,
                          fontFamily: FB,
                        }}
                      >
                        ➤
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            {grpTab === "members" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {(selGroup.members || []).length === 0 ? (
                  <div
                    style={{ color: C.mu, fontSize: 13, textAlign: "center", padding: "20px 0" }}
                  >
                    {pl ? "Brak członków" : "No members yet"}
                  </div>
                ) : (
                  (selGroup.members || []).map((m, i) => (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "7px 10px",
                        background: C.dim,
                        borderRadius: 8,
                      }}
                    >
                      <span style={{ fontSize: 16 }}>👤</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: C.tx }}>{m}</span>
                      {selGroup.createdBy === m && (
                        <span
                          style={{
                            fontSize: 9,
                            background: `${C.am}22`,
                            color: C.am,
                            borderRadius: 4,
                            padding: "1px 5px",
                            fontWeight: 700,
                          }}
                        >
                          ADMIN
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
      {tab === "groups" && !selGroup && (
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 14,
            }}
          >
            <span style={{ fontFamily: FT, color: C.am, fontSize: 18 }}>
              🏘️ {pl ? "Grupy kulinarne" : "Culinary Groups"}
            </span>
            {canCreate && (
              <button
                onClick={() => setShowCreate((v) => !v)}
                style={{
                  background: `${C.am}18`,
                  color: C.am,
                  border: `1px solid ${C.am}44`,
                  borderRadius: 7,
                  padding: "5px 12px",
                  cursor: "pointer",
                  fontSize: 12,
                  fontFamily: FB,
                  fontWeight: 600,
                }}
              >
                + {pl ? "Utwórz grupę" : "Create group"}
              </button>
            )}
          </div>
          {/* Tier info */}
          <div
            style={{
              background: `${C.bl}10`,
              border: `1px solid ${C.bl}22`,
              borderRadius: 8,
              padding: "7px 11px",
              fontSize: 11,
              color: C.mu,
              marginBottom: 14,
            }}
          >
            {pl ? "Możesz dołączyć do max " : "You can join up to "}
            <strong style={{ color: C.tx }}>{communityLimits.maxJoined}</strong>
            {pl ? " grup jednocześnie" : " groups at once"}
            {". "}
            {canCreate ? (
              <span style={{ color: C.gr }}>
                {pl
                  ? `Możesz stworzyć ${communityLimits.maxCreated} własn${communityLimits.maxCreated === 1 ? "ą" : "e"} grup${communityLimits.maxCreated === 1 ? "ę" : "y"}`
                  : `You can create up to ${communityLimits.maxCreated} own groups`}
              </span>
            ) : myCreated >= communityLimits.maxCreated && communityLimits.maxCreated > 0 ? (
              <span style={{ color: C.am }}>
                {pl
                  ? "Masz już maksymalną liczbę własnych grup"
                  : "You reached your own-group limit"}
              </span>
            ) : (
              <span style={{ color: C.mu }}>
                {pl
                  ? "Tworzenie grup niedostępne w tym planie"
                  : "Group creation unavailable for this plan"}
              </span>
            )}
          </div>
          {/* Create group form */}
          {showCreate && (
            <div
              style={{
                background: C.dim,
                border: `1px solid ${C.bd}`,
                borderRadius: 10,
                padding: "14px",
                marginBottom: 16,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 13, color: C.tx, marginBottom: 10 }}>
                {pl ? "Nowa grupa" : "New group"}
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                <select
                  value={newGrpIcon}
                  onChange={(e) => setNewGrpIcon(e.target.value)}
                  style={{
                    background: C.inp,
                    color: C.tx,
                    border: `1px solid ${C.bd}`,
                    borderRadius: 6,
                    padding: "5px",
                    fontSize: 18,
                    cursor: "pointer",
                    width: 50,
                  }}
                >
                  {[
                    "🍕",
                    "🍣",
                    "🥩",
                    "🥗",
                    "🍰",
                    "🍜",
                    "🍔",
                    "🌮",
                    "🍱",
                    "🥘",
                    "🍲",
                    "🧆",
                    "🥪",
                    "🌍",
                    "👨‍🍳",
                  ].map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
                <input
                  value={newGrpName}
                  onChange={(e) => setNewGrpName(e.target.value)}
                  placeholder={pl ? "Nazwa grupy..." : "Group name..."}
                  style={{
                    flex: 1,
                    background: C.inp,
                    color: C.tx,
                    border: `1px solid ${C.bd}`,
                    borderRadius: 6,
                    padding: "5px 8px",
                    fontSize: 13,
                    fontFamily: FB,
                    outline: "none",
                  }}
                />
              </div>
              <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                {[
                  ["public", pl ? "🌍 Publiczna" : "🌍 Public"],
                  ["private", pl ? "🔒 Prywatna" : "🔒 Private"],
                ].map(([v, lb]) => (
                  <button
                    key={v}
                    onClick={() => setNewGrpType(v)}
                    style={{
                      flex: 1,
                      background: newGrpType === v ? `${C.am}22` : C.dim,
                      color: newGrpType === v ? C.am : C.mu,
                      border: `1px solid ${newGrpType === v ? C.am + "44" : C.bd}`,
                      borderRadius: 6,
                      padding: "5px",
                      cursor: "pointer",
                      fontSize: 12,
                      fontFamily: FB,
                    }}
                  >
                    {lb}
                  </button>
                ))}
              </div>
              <button
                onClick={createGroup}
                disabled={!newGrpName.trim()}
                style={{
                  width: "100%",
                  background: newGrpName.trim() ? C.am : C.dim,
                  color: newGrpName.trim() ? "#000" : C.mu,
                  border: "none",
                  borderRadius: 7,
                  padding: "7px",
                  cursor: newGrpName.trim() ? "pointer" : "default",
                  fontWeight: 700,
                  fontSize: 13,
                  fontFamily: FB,
                }}
              >
                {pl ? "Utwórz" : "Create"}
              </button>
            </div>
          )}
          {/* My groups */}
          {myGroups.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  color: C.mu,
                  fontSize: 10,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: 8,
                }}
              >
                {pl ? "Moje grupy" : "My groups"}
              </div>
              {myGroups.map((g) => (
                <div
                  key={g.id}
                  style={{
                    background: `${C.pu}12`,
                    border: `1px solid ${C.pu}33`,
                    borderRadius: 10,
                    padding: "10px 13px",
                    marginBottom: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ fontSize: 22 }}>{g.icon}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 13, color: C.tx }}>{g.name}</div>
                    <div style={{ fontSize: 10, color: C.mu }}>
                      {g.members?.length || 1} {pl ? "członków" : "members"} ·{" "}
                      {g.type === "private"
                        ? pl
                          ? "🔒 Prywatna"
                          : "🔒 Private"
                        : pl
                          ? "🌍 Publiczna"
                          : "🌍 Public"}
                    </div>
                  </div>
                  <button
                    onClick={() => leaveGroup(g.id)}
                    style={{
                      background: `${C.rd}18`,
                      color: C.rd,
                      border: `1px solid ${C.rd}33`,
                      borderRadius: 6,
                      padding: "3px 9px",
                      cursor: "pointer",
                      fontSize: 11,
                      fontFamily: FB,
                    }}
                  >
                    {pl ? "Opuść" : "Leave"}
                  </button>
                </div>
              ))}
            </div>
          )}
          {/* All groups */}
          <div
            style={{
              color: C.mu,
              fontSize: 10,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 8,
            }}
          >
            {pl ? "Wszystkie grupy" : "All groups"}
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))",
              gap: 10,
            }}
          >
            {groups
              .filter((g) => g.type === "public" || joined.includes(g.id))
              .map((g) => {
                const isJoined = joined.includes(g.id);
                return (
                  <div
                    key={g.id}
                    style={{
                      background: C.dim,
                      border: `1px solid ${isJoined ? C.am + "44" : C.bd}`,
                      borderRadius: 12,
                      padding: "13px",
                      cursor: "pointer",
                      transition: "all .15s",
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.borderColor = isJoined ? C.am : C.am + "77")
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.borderColor = isJoined ? C.am + "44" : C.bd)
                    }
                    onClick={() => {
                      setSelGroup(g);
                      setGrpTab("recipes");
                    }}
                  >
                    <div style={{ fontSize: 28, marginBottom: 5 }}>{g.icon}</div>
                    <div style={{ fontWeight: 700, color: C.tx, fontSize: 13, marginBottom: 2 }}>
                      {g.name}
                    </div>
                    <div style={{ color: C.mu, fontSize: 10, marginBottom: 8 }}>
                      {g.members?.length || 0} {pl ? "os." : "mbrs"}{" "}
                      {g.type === "private" ? "🔒" : ""}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        isJoined ? leaveGroup(g.id) : joinGroup(g.id);
                      }}
                      style={{
                        width: "100%",
                        background: isJoined ? `${C.gr}18` : C.am,
                        color: isJoined ? C.gr : "#000",
                        border: `1px solid ${isJoined ? C.gr + "44" : "transparent"}`,
                        borderRadius: 8,
                        padding: "4px",
                        cursor: "pointer",
                        fontSize: 11,
                        fontWeight: 700,
                        fontFamily: FB,
                      }}
                    >
                      {isJoined ? (pl ? "✓ Dołączyłeś" : "✓ Joined") : pl ? "Dołącz" : "Join"}
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {tab === "fam" && tl.family && sess && (
        <FamilySpace C={C} t={t} sess={sess} priv={priv || []} />
      )}
    </div>
  );
}
