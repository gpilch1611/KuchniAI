import { LAYOUT, TYPO, SPACING, BUTTON_PRESETS } from "../constants.js";
import { Btn } from "./ui.jsx";
/**
 * Lightweight prop contract.
 * @param {Object} props
 * @param {{C:Object,t:Object,FT:string,FB:string,lang:string,isMobile:boolean,appTheme:string,dark:boolean,themePalettes:Object}} props.ui Header styling and locale tokens.
 * @param {{sess:Object|null,tier:string,nc:number,shopList:Array,TIERS:Object}} props.session Session status and counters.
 * @param {{onGoHome:Function,onOpenUnifiedShop:Function,onOpenNotif:Function,onOpenShop:Function,onToggleTheme:Function,onToggleLang:Function,onLogout:Function,onOpenLogin:Function,onOpenRegister:Function}} props.actions Header interaction handlers.
 */
export default function HeaderBar({ ui, session, actions }) {
  const { C, t, FT, lang, isMobile, appTheme, dark, themePalettes } = ui;
  const { sess, tier, nc, shopList, TIERS } = session;
  const {
    onGoHome,
    onOpenUnifiedShop,
    onOpenNotif,
    onOpenShop,
    onToggleTheme,
    onToggleLang,
    onLogout,
    onOpenLogin,
    onOpenRegister,
  } = actions;
  const isDarkTheme = appTheme === "dark" || (!themePalettes[appTheme] && dark);
  return (
    <header
      style={{
        background: C.card,
        borderBottom: `1px solid ${C.bd}`,
        height: LAYOUT.headerHeight,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: `0 ${SPACING[3]}px`,
        flexShrink: 0,
        gap: 5,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: SPACING[2] }}>
        <span
          onClick={onGoHome}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onGoHome();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Go to home"
          style={{ fontFamily: FT, fontSize: 19, color: C.am, cursor: "pointer" }}
        >
          {t.app}
        </span>
        {!isMobile && (
          <span
            style={{
              color: C.mu,
              fontSize: TYPO.xs,
              textTransform: "uppercase",
              letterSpacing: "0.1em",
            }}
          >
            {t.tag}
          </span>
        )}
      </div>
      <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
        {!isMobile && sess && (
          <Btn
            C={C}
            o={onOpenUnifiedShop}
            bg={`${TIERS[tier]?.color || C.mu}18`}
            fg={TIERS[tier]?.color || C.mu}
            ch={TIERS[tier]?.label}
            s={{
              ...BUTTON_PRESETS.compact,
              border: `1px solid ${TIERS[tier]?.color || C.mu}44`,
              borderRadius: 20,
              padding: "3px 9px",
              fontSize: TYPO.xs,
            }}
          />
        )}
        {!isMobile && sess && (
          <div style={{ position: "relative" }}>
            <Btn
              C={C}
              o={onOpenNotif}
              bg="none"
              fg={nc > 0 ? C.am : C.mu}
              ch="🔔"
              s={{
                border: `1px solid ${nc > 0 ? C.am + "66" : C.bd}`,
                minWidth: LAYOUT.touchTargetMin,
                padding: 0,
                fontSize: 15,
              }}
            />
            {nc > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: -3,
                  right: -3,
                  background: C.rd,
                  color: "#fff",
                  borderRadius: "50%",
                  width: 15,
                  height: 15,
                  fontSize: 8,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  pointerEvents: "none",
                }}
              >
                {nc}
              </span>
            )}
          </div>
        )}
        {!isMobile && sess && (
          <div style={{ position: "relative" }}>
            <Btn
              C={C}
              o={onOpenShop}
              bg="none"
              fg={shopList.length > 0 ? C.gr : C.mu}
              ch="🛒"
              s={{
                border: `1px solid ${shopList.length > 0 ? C.gr + "66" : C.bd}`,
                minWidth: LAYOUT.touchTargetMin,
                padding: 0,
                fontSize: 15,
              }}
            />
            {shopList.length > 0 && (
              <span
                style={{
                  position: "absolute",
                  top: -3,
                  right: -3,
                  background: C.gr,
                  color: "#000",
                  borderRadius: "50%",
                  width: 15,
                  height: 15,
                  fontSize: 8,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  pointerEvents: "none",
                }}
              >
                {shopList.length}
              </span>
            )}
          </div>
        )}
        <Btn
          C={C}
          o={onToggleTheme}
          bg="none"
          fg={C.mu}
          ch={isDarkTheme ? "☀️" : "🌙"}
          s={{
            border: `1px solid ${C.bd}`,
            fontSize: 13,
            minWidth: LAYOUT.touchTargetMin,
            padding: "4px 7px",
          }}
        />
        <Btn
          C={C}
          o={onToggleLang}
          bg="none"
          fg={C.mu}
          ch={lang.toUpperCase()}
          s={{
            border: `1px solid ${C.bd}`,
            fontSize: TYPO.xs,
            minWidth: LAYOUT.touchTargetMin,
            padding: "4px 8px",
          }}
        />
        {sess ? (
          <>
            {!isMobile && (
              <Btn
                C={C}
                o={onLogout}
                bg="none"
                fg={C.mu}
                ch={t.logout}
                s={{
                  ...BUTTON_PRESETS.normal,
                  border: `1px solid ${C.bd}`,
                  fontSize: TYPO.sm,
                  padding: "6px 9px",
                }}
              />
            )}
          </>
        ) : (
          <>
            {!isMobile && (
              <Btn
                C={C}
                o={onOpenLogin}
                bg="none"
                fg={C.mu}
                ch={t.login}
                s={{
                  ...BUTTON_PRESETS.normal,
                  border: `1px solid ${C.bd}`,
                  fontSize: TYPO.sm,
                  padding: "6px 9px",
                }}
              />
            )}
            {!isMobile && (
              <Btn
                C={C}
                o={onOpenRegister}
                bg={C.am}
                fg="#000"
                ch={t.reg}
                s={{ ...BUTTON_PRESETS.normal, fontSize: TYPO.sm, padding: "6px 13px" }}
              />
            )}
          </>
        )}
      </div>
    </header>
  );
}
