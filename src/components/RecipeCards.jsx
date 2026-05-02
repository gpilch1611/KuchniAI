/* ── KAFELKI I WIERSZE PRZEPISÓW ────────────────────────────── */
import { useState } from "react";
import { Tag, AdInline } from "./ui.jsx";
import { FT, ME } from "../constants.js";
import { avgR } from "../utils.js";

/* pasek makro (kcal + białko/węgle/tłuszcze) */
export function MacCard({ C, r, t }) {
  const M = [
    { l: t.prot, v: r.protein || 0, c: C.gr },
    { l: t.carb, v: r.carbs || 0, c: C.bl },
    { l: t.fat, v: r.fat || 0, c: C.am },
  ];
  const tot = M.reduce((s, m) => s + m.v, 0);
  return (
    <div
      style={{
        background: C.dim,
        borderRadius: 9,
        padding: "10px 12px",
        marginBottom: 12,
        border: `1px solid ${C.bd}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", gap: 5, marginBottom: 8 }}>
        <span style={{ fontFamily: FT, fontSize: 24, color: C.am }}>{r.calories || "?"}</span>
        <span style={{ color: C.mu, fontSize: 12 }}>
          {t.kcal} {t.pp}
        </span>
      </div>
      <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
        {M.map((m) => (
          <div
            key={m.l}
            style={{
              flex: 1,
              background: `${m.c}18`,
              borderRadius: 7,
              padding: "6px 8px",
              border: `1px solid ${m.c}28`,
            }}
          >
            <div style={{ color: m.c, fontWeight: 700, fontSize: 14 }}>
              {m.v}
              {t.g}
            </div>
            <div style={{ color: C.mu, fontSize: 11, lineHeight: 1.3 }}>{m.l}</div>
          </div>
        ))}
      </div>
      {tot > 0 && (
        <div style={{ height: 5, borderRadius: 3, overflow: "hidden", display: "flex" }}>
          {M.map((m) => (
            <div key={m.l} style={{ width: `${(m.v / tot) * 100}%`, background: m.c }} />
          ))}
        </div>
      )}
    </div>
  );
}

/* suwak porcji */
export function SvcSlider({ C, t, base, svc, onChange }) {
  return (
    <div
      style={{
        background: C.dim,
        borderRadius: 8,
        padding: "8px 12px",
        marginBottom: 12,
        border: `1px solid ${C.bd}`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 4,
        }}
      >
        <span style={{ color: C.mu, fontSize: 12 }}>{t.svc}</span>
        <span style={{ color: C.am, fontWeight: 700 }}>
          {svc} <span style={{ color: C.mu, fontSize: 11, fontWeight: 400 }}>(baza:{base})</span>
        </span>
      </div>
      <input
        type="range"
        min={1}
        max={12}
        value={svc}
        onChange={(e) => onChange(+e.target.value)}
        style={{ width: "100%", accentColor: C.am, cursor: "pointer" }}
      />
    </div>
  );
}

/* wiersz przepisu (widok listy) */
export function RRow({
  C,
  t,
  r,
  lang,
  active,
  isPub,
  idx,
  showAd,
  dark,
  onClick,
  onViewUser,
  getRecipeTitleForLang,
}) {
  const [hov, setHov] = useState(false);
  const [focus, setFocus] = useState(false);
  const rating = isPub ? avgR(r.ratings) : r.rating;
  const recipeTitle = getRecipeTitleForLang ? getRecipeTitleForLang(r, lang) : r.title;
  return (
    <>
      {showAd && idx > 0 && idx % 6 === 0 && <AdInline C={C} dark={dark} />}
      <div
        onClick={onClick}
        role="button"
        tabIndex={0}
        aria-label={`Open recipe ${recipeTitle}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick?.();
          }
        }}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          display: "flex",
          gap: 9,
          padding: "9px 12px",
          cursor: "pointer",
          background: active ? `${C.am}10` : hov ? C.hov : "transparent",
          borderLeft: `3px solid ${active ? C.am : hov ? C.am + "44" : "transparent"}`,
          borderBottom: `1px solid ${C.bd}`,
          transition: "all .12s",
          boxShadow: focus ? `inset 0 0 0 2px ${C.am}44` : "none",
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 9,
            overflow: "hidden",
            flexShrink: 0,
            background: C.dim,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `1px solid ${C.bd}`,
          }}
        >
          {r.photo ? (
            <img
              src={r.photo}
              alt={recipeTitle}
              loading="lazy"
              decoding="async"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <span style={{ fontSize: 22 }}>{ME[r.meatType] || "🍽️"}</span>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 600,
              fontSize: 13,
              marginBottom: 1,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              color: active ? C.am : C.tx,
            }}
          >
            {recipeTitle}
          </div>
          {isPub && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onViewUser && onViewUser({ id: r.authorId, username: r.authorName });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                }
              }}
              style={{
                fontSize: 11,
                color: C.mu,
                marginBottom: 2,
                cursor: onViewUser ? "pointer" : "default",
                lineHeight: 1.35,
                background: "none",
                border: "none",
                padding: 0,
                textAlign: "left",
              }}
            >
              👤{" "}
              <span
                style={{
                  color: onViewUser ? C.bl : C.mu,
                  textDecoration: onViewUser ? "underline" : "none",
                }}
              >
                {r.authorName}
              </span>
            </button>
          )}
          <div style={{ display: "flex", gap: 3, flexWrap: "wrap", alignItems: "center" }}>
            <Tag c={C.am} sm>
              ⏱{r.timeMinutes}
              {t.min}
            </Tag>
            <Tag c={C.bl} sm>
              {t[r.meatType] || r.meatType}
            </Tag>
            {r.calories && (
              <Tag c={C.mu} sm>
                {r.calories}
                {t.kcal}
              </Tag>
            )}
            {isPub && r.likes?.length > 0 && (
              <Tag c={C.rd} sm>
                ❤️{r.likes.length}
              </Tag>
            )}
            {rating != null && (
              <span
                style={{
                  marginLeft: "auto",
                  background: C.am,
                  color: "#000",
                  borderRadius: 5,
                  padding: "1px 6px",
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                ★{rating}
              </span>
            )}
          </div>
          {r.tags?.length > 0 && (
            <div
              style={{
                fontSize: 10,
                color: C.pu,
                marginTop: 2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {r.tags.slice(0, 3).join(" ")}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* kafelek przepisu (widok siatki) */
export function RCard({
  C,
  t,
  r,
  lang,
  isPub,
  idx,
  showAd,
  dark,
  onClick,
  onViewUser,
  getRecipeTitleForLang,
}) {
  const [hov, setHov] = useState(false);
  const [focus, setFocus] = useState(false);
  const rating = isPub ? avgR(r.ratings) : r.rating;
  const recipeTitle = getRecipeTitleForLang ? getRecipeTitleForLang(r, lang) : r.title;
  return (
    <>
      {showAd && idx > 0 && idx % 12 === 0 && <AdInline C={C} dark={dark} />}
      <div
        onClick={onClick}
        role="button"
        tabIndex={0}
        aria-label={`Open recipe ${recipeTitle}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick?.();
          }
        }}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          background: C.card,
          border: `1px solid ${hov ? C.am + "66" : C.bd}`,
          borderRadius: 12,
          cursor: "pointer",
          overflow: "hidden",
          transition: "all .18s",
          transform: hov ? "translateY(-3px)" : "none",
          boxShadow: focus ? `0 0 0 2px ${C.am}44` : hov ? "0 8px 24px rgba(0,0,0,0.18)" : "none",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            height: 140,
            background: C.dim,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            flexShrink: 0,
            position: "relative",
          }}
        >
          {r.photo ? (
            <>
              <img
                src={r.photo}
                alt={recipeTitle}
                loading="lazy"
                decoding="async"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 48,
                  background: "linear-gradient(to top,rgba(0,0,0,0.55),transparent)",
                }}
              />
            </>
          ) : (
            <span style={{ fontSize: 48, opacity: 0.85 }}>{ME[r.meatType] || "🍽️"}</span>
          )}
          {rating != null && (
            <span
              style={{
                position: "absolute",
                top: 7,
                right: 7,
                background: C.am,
                color: "#000",
                borderRadius: 6,
                padding: "2px 6px",
                fontSize: 11,
                fontWeight: 800,
                boxShadow: "0 2px 6px rgba(0,0,0,0.3)",
              }}
            >
              ★{rating}
            </span>
          )}
          {isPub && r.likes?.length > 0 && (
            <span
              style={{
                position: "absolute",
                top: 7,
                left: 7,
                background: "rgba(0,0,0,0.55)",
                color: "#fff",
                borderRadius: 6,
                padding: "2px 6px",
                fontSize: 10,
              }}
            >
              ❤️{r.likes.length}
            </span>
          )}
        </div>
        <div
          style={{
            padding: "10px 12px",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            gap: 3,
          }}
        >
          <div
            style={{
              fontFamily: FT,
              fontWeight: 600,
              fontSize: 13,
              lineHeight: 1.3,
              color: C.tx,
              overflow: "hidden",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
            }}
          >
            {recipeTitle}
          </div>
          {isPub && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onViewUser && onViewUser({ id: r.authorId, username: r.authorName });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                }
              }}
              style={{
                fontSize: 11,
                color: C.mu,
                cursor: onViewUser ? "pointer" : "default",
                marginTop: 1,
                lineHeight: 1.35,
                background: "none",
                border: "none",
                padding: 0,
                textAlign: "left",
              }}
            >
              👤{" "}
              <span
                style={{
                  color: onViewUser ? C.bl : C.mu,
                  textDecoration: onViewUser ? "underline" : "none",
                }}
              >
                {r.authorName}
              </span>
            </button>
          )}
          {r.tags?.length > 0 && (
            <div
              style={{
                fontSize: 10,
                color: C.pu,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {r.tags.slice(0, 3).join(" ")}
            </div>
          )}
          <div
            style={{ display: "flex", gap: 3, flexWrap: "wrap", marginTop: "auto", paddingTop: 6 }}
          >
            <Tag c={C.am} sm>
              ⏱{r.timeMinutes}
              {t.min}
            </Tag>
            <Tag c={C.bl} sm>
              {t[r.meatType] || r.meatType}
            </Tag>
            {r.calories && (
              <Tag c={C.mu} sm>
                {r.calories}
                {t.kcal}
              </Tag>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
