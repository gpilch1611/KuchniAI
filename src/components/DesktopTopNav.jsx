import { LAYOUT, TYPO } from "../constants.js";
import { buildNavItems } from "../navigation/navModel.js";
/**
 * Lightweight prop contract.
 * @param {Object} props
 * @param {{C:Object,FB:string,lang:string,t:Object}} props.ui Theme + labels for tabs.
 * @param {{view:string}} props.state Current active tab key.
 * @param {{sess:Object|null}} props.session Auth-aware tab set.
 * @param {{getProfApp:Function}} props.helpers Profile metadata lookup.
 * @param {{setView:Function,resetSelection:Function,setSort:Function}} props.actions Tab change handlers.
 */
export default function DesktopTopNav({ ui, state, session, helpers, actions }) {
  const { C, FB, lang, t } = ui;
  const { view } = state;
  const { sess } = session;
  const { getProfApp } = helpers;
  const { setView, resetSelection, setSort } = actions;

  const items = buildNavItems({
    lang,
    sess,
    profileAvatar: getProfApp().avatar,
  }).filter((item) => item.key !== "_login");

  return (
    <nav
      data-testid="e2e-main-nav"
      aria-label={lang === "pl" ? "Główna nawigacja" : "Main navigation"}
      style={{
        background: C.card,
        borderBottom: `1px solid ${C.bd}`,
        display: "flex",
        height: LAYOUT.navDesktopHeight,
        flexShrink: 0,
        overflowX: "auto",
        scrollbarWidth: "none",
      }}
    >
      {items.map((item) => {
        const tabKey = item.key;
        const tabLabel =
          tabKey === "dis"
            ? t.disT
            : tabKey === "my"
              ? t.myT
              : `${item.icon} ${item.label}`;
        const accent = tabKey === "prof" ? C.bl : C.am;
        const active = view === tabKey;
        return (
        <button
          key={tabKey}
          type="button"
          data-testid={tabKey === "my" ? "e2e-nav-my" : undefined}
          aria-current={active ? "page" : undefined}
          aria-label={tabKey === "dis" || tabKey === "my" ? undefined : `${item.label}`}
          onClick={() => {
            const isViewChange = view !== tabKey;
            setView(tabKey);
            resetSelection();
            setSort("new");
            if (isViewChange) {
              window.scrollTo(0, 0);
            }
          }}
          style={{
            padding: "0 13px",
            background: "none",
            border: "none",
            borderBottom: `1px solid ${active ? `${accent}4d` : "transparent"}`,
            color: active ? C.tx : C.mu,
            cursor: "pointer",
            fontSize: TYPO.sm,
            fontWeight: active ? 600 : 500,
            fontFamily: FB,
            minHeight: LAYOUT.touchTargetMin,
          }}
        >
          {tabLabel}
        </button>
        );
      })}
    </nav>
  );
}
