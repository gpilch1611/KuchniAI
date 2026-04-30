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

  return (
    <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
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
          }}
          admin={{
            isAdmin: !!sess?.isAdmin,
            onOpenAdminPanel: () => setShowProfileAdmin((s) => !s),
            embeddedAdminView: showProfileAdmin ? (
              <AdminView C={C} t={t} sess={sess} pub={pub} setPub={setPub} onRef={refPub} onOpenDMUser={openDMWithUser} />
            ) : null,
          }}
        />
      ) : view === "rank" ? (
        <RankingsView C={C} t={t} pub={pub} lang={lang} />
      ) : view === "soc" && sess ? (
        <CommunityView C={C} t={t} lang={lang} sess={sess} pub={pub} priv={priv} />
      ) : (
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
          components={{ HomeFeed, RCard, RRow, PubD, PrivD, RecipeBattlesView, FABBtn }}
        />
      )}
    </div>
  );
}
