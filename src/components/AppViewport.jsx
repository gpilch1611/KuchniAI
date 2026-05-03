import { Suspense, useMemo } from "react";
import { getProfileShellChrome } from "../lib/profileShellChrome.js";
import { getScopedProfApp } from "../lib/profileAppScopedStorage.js";
import { normalizeProfileMeta } from "../utils/coreHelpers.js";

export default function AppViewport({
  state,
  ui,
  data,
  actions,
  components,
}) {
  const { view, sess, showProfileAdmin } = state;
  const { C, t, lang, setLang, appTheme, isMobile, dark, ss2 } = ui;
  const { pub, priv, favs, aiHist, tl, sel, selId, selT, disp, base, bootKey, discoverTab, shopList, followingIds=[] } = data;
  const {
    openSelection,
    setView,
    setShowPerkShop,
    setShowProfileAdmin,
    setShowAdd,
    setShowReport,
    setCookRecipe,
    setViewingUser,
    setShowAuth,
    setShowSub,
    setShowHist,
    setSrchFocused,
    resetSelection,
    setSort,
    setFM,
    setFF,
    setSrch,
    setDiscoverTab,
    tglFav,
    inShop,
    toggleShop,
    updPr,
    delPr,
    doShr,
    doUns,
    updPub,
    setPub,
    adminDeleteRecipe,
    onDragStartRecipe,
    onDragOverRecipe,
    onDropRecipe,
    clearDragOverRecipe,
    refPub,
    openDMWithUser,
    getRecipeTitleForLang,
    onThemeChange,
    onSessionChange,
    onShellToast,
    shopPreviewPerkId,
    shopPreviewPackageId,
    onShopPreviewPerkChange,
    onShopPreviewPackageChange,
    clearShopPreview,
  } = actions;
  const {
    ProfileView,
    AdminView,
    RankingsView,
    CommunityView,
    MainRecipePanel,
    HomeFeed,
    RCard,
    RRow,
    PubD,
    PrivD,
    RecipeBattlesView,
    FABBtn,
  } = components;

  const profileAdmin = {
    isAdmin: !!sess?.isAdmin,
    onOpenAdminPanel: () => setShowProfileAdmin((s) => !s),
    embeddedAdminView: showProfileAdmin ? (
      <Suspense fallback={viewFallback}>
        <AdminView C={C} t={t} lang={lang} sess={sess} pub={pub} setPub={setPub} onRef={refPub} onOpenDMUser={openDMWithUser} />
      </Suspense>
    ) : null,
  };
  const viewFallback = (
    <div style={{ padding: 24, textAlign: "center", color: C.mu, fontSize: 13, flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
      {lang === "pl" ? "Ładowanie…" : "Loading…"}
    </div>
  );

  const ambientShell = useMemo(() => {
    if (!sess?.id) return null;
    const sh = getProfileShellChrome(normalizeProfileMeta(getScopedProfApp(sess.id) || {}), C);
    return sh.hasTheme ? sh : null;
  }, [sess?.id, C]);

  const ambientWrapStyle = useMemo(
    () =>
      ambientShell
        ? {
            flex: 1,
            minHeight: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            background: ambientShell.pageTintSoft,
            boxShadow: `inset 0 1px 0 0 ${ambientShell.accentBorder}40`,
          }
        : { flex: 1, minHeight: 0, overflow: "hidden", display: "flex", flexDirection: "column" },
    [ambientShell],
  );

  const sectionAd = sess && tl.ads ? (
    <div style={{ margin: "10px 12px 0", borderRadius: 10, border: `1px dashed ${C.bd}`, background: C.dim, padding: "8px 10px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
      <span style={{ fontSize: 11, color: C.mu }}>{lang === "pl" ? "Miejsce sponsorowane - odblokuj Basic, aby wylaczyc reklamy." : "Sponsored spot - upgrade to Basic to hide ads."}</span>
      <button type="button" onClick={() => setShowSub(true)} style={{ background: `${C.am}18`, color: C.am, border: `1px solid ${C.am}44`, borderRadius: 6, fontSize: 11, fontWeight: 700, padding: "4px 8px", cursor: "pointer" }}>
        {lang === "pl" ? "Bez reklam" : "No ads"}
      </button>
    </div>
  ) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, height: "100%", overflow: "hidden" }}>
      {view === "prof" && sess ? (
        <ProfileView
          key={bootKey}
          ui={{ C, t, lang, setLang, appTheme }}
          data={{ sess, pub, priv, favs, shopList }}
          actions={{
            onSelRecipe: (r, type) => {
              openSelection(r.id, type);
              setView(type === "pr" ? "my" : "dis");
            },
            onThemeChange,
            onShowPerkShop: () => setShowPerkShop(true),
            onAddPlannedToShopping: actions.onAddPlannedToShopping,
            onSessionChange,
            onShellToast,
            shopPreviewPerkId,
            shopPreviewPackageId,
            onShopPreviewPerkChange,
            onShopPreviewPackageChange,
            clearShopPreview,
          }}
          admin={profileAdmin}
        />
      ) : view === "rank" ? (
        <div style={ambientWrapStyle}>
          {sectionAd}
          <Suspense fallback={viewFallback}>
            <RankingsView C={C} t={t} pub={pub} lang={lang} />
          </Suspense>
        </div>
      ) : view === "soc" && sess ? (
        <div style={ambientWrapStyle}>
          {sectionAd}
          <Suspense fallback={viewFallback}>
            <CommunityView C={C} t={t} lang={lang} sess={sess} pub={pub} priv={priv} />
          </Suspense>
        </div>
      ) : (
        <div style={ambientWrapStyle}>
        <MainRecipePanel
          ui={{ C, t, FT: ui.FT, FB: ui.FB, lang, isMobile, dark, ss2 }}
          ctx={{ sess, view, isPublicView: view === "dis", isFavoritesView: false, tl, showAds: tl.ads }}
          data={{ pub, priv, favs, aiHist, selectedRecipe: sel, selectedId: selId, selectedType: selT, displayedRecipes: disp, baseRecipes: base, followingIds }}
          filters={{
            srch: data.srch,
            setSrch,
            srchFocused: data.srchFocused,
            setSrchFocused,
            searchSuggestions: data.searchSuggestions,
            filtersActive: data.filtersActive,
            resetDiscoverFilters: data.resetDiscoverFilters,
            sort: data.sort,
            setSort,
            fM: data.fM,
            setFM,
            fF: data.fF,
            setFF,
            discoverTab,
            setDiscoverTab,
          }}
          selection={{ openSelection, resetSelection }}
          modals={{ setShowAuth, setShowSub, setShowAdd, setShowReport, setCookRecipe, setViewingUser, setShowHist }}
          actions={{ updPub, tglFav, inShop, toggleShop, updPr, delPr, doShr, doUns, adminDeleteRecipe, setPub, getRecipeTitleForLang }}
          dnd={{ dragOverId: data.dragOverId, clearDragOverRecipe, onDragStartRecipe, onDragOverRecipe, onDropRecipe }}
          components={{
            HomeFeed,
            RCard,
            RRow,
            PubD,
            PrivD,
            RecipeBattlesView: (props) => (
              <Suspense fallback={viewFallback}>
                <RecipeBattlesView {...props} />
              </Suspense>
            ),
            FABBtn,
          }}
        />
        </div>
      )}
    </div>
  );
}
