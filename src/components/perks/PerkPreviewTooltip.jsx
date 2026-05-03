import { THEME_PALETTES } from "../../app/themeConfig.js";
import { PROF_PAGE_THEMES } from "../../lib/profilePageThemes.js";

/** Small preview card for selected perk in the perk shop. */
export default function PerkPreviewTooltip({ C, perk, sess }) {
  if (!perk) return null;
  const nick = sess?.username || "Nick";
  if (perk.effect === "avatar") {
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 14px",
          textAlign: "center",
          minWidth: 110,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: "50%",
            background: C.dim,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 32,
            margin: "0 auto 6px",
          }}
        >
          {perk.value}
        </div>
        <div style={{ fontSize: 11, color: C.tx, fontWeight: 600 }}>{nick}</div>
      </div>
    );
  }
  if (perk.effect === "nick_color") {
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 14px",
          textAlign: "center",
          minWidth: 110,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 800, color: perk.value }}>{nick}</div>
        <div style={{ fontSize: 9, color: C.mu, marginTop: 4 }}>podgląd koloru nicka</div>
      </div>
    );
  }
  if (perk.effect === "nick_anim") {
    const animMap = {
      galaxy: { animation: "galaxyNick 6s linear infinite", display: "inline-block" },
      fire: { animation: "fireNick 3s ease-in-out infinite alternate", display: "inline-block" },
    };
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 14px",
          textAlign: "center",
          minWidth: 110,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 800, color: C.am, ...(animMap[perk.value] || {}) }}>{nick}</div>
        <div style={{ fontSize: 9, color: C.mu, marginTop: 4 }}>animacja: {perk.value}</div>
      </div>
    );
  }
  if (perk.effect === "theme") {
    const th = PROF_PAGE_THEMES[perk.value];
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "8px",
          minWidth: 110,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div
          style={{
            borderRadius: 7,
            height: 42,
            background: th?.bg || C.dim,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
          }}
        >
          {th ? th.icon : perk.icon}
        </div>
        <div style={{ fontSize: 10, color: C.tx, textAlign: "center", marginTop: 5, fontWeight: 600 }}>{th?.name || perk.name}</div>
      </div>
    );
  }
  if (perk.effect === "badge_unlock") {
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 14px",
          textAlign: "center",
          minWidth: 90,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 34 }}>{perk.icon}</div>
        <div style={{ fontSize: 10, color: C.mu, marginTop: 4 }}>{perk.name}</div>
      </div>
    );
  }
  if (perk.effect === "profile_frame") {
    return (
      <div
        style={{
          background: C.card,
          border: `2px solid ${perk.value === "gold" ? "rgba(255,215,120,0.8)" : "rgba(248,113,113,0.75)"}`,
          borderRadius: 12,
          padding: "10px 14px",
          textAlign: "center",
          minWidth: 120,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 4 }}>👨‍🍳</div>
        <div style={{ fontSize: 10, color: C.tx, fontWeight: 700 }}>{perk.name}</div>
      </div>
    );
  }
  if (perk.effect === "profile_accent") {
    const accent =
      perk.value === "arcane"
        ? { bg: "rgba(167,139,250,0.16)", bd: "rgba(167,139,250,0.45)", tx: "#c4b5fd" }
        : { bg: "rgba(248,113,113,0.16)", bd: "rgba(248,113,113,0.45)", tx: "#fda4af" };
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 12px",
          minWidth: 130,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 4 }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                background: accent.bg,
                border: `1px solid ${accent.bd}`,
                borderRadius: 7,
                padding: "5px 0",
                textAlign: "center",
                fontSize: 10,
                color: accent.tx,
              }}
            >
              99
            </div>
          ))}
        </div>
        <div style={{ fontSize: 10, color: C.mu, marginTop: 6, textAlign: "center" }}>{perk.name}</div>
      </div>
    );
  }
  if (perk.effect === "showcase_slots") {
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 12px",
          minWidth: 130,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 24, marginBottom: 4 }}>⭐ ⭐ ⭐ ⭐ ⭐</div>
        <div style={{ fontSize: 10, color: C.tx, fontWeight: 700 }}>Showcase +{perk.value}</div>
      </div>
    );
  }
  if (perk.effect === "emblem_unlock") {
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 14px",
          textAlign: "center",
          minWidth: 110,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 2 }}>
          Chef {perk.icon}
        </div>
        <div style={{ fontSize: 10, color: C.mu }}>{perk.name}</div>
      </div>
    );
  }
  if (perk.effect === "app_theme") {
    const pal = THEME_PALETTES[perk.value] || THEME_PALETTES.dark;
    return (
      <div
        style={{
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 10,
          padding: "10px 12px",
          minWidth: 140,
          boxShadow: "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div style={{ display: "flex", borderRadius: 6, overflow: "hidden", marginBottom: 6 }}>
          {["bg", "card", "am", "bl"].map((k) => (
            <div key={k} style={{ flex: 1, height: 22, background: pal[k] }} />
          ))}
        </div>
        <div style={{ fontSize: 10, color: C.tx, fontWeight: 600 }}>{perk.name}</div>
      </div>
    );
  }
  return null;
}
