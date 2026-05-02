import { useEffect, useRef, useState } from "react";
import { FB, ME } from "../constants.js";
import { Dv, Lb } from "./ui.jsx";
import {
  createFamilyCollection,
  getFamilyChat,
  getFamilyCollections,
  getFamilySharedRecipes,
  sendFamilyMessage,
} from "../services/social.js";
import { shareRecipeToFamily } from "../services/recipes.js";

export default function FamilySpace({ C, t, sess, priv }) {
  const [tab, setTab] = useState("chat");
  const [chat, setChat] = useState([]);
  const [cols, setCols] = useState([]);
  const [fPubs, setFPubs] = useState([]);
  const [msg, setMsg] = useState("");
  const [newCol, setNewCol] = useState("");
  const [ld, setLd] = useState(true);
  const famChatEndRef = useRef(null);
  useEffect(() => {
    (async () => {
      setChat(await getFamilyChat());
      setCols(await getFamilyCollections());
      setFPubs(await getFamilySharedRecipes());
      setLd(false);
    })();
  }, []);
  useEffect(() => {
    if (tab === "chat") famChatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, tab]);
  const sendMsg = async () => {
    if (!msg.trim()) return;
    const m = await sendFamilyMessage(sess.id, sess.username, msg.trim());
    setChat((c) => [...c, m]);
    setMsg("");
  };
  const createCol = async () => {
    if (!newCol.trim()) return;
    const c = await createFamilyCollection(sess.id, sess.username, newCol.trim());
    setCols((cc) => [c, ...cc]);
    setNewCol("");
  };
  const shareToFamily = async (r) => {
    await shareRecipeToFamily(sess.id, sess.username, r.id);
    setFPubs(await getFamilySharedRecipes());
  };
  const tabs = [
    ["chat", t.famChat],
    ["pubs", t.famPubs],
    ["cols", t.famCols],
  ];
  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column", color: C.tx }}>
      <div style={{ display: "flex", borderBottom: `1px solid ${C.bd}`, flexShrink: 0 }}>
        {tabs.map(([id, lb]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            style={{
              flex: 1,
              padding: "9px",
              background: "none",
              border: "none",
              borderBottom: `2px solid ${tab === id ? C.rd : "transparent"}`,
              color: tab === id ? C.rd : C.mu,
              cursor: "pointer",
              fontSize: 12,
              fontWeight: 600,
              fontFamily: FB,
            }}
          >
            {lb}
          </button>
        ))}
      </div>
      {ld ? (
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: C.mu,
          }}
        >
          ⏳
        </div>
      ) : tab === "chat" ? (
        <>
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {chat.length === 0 && (
              <div style={{ textAlign: "center", color: C.mu, padding: 20, fontSize: 13 }}>
                Bądź pierwszy! Napisz wiadomość. 👋
              </div>
            )}
            {chat.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.userId === sess.id ? "flex-end" : "flex-start",
                  maxWidth: "80%",
                }}
              >
                {m.userId !== sess.id && (
                  <div style={{ fontSize: 11, color: C.mu, marginBottom: 2 }}>👤 {m.userName}</div>
                )}
                <div
                  style={{
                    background: m.userId === sess.id ? `${C.rd}22` : C.dim,
                    border: `1px solid ${m.userId === sess.id ? `${C.rd}44` : C.bd}`,
                    borderRadius: 10,
                    padding: "8px 12px",
                    fontSize: 13,
                    lineHeight: 1.5,
                    color: C.tx,
                  }}
                >
                  {m.text}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: C.mu,
                    marginTop: 2,
                    textAlign: m.userId === sess.id ? "right" : "left",
                  }}
                >
                  {new Date(m.createdAt).toLocaleTimeString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            ))}
            <div ref={famChatEndRef} />
          </div>
          <div
            style={{
              padding: "10px 14px",
              borderTop: `1px solid ${C.bd}`,
              display: "flex",
              gap: 8,
              flexShrink: 0,
            }}
          >
            <input
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMsg()}
              placeholder={t.famMsg}
              style={{
                flex: 1,
                background: C.inp,
                color: C.tx,
                border: `1px solid ${C.bd}`,
                borderRadius: 8,
                padding: "8px 11px",
                fontSize: 13,
                fontFamily: FB,
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={sendMsg}
              disabled={!msg.trim()}
              style={{
                background: msg.trim() ? C.rd : C.dim,
                color: msg.trim() ? "#fff" : C.mu,
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                cursor: msg.trim() ? "pointer" : "default",
                fontWeight: 700,
                fontSize: 12,
                fontFamily: FB,
              }}
            >
              {t.snd}
            </button>
          </div>
        </>
      ) : tab === "pubs" ? (
        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          <div style={{ marginBottom: 14 }}>
            <Lb C={C} ch="Udostępnij swój przepis rodzinie" />
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {priv
                .filter((r) => !fPubs.some((fp) => fp.id === r.id))
                .slice(0, 8)
                .map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "7px 10px",
                      background: C.dim,
                      borderRadius: 7,
                    }}
                  >
                    <span style={{ fontSize: 13, color: C.tx }}>
                      {ME[r.meatType]} {r.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => shareToFamily(r)}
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
                      {t.famShareHere}
                    </button>
                  </div>
                ))}
            </div>
          </div>
          <Dv C={C} />
          <Lb C={C} ch="Przepisy rodziny" />
          {fPubs.length === 0 ? (
            <div style={{ color: C.mu, fontSize: 13, textAlign: "center", padding: 14 }}>
              Brak przepisów. Udostępnij swój!
            </div>
          ) : (
            fPubs.map((r) => (
              <div
                key={r.id}
                style={{ padding: "9px 10px", background: C.dim, borderRadius: 8, marginBottom: 6 }}
              >
                <div style={{ fontWeight: 600, fontSize: 13, color: C.tx, marginBottom: 2 }}>
                  {ME[r.meatType]} {r.title}
                </div>
                <div style={{ fontSize: 11, color: C.mu }}>
                  Udostępnił: {r.sharedBy} · {new Date(r.sharedAt).toLocaleDateString()}
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div style={{ flex: 1, overflowY: "auto", padding: 14 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            <input
              value={newCol}
              onChange={(e) => setNewCol(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createCol()}
              placeholder={t.famColName}
              style={{
                flex: 1,
                background: C.inp,
                color: C.tx,
                border: `1px solid ${C.bd}`,
                borderRadius: 8,
                padding: "8px 10px",
                fontSize: 13,
                fontFamily: FB,
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={createCol}
              disabled={!newCol.trim()}
              style={{
                background: newCol.trim() ? C.rd : C.dim,
                color: newCol.trim() ? "#fff" : C.mu,
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                cursor: newCol.trim() ? "pointer" : "default",
                fontWeight: 700,
                fontSize: 12,
                fontFamily: FB,
              }}
            >
              {t.famCreate}
            </button>
          </div>
          {cols.length === 0 ? (
            <div style={{ color: C.mu, fontSize: 13, textAlign: "center", padding: 14 }}>
              Brak kolekcji. Utwórz pierwszą!
            </div>
          ) : (
            cols.map((col) => (
              <div
                key={col.id}
                style={{
                  padding: "10px",
                  background: C.dim,
                  borderRadius: 8,
                  marginBottom: 7,
                  border: `1px solid ${C.bd}`,
                }}
              >
                <div style={{ fontWeight: 600, fontSize: 14, color: C.rd, marginBottom: 2 }}>
                  📚 {col.name}
                </div>
                <div style={{ fontSize: 11, color: C.mu }}>
                  Autor: {col.creatorName} · {col.recipeIds.length} przepisów
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
