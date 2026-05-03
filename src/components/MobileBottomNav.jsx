import { LAYOUT, TYPO, SPACING } from "../constants.js";
import { buildNavItems } from "../navigation/navModel.js";
/**
 * Lightweight prop contract.
 * @param {Object} props
 * @param {{C:Object,FB:string,lang:string}} props.ui Theme + mobile labels.
 * @param {{view:string}} props.state Current active nav item.
 * @param {{sess:Object|null,profileAvatar?:string}} props.session Session-aware nav context.
 * @param {{setView:Function,resetSelection:Function,setSort:Function,openAuth:Function}} props.actions Mobile navigation handlers.
 */
export default function MobileBottomNav({
  ui,
  state,
  session,
  actions,
}) {
  const { C, FB, lang } = ui;
  const { view } = state;
  const { sess, profileAvatar } = session;
  const { setView, resetSelection, setSort, openAuth } = actions;

  const items = buildNavItems({ lang, sess, profileAvatar });

  return (
    <nav
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        background: C.card,
        borderTop: `1px solid ${C.bd}`,
        display: "flex",
        flexShrink: 0,
        height: LAYOUT.navMobileHeight,
        paddingBottom: "env(safe-area-inset-bottom)",
        zIndex: 2600,
        boxShadow: "0 -4px 16px rgba(0,0,0,0.12)",
      }}
    >
      {items.map(({ key: itemKey, icon: itemIcon, label: itemLabel }) => {
        const accent = itemKey === "prof" ? C.bl : C.am;
        const active = view === itemKey;
        return (
        <button
          key={itemKey}
          aria-current={active ? "page" : undefined}
          onClick={() => {
            if (itemKey === "_login") {
              openAuth("login");
              return;
            }
            const isViewChange = view !== itemKey;
            setView(itemKey);
            resetSelection();
            setSort("new");
            if (isViewChange) {
              window.scrollTo(0, 0);
            }
          }}
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "none",
            border: "none",
            borderTop: `1px solid ${active ? `${accent}4d` : "transparent"}`,
            color: active ? C.tx : C.mu,
            cursor: "pointer",
            fontSize: TYPO.xs,
            gap: 2,
            fontFamily: FB,
            padding: `${SPACING[1]}px 2px`,
            lineHeight: 1.2,
            minHeight: LAYOUT.touchTargetMin,
            fontWeight: active ? 600 : 500,
          }}
        >
          <span style={{ fontSize: 18 }}>{itemIcon}</span>
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              maxWidth: "100%",
              paddingLeft: 2,
              paddingRight: 2,
            }}
          >
            {itemLabel}
          </span>
        </button>
      );
      })}
    </nav>
  );
}
