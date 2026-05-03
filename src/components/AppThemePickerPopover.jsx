import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import AppThemePickerContent from "./AppThemePickerContent.jsx";

/**
 * Dropdown-style theme picker (anchored to header button), not full-screen modal.
 */
export default function AppThemePickerPopover({
  anchorRef,
  C,
  lang,
  tier,
  shopSnapshot,
  appTheme,
  onPick,
  onClose,
}) {
  const panelRef = useRef(null);
  const [pos, setPos] = useState({ top: 56, right: 12 });

  const layout = useCallback(() => {
    const el = anchorRef?.current;
    if (!el || typeof window === "undefined") return;
    const r = el.getBoundingClientRect();
    const pad = 8;
    const panelW = Math.min(440, window.innerWidth - 24);
    let left = r.right - panelW;
    if (left < pad) left = pad;
    if (left + panelW > window.innerWidth - pad) left = window.innerWidth - panelW - pad;
    setPos({
      top: Math.min(r.bottom + 6, window.innerHeight - 120),
      left,
      width: panelW,
    });
  }, [anchorRef]);

  useLayoutEffect(() => {
    layout();
  }, [layout]);

  useEffect(() => {
    layout();
    const onResize = () => layout();
    const onScroll = () => layout();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [layout]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const onDoc = (e) => {
      const a = anchorRef?.current;
      const p = panelRef?.current;
      if (!a || !p) return;
      if (a.contains(e.target) || p.contains(e.target)) return;
      onClose?.();
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [anchorRef, onClose]);

  const pl = lang === "pl";
  const ui = (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 3990,
          background: "transparent",
        }}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-label={pl ? "Motyw aplikacji" : "App theme"}
        data-testid="app-theme-picker-panel"
        style={{
          position: "fixed",
          top: pos.top,
          left: pos.left,
          width: pos.width,
          maxWidth: "min(440px, calc(100vw - 24px))",
          zIndex: 4000,
          background: C.card,
          border: `1px solid ${C.bd}`,
          borderRadius: 12,
          boxShadow: "0 16px 48px rgba(0,0,0,0.45)",
          maxHeight: "min(72vh, 520px)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "10px 12px",
            borderBottom: `1px solid ${C.bd}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <span style={{ fontWeight: 800, fontSize: 13, color: C.tx }}>
            {pl ? "Motyw aplikacji" : "App theme"}
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: `1px solid ${C.bd}`,
              background: C.dim,
              color: C.mu,
              borderRadius: 8,
              padding: "2px 8px",
              cursor: "pointer",
              fontSize: 12,
            }}
          >
            ✕
          </button>
        </div>
        <div style={{ padding: "10px 12px 14px", overflow: "auto", minHeight: 0 }}>
          <AppThemePickerContent
            C={C}
            lang={lang}
            tier={tier}
            shopSnapshot={shopSnapshot}
            appTheme={appTheme}
            variant="compact"
            onPick={onPick}
            onCloseAfterPick
            onClose={onClose}
            contentTestId="app-theme-section-content"
          />
        </div>
      </div>
    </>
  );

  if (typeof document === "undefined") return null;
  return createPortal(ui, document.body);
}
