import { useEffect, useId, useRef } from "react";
import { FT } from "../constants.js";
import { handleDialogTabKeyDown } from "../utils/coreHelpers.js";

/**
 * Generyczna ramka modala (backdrop + dialog + fokus).
 * Wyciągnięte z KuchniAI.jsx (redukcja monolitu, audyt 2026-05).
 */
export default function Mdl({
  C,
  o,
  ti,
  children,
  mW = 460,
  closeAria = "Close",
  closeOnBackdrop = false,
}) {
  const titleId = useId();
  const panelRef = useRef(null);
  const prevFocusRef = useRef(null);
  useEffect(() => {
    prevFocusRef.current = document.activeElement;
    const id = setTimeout(() => {
      const el = panelRef.current;
      if (!el) return;
      const first = el.querySelector(
        'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      (first || el).focus?.();
    }, 0);
    return () => {
      clearTimeout(id);
      try {
        prevFocusRef.current?.focus?.();
      } catch {
        void 0;
      }
    };
  }, []);
  return (
    <div
      role="presentation"
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.88)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 3000,
        padding: "max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))",
      }}
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) o();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={(e) => handleDialogTabKeyDown(e, panelRef.current)}
        style={{
          background: C.card,
          borderRadius: 14,
          width: "100%",
          maxWidth: mW,
          border: `1px solid ${C.bd}`,
          overflow: "hidden",
          boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
          maxHeight: "92dvh",
          display: "flex",
          flexDirection: "column",
          outline: "none",
        }}
      >
        <div
          style={{
            padding: "12px 16px",
            borderBottom: `1px solid ${C.bd}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <span id={titleId} style={{ fontFamily: FT, fontSize: 16, color: C.am }}>
            {ti}
          </span>
          <button
            type="button"
            onClick={o}
            aria-label={closeAria}
            style={{
              background: "none",
              border: "none",
              color: C.mu,
              cursor: "pointer",
              fontSize: 20,
              lineHeight: 1,
              minWidth: 40,
              minHeight: 40,
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ overflowY: "auto", flex: 1 }}>{children}</div>
      </div>
    </div>
  );
}
