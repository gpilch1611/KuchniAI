import { FB } from "../../constants.js";

export function Lb({ C, ch }) {
  return (
    <div style={{ color: C.mu, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
      {ch}
    </div>
  );
}

export function PremiumGate({ C, lang, isUnlocked, onUpgrade, children }) {
  return (
    <>
      {!isUnlocked && (
        <div style={{ fontSize: 10, color: C.pu, marginBottom: 6 }}>
          {lang === "pl" ? "Dostępne tylko w planie PRO." : "Available in PRO plan only."}
        </div>
      )}
      {children}
      {!isUnlocked && (
        <button
          type="button"
          onClick={onUpgrade}
          style={{
            marginTop: 6,
            width: "100%",
            background: `${C.pu}18`,
            color: C.pu,
            border: `1px solid ${C.pu}44`,
            borderRadius: 6,
            padding: "6px 10px",
            cursor: "pointer",
            fontSize: 11,
            fontWeight: 700,
            fontFamily: FB,
          }}
        >
          {lang === "pl" ? "Odblokuj w PRO" : "Upgrade to PRO"}
        </button>
      )}
    </>
  );
}
