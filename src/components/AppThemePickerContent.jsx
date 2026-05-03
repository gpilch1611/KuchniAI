import { FB } from "../constants.js";
import { THEME_META, THEME_PALETTES } from "../app/themeConfig.js";
import { APP_THEME_ORDER, isAppThemeUnlocked } from "../lib/appThemeUnlock.js";

/**
 * Shared theme list: scrollable buttons (used in profile and optionally in a modal).
 * @param {{ variant?: 'full'|'compact', onCloseAfterPick?: boolean, onClose?: () => void }} [opts]
 */
export default function AppThemePickerContent({
  C,
  lang,
  tier,
  shopSnapshot,
  appTheme,
  onPick,
  variant = "full",
  onCloseAfterPick = false,
  onClose,
  contentTestId,
}) {
  const pl = lang === "pl";
  const compact = variant === "compact";
  return (
    <div
      data-testid={contentTestId}
      style={{ display: "flex", flexDirection: "column", gap: compact ? 8 : 10 }}
    >
      {!compact && (
        <div style={{ fontSize: 11, color: C.mu, lineHeight: 1.5 }}>
          {pl
            ? "To są kolory całej aplikacji (nie tło karty profilu). Zablokowane motywy odblokujesz planem lub sklepem perków."
            : "These palettes tint the whole app (not the profile hero card). Locked themes unlock via subscription or the perk shop."}
        </div>
      )}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          maxHeight: compact ? "min(48vh, 300px)" : "min(62vh, 420px)",
          overflowY: "auto",
        }}
      >
        {APP_THEME_ORDER.map((id) => {
          const meta = THEME_META[id];
          const pal = THEME_PALETTES[id];
          const unlocked = isAppThemeUnlocked(id, tier, shopSnapshot || {});
          const active = appTheme === id;
          if (!meta || !pal) return null;
          return (
            <button
              key={id}
              type="button"
              disabled={!unlocked}
              onClick={() => {
                if (!unlocked) return;
                onPick(id);
                if (onCloseAfterPick && typeof onClose === "function") onClose();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                textAlign: "left",
                padding: compact ? "8px 10px" : "10px 12px",
                borderRadius: 10,
                border: `2px solid ${active ? C.am : C.bd}`,
                background: active ? `${C.am}14` : C.dim,
                cursor: unlocked ? "pointer" : "not-allowed",
                opacity: unlocked ? 1 : 0.5,
                fontFamily: FB,
              }}
            >
              <span
                style={{
                  width: 40,
                  height: 28,
                  borderRadius: 6,
                  flexShrink: 0,
                  background: `linear-gradient(135deg,${pal.bg},${pal.card})`,
                  border: `1px solid ${pal.bd}`,
                }}
              />
              <span style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: C.tx }}>{meta.name}</div>
                {!unlocked && (
                  <div style={{ fontSize: 10, color: C.mu, marginTop: 2 }}>
                    {meta.shopPerkId
                      ? pl
                        ? "Dostępne w sklepie perków"
                        : "Available in the perk shop"
                      : pl
                        ? `Wymaga planu ${meta.tier || ""}`
                        : `Requires ${meta.tier || "higher"} plan`}
                  </div>
                )}
              </span>
              {active && (
                <span style={{ fontSize: 11, color: C.am, fontWeight: 800 }}>OK</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
