import { useEffect, useState } from "react";
import { TYPO, BUTTON_PRESETS } from "../constants.js";
import { Btn, Ip } from "./ui.jsx";

/**
 * Lightweight prop contract.
 * @param {Object} props
 * @param {{C:Object,t:Object,FT:string,FB:string,lang:string,isMobile:boolean,dark:boolean,ss2:Object}} props.ui Theme/text/ui tokens.
 * @param {{sess:Object|null,view:string,isPublicView:boolean,isFavoritesView:boolean,tl:Object,showAds:boolean}} props.ctx View/session flags.
 * @param {{pub:Array,priv:Array,favs:Array,aiHist?:Array,selectedRecipe?:Object,selectedId?:string,selectedType?:string,displayedRecipes:Array,baseRecipes:Array}} props.data Recipe collections and current selection.
 * @param {{srch:string,setSrch:Function,srchFocused:boolean,setSrchFocused:Function,searchSuggestions:Array,filtersActive:boolean,resetDiscoverFilters:Function,sort:string,setSort:Function,fM:string,setFM:Function,fF:string,setFF:Function,discoverTab:string,setDiscoverTab:Function}} props.filters Discover/search state.
 * @param {{openSelection:Function,resetSelection:Function}} props.selection Selection handlers.
 * @param {{setShowAuth:Function,setShowSub:Function,setShowAdd:Function,setShowReport:Function,setCookRecipe:Function,setViewingUser:Function,setShowHist:Function}} props.modals Modal openers.
 * @param {{updPub:Function,tglFav:Function,inShop:Function,toggleShop:Function,updPr:Function,delPr:Function,doShr:Function,doUns:Function,adminDeleteRecipe:Function,setPub:Function,getRecipeTitleForLang:Function}} props.actions Data actions.
 * @param {{dragOverId?:string,clearDragOverRecipe:Function,onDragStartRecipe:Function,onDragOverRecipe:Function,onDropRecipe:Function}} props.dnd Drag-and-drop handlers.
 * @param {{HomeFeed:Function,RCard:Function,RRow:Function,PubD:Function,PrivD:Function,RecipeBattlesView:Function,FABBtn:Function}} props.components Injected subcomponents.
 */
export default function MainRecipePanel({
  ui,
  ctx,
  data,
  filters,
  selection,
  modals,
  actions,
  dnd,
  components,
}) {
  const { C, t, FT, FB, lang, isMobile, dark, ss2 } = ui;
  const { sess, view, isPublicView, isFavoritesView, tl, showAds } = ctx;
  const {
    pub = [],
    priv = [],
    favs = [],
    aiHist = [],
    selectedRecipe,
    selectedId,
    selectedType,
    displayedRecipes = [],
    baseRecipes = [],
    followingIds = [],
  } = data || {};
  const {
    srch,
    setSrch,
    srchFocused,
    setSrchFocused,
    searchSuggestions,
    filtersActive,
    resetDiscoverFilters,
    sort,
    setSort,
    fM,
    setFM,
    fF,
    setFF,
    discoverTab,
    setDiscoverTab,
  } = filters;
  const { openSelection, resetSelection } = selection;
  const {
    setShowAuth,
    setShowSub,
    setShowAdd,
    setShowReport,
    setCookRecipe,
    setViewingUser,
    setShowHist,
  } = modals;
  const {
    updPub,
    tglFav,
    inShop,
    toggleShop,
    updPr,
    delPr,
    doShr,
    doUns,
    adminDeleteRecipe,
    setPub,
    getRecipeTitleForLang,
  } = actions;
  const { dragOverId, clearDragOverRecipe, onDragStartRecipe, onDragOverRecipe, onDropRecipe } =
    dnd;
  const { HomeFeed, RCard, RRow, PubD, PrivD, RecipeBattlesView, FABBtn } = components;
  const favoriteRecipes = pub.filter((r) => favs.includes(r.id));
  const isTabletOrUp = !isMobile;
  const FOLLOWING_LAST_SEEN_KEY = "kai_following_last_seen";
  const [followingLastSeen, setFollowingLastSeen] = useState(() => {
    try {
      return Number(localStorage.getItem(FOLLOWING_LAST_SEEN_KEY) || 0);
    } catch {
      return 0;
    }
  });
  useEffect(() => {
    if (!(isPublicView && discoverTab === "following")) return;
    const now = Date.now();
    setFollowingLastSeen(now);
    try {
      localStorage.setItem(FOLLOWING_LAST_SEEN_KEY, String(now));
    } catch {
      void 0;
    }
  }, [isPublicView, discoverTab]);

  return (
    <div
      style={{
        display: "flex",
        flex: 1,
        overflow: "hidden",
        flexDirection: "column",
        minHeight: 0,
        height: "100%",
      }}
    >
      {(() => {
        const filterBarStyle = {
          flexShrink: 0,
          borderBottom: `1px solid ${C.bd}`,
          padding: isMobile ? "9px 12px" : "10px 14px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 8,
          minWidth: 0,
          rowGap: 8,
          background: C.card,
        };
        const filterBarSticky =
          isPublicView && !selectedRecipe ? { position: "sticky", top: 0, zIndex: 6 } : {};
        const filterBarEl = (
          <div style={{ ...filterBarStyle, ...filterBarSticky }}>
            <div
              style={{
                flex: "1 1 160px",
                minWidth: 0,
                maxWidth: isMobile ? "100%" : 340,
                position: "relative",
              }}
            >
              <Ip
                C={C}
                v={srch}
                o={(e) => setSrch(e.target.value)}
                p={t.srch}
                onFocus={() => setSrchFocused(true)}
                onBlur={() => setTimeout(() => setSrchFocused(false), 140)}
                s={{ minWidth: 0, borderRadius: 6, fontSize: TYPO.sm, padding: "6px 10px" }}
              />
              {srchFocused && searchSuggestions.length > 0 && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    marginTop: 4,
                    minWidth: 220,
                    maxWidth: 320,
                    maxHeight: 260,
                    overflowY: "auto",
                    background: C.card,
                    border: `1px solid ${C.bd}`,
                    borderRadius: 8,
                    boxShadow: "0 10px 26px rgba(0,0,0,0.4)",
                    zIndex: 20,
                    padding: 6,
                  }}
                >
                  {searchSuggestions.map((r) => {
                    const suggestionTitle = getRecipeTitleForLang(r, lang);
                    return (
                      <button
                        key={r.id}
                        onClick={() => {
                          openSelection(r.id, isPublicView || isFavoritesView ? "pub" : "pr");
                          setSrch(suggestionTitle);
                          setSrchFocused(false);
                        }}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          background: "none",
                          border: "none",
                          borderRadius: 6,
                          padding: "7px 8px",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 8,
                          color: C.tx,
                          fontFamily: FB,
                          fontSize: 12,
                        }}
                      >
                        <span
                          style={{
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {suggestionTitle}
                        </span>
                        <span style={{ color: C.mu, fontSize: 11, flexShrink: 0, lineHeight: 1.3 }}>
                          ❤️ {r.likes?.length || 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {filtersActive && (
              <Btn
                C={C}
                o={resetDiscoverFilters}
                bg={C.dim}
                fg={C.am}
                ch={t.homeClearFilters}
                s={{
                  ...BUTTON_PRESETS.compact,
                  border: `1px solid ${C.am}44`,
                  fontSize: 11,
                  flexShrink: 0,
                  padding: "6px 12px",
                }}
              />
            )}
            <select value={sort} onChange={(e) => setSort(e.target.value)} style={ss2}>
              <option value="new">{t.sNew}</option>
              {isPublicView || isFavoritesView ? (
                <>
                  <option value="rat">{t.sRat}</option>
                  <option value="pop">{t.sPop}</option>
                  <option value="dis">{t.sDis}</option>
                </>
              ) : (
                <>
                  <option value="rat">{t.sRat}</option>
                  <option value="tim">{t.sTim}</option>
                  <option value="unr">{t.sUnr}</option>
                </>
              )}
            </select>
            <select value={fM} onChange={(e) => setFM(e.target.value)} style={ss2}>
              <option value="all">{t.fAll}</option>
              {["chicken", "beef", "pork", "fish", "shrimp", "eggs", "tofu", "other"].map((m) => (
                <option key={m} value={m}>
                  {t[m]}
                </option>
              ))}
            </select>
            <select value={fF} onChange={(e) => setFF(e.target.value)} style={ss2}>
              <option value="all">{t.fAll}</option>
              {["spicy", "sweet", "savory", "mixed"].map((f) => (
                <option key={f} value={f}>
                  {t[f]}
                </option>
              ))}
            </select>
            <span
              style={{ color: C.mu, fontSize: TYPO.xs, marginLeft: "auto", whiteSpace: "nowrap" }}
            >
              {displayedRecipes.length}/{baseRecipes.length} {t.rCnt}
            </span>
            {sess && tl.ads && (
              <Btn
                C={C}
                o={() => setShowSub(true)}
                bg={`${C.am}18`}
                fg={C.am}
                ch={lang === "pl" ? "↑ Basic (bez reklam)" : "↑ Basic (no ads)"}
                s={{
                  ...BUTTON_PRESETS.compact,
                  border: `1px solid ${C.am}33`,
                  borderRadius: 5,
                  padding: "3px 8px",
                  fontSize: 11,
                  flexShrink: 0,
                  lineHeight: 1.25,
                }}
              />
            )}
          </div>
        );
        const discoverTabsEl =
          isPublicView && sess ? (
            <div
              style={{
                display: "flex",
                gap: 6,
                padding: isMobile ? "8px 12px" : "10px 14px",
                borderBottom: `1px solid ${C.bd}`,
                background: C.card,
              }}
            >
              <Btn
                C={C}
                o={() => setDiscoverTab("recipes")}
                bg={discoverTab === "recipes" ? `${C.am}22` : C.dim}
                fg={discoverTab === "recipes" ? C.am : C.mu}
                ch={lang === "pl" ? "Przepisy" : "Recipes"}
                s={{
                  ...BUTTON_PRESETS.normal,
                  border: `1px solid ${discoverTab === "recipes" ? C.am + "55" : C.bd}`,
                  borderRadius: 9,
                  padding: "7px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              />
              <Btn
                C={C}
                o={() => setDiscoverTab("following")}
                bg={discoverTab === "following" ? `${C.am}22` : C.dim}
                fg={discoverTab === "following" ? C.am : C.mu}
                ch={lang === "pl" ? "👥 Obserwowani" : "👥 Following"}
                s={{
                  ...BUTTON_PRESETS.normal,
                  border: `1px solid ${discoverTab === "following" ? C.am + "55" : C.bd}`,
                  borderRadius: 9,
                  padding: "7px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              />
              <Btn
                C={C}
                o={() => setDiscoverTab("battles")}
                bg={discoverTab === "battles" ? `${C.am}22` : C.dim}
                fg={discoverTab === "battles" ? C.am : C.mu}
                ch={lang === "pl" ? "⚔️ Pojedynki" : "⚔️ Battles"}
                s={{
                  ...BUTTON_PRESETS.normal,
                  border: `1px solid ${discoverTab === "battles" ? C.am + "55" : C.bd}`,
                  borderRadius: 9,
                  padding: "7px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                }}
              />
            </div>
          ) : null;
        const discoverFollowingActive = isPublicView && discoverTab === "following";
        const followingSet = new Set((followingIds || []).map(String));
        const activeGridRecipes = discoverFollowingActive
          ? displayedRecipes.filter((r) => followingSet.has(String(r.authorId || "")))
          : displayedRecipes;
        const followingActivity = discoverFollowingActive
          ? activeGridRecipes
              .map((r) => ({ ...r, _ts: new Date(r.createdAt || r.updatedAt || 0).getTime() }))
              .sort((a, b) => b._ts - a._ts)
              .slice(0, 8)
          : [];
        const gridMin = isMobile ? 168 : isTabletOrUp ? 220 : 196;
        const gridTpl = `repeat(auto-fill, minmax(${gridMin}px, 1fr))`;
        const gridBody =
          view === "my" && priv.length === 0 ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "70%",
                gap: 14,
                color: C.mu,
                textAlign: "center",
              }}
            >
              <span style={{ fontSize: 64 }}>🍳</span>
              <span style={{ fontFamily: FT, fontSize: 20, color: C.tx }}>
                {lang === "pl" ? "Dodaj swój pierwszy przepis!" : "Add your first recipe!"}
              </span>
              <span style={{ fontSize: 13, maxWidth: 300, lineHeight: 1.6 }}>
                {lang === "pl"
                  ? "Wygeneruj z AI lub dodaj ręcznie."
                  : "Generate with AI or add manually."}
              </span>
              <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
                <Btn
                  C={C}
                  o={() => {
                    setShowAdd(true);
                  }}
                  bg={C.am}
                  fg="#000"
                  ch={t.addAI}
                  s={{
                    ...BUTTON_PRESETS.normal,
                    fontSize: 14,
                    padding: "12px 20px",
                    borderRadius: 9,
                  }}
                />
                <Btn
                  C={C}
                  o={() => {
                    setShowAdd(true);
                  }}
                  bg={`${C.bl}22`}
                  fg={C.bl}
                  ch={t.addM}
                  s={{
                    ...BUTTON_PRESETS.normal,
                    fontSize: 14,
                    padding: "12px 20px",
                    borderRadius: 9,
                    border: `1px solid ${C.bl}44`,
                  }}
                />
              </div>
            </div>
          ) : activeGridRecipes.length === 0 ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                height: "60%",
                gap: 10,
                color: C.mu,
                textAlign: "center",
              }}
            >
              <span style={{ fontSize: 48 }}>{baseRecipes.length === 0 ? "🍽️" : "🔍"}</span>
              <span style={{ fontFamily: FT, fontSize: 18 }}>
                {discoverFollowingActive
                  ? lang === "pl"
                    ? "Brak przepisów od obserwowanych"
                    : "No recipes from followed users"
                  : baseRecipes.length === 0
                    ? isPublicView
                      ? t.emD
                      : isFavoritesView
                        ? t.emF
                        : t.emM
                    : t.noF}
              </span>
              {discoverFollowingActive && (
                <span
                  style={{
                    fontSize: 12,
                    color: C.mu,
                    opacity: 0.9,
                    maxWidth: 280,
                    lineHeight: 1.6,
                  }}
                >
                  {lang === "pl"
                    ? "Obserwuj twórców z poziomu podglądu profilu, aby budować własny feed."
                    : "Follow creators from profile preview to build your own feed."}
                </span>
              )}
              {!discoverFollowingActive &&
                baseRecipes.length > 0 &&
                activeGridRecipes.length === 0 && (
                  <span
                    style={{
                      fontSize: 12,
                      color: C.mu,
                      opacity: 0.8,
                      maxWidth: 260,
                      lineHeight: 1.6,
                    }}
                  >
                    {lang === "pl"
                      ? "Spróbuj wyczyścić filtry lub zmienić wyszukiwanie."
                      : "Try clearing filters or changing your search."}
                  </span>
                )}
              {String(srch || "").trim() && activeGridRecipes.length === 0 && (
                <Btn
                  C={C}
                  o={() => setSrch("")}
                  bg={C.dim}
                  fg={C.am}
                  ch={t.clearSearch}
                  s={{
                    ...BUTTON_PRESETS.normal,
                    marginTop: 4,
                    border: `1px solid ${C.am}44`,
                    fontSize: 12,
                    padding: "8px 16px",
                  }}
                />
              )}
              {filtersActive && activeGridRecipes.length === 0 && baseRecipes.length > 0 && (
                <Btn
                  C={C}
                  o={resetDiscoverFilters}
                  bg={C.dim}
                  fg={C.am}
                  ch={t.homeClearFilters}
                  s={{
                    ...BUTTON_PRESETS.normal,
                    marginTop: 4,
                    border: `1px solid ${C.am}44`,
                    fontSize: 12,
                    padding: "8px 16px",
                  }}
                />
              )}
              {!sess && (
                <>
                  <span style={{ fontSize: 13, maxWidth: 260, lineHeight: 1.6 }}>{t.welS}</span>
                  <Btn
                    C={C}
                    o={() => setShowAuth("register")}
                    bg={C.am}
                    fg="#000"
                    ch={t.reg}
                    s={{
                      ...BUTTON_PRESETS.normal,
                      marginTop: 6,
                      fontSize: 13,
                      padding: "9px 18px",
                    }}
                  />
                </>
              )}
            </div>
          ) : (
            <div
              style={{ display: "grid", gridTemplateColumns: gridTpl, gap: 12 }}
              onDragLeave={clearDragOverRecipe}
            >
              {activeGridRecipes.map((r, i) => {
                const isDraggable = !isPublicView && !isFavoritesView;
                const isOver = dragOverId === r.id;
                return (
                  <div
                    key={r.id}
                    draggable={isDraggable}
                    onDragStart={isDraggable ? (e) => onDragStartRecipe(e, r.id) : undefined}
                    onDragOver={isDraggable ? (e) => onDragOverRecipe(e, r.id) : undefined}
                    onDrop={isDraggable ? (e) => onDropRecipe(e, r.id) : undefined}
                    style={{
                      outline: isOver ? `2px dashed ${C.am}` : "none",
                      borderRadius: 12,
                      transition: "outline 0.1s",
                      cursor: isDraggable ? "grab" : "default",
                    }}
                  >
                    <RCard
                      C={C}
                      t={t}
                      r={r}
                      lang={lang}
                      isPub={isPublicView || isFavoritesView}
                      idx={i}
                      showAd={showAds}
                      dark={dark}
                      onClick={() =>
                        openSelection(r.id, isPublicView || isFavoritesView ? "pub" : "pr")
                      }
                      onViewUser={isPublicView || isFavoritesView ? (u) => setViewingUser(u) : null}
                      getRecipeTitleForLang={getRecipeTitleForLang}
                    />
                  </div>
                );
              })}
            </div>
          );
        const homeFeedFull = isPublicView && pub.length > 0 && !filtersActive;
        const homeFeedCompact = isPublicView && pub.length > 0 && filtersActive;
        const softAdStrip =
          showAds && sess ? (
            <div
              style={{
                background: C.dim,
                border: `1px dashed ${C.bd}`,
                borderRadius: 10,
                padding: "8px 10px",
                marginBottom: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 11, color: C.mu }}>
                {lang === "pl"
                  ? "Wspierane miejsce - plan Basic usuwa reklamy."
                  : "Sponsored spot - Basic plan removes ads."}
              </span>
              <Btn
                C={C}
                o={() => setShowSub(true)}
                bg={`${C.am}18`}
                fg={C.am}
                ch={lang === "pl" ? "Bez reklam" : "No ads"}
                s={{
                  ...BUTTON_PRESETS.compact,
                  border: `1px solid ${C.am}44`,
                  fontSize: 11,
                  padding: "4px 8px",
                }}
              />
            </div>
          ) : null;
        const feedBlock = (
          <>
            {homeFeedFull && (
              <HomeFeed
                C={C}
                t={t}
                lang={lang}
                pub={pub}
                openSelection={openSelection}
                setViewingUser={setViewingUser}
              />
            )}
            {homeFeedCompact && (
              <HomeFeed
                C={C}
                t={t}
                lang={lang}
                pub={pub}
                openSelection={openSelection}
                setViewingUser={setViewingUser}
                compact
                onResetHome={resetDiscoverFilters}
              />
            )}
          </>
        );
        const showDiscoverRecipes =
          !isPublicView || discoverTab === "recipes" || discoverTab === "following";
        const myFavoritesBlock =
          view === "my" && sess && !selectedRecipe ? (
            <div style={{ marginBottom: 14 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <span style={{ fontFamily: FT, fontSize: isMobile ? 14 : 15, color: C.tx }}>
                  {t.favT}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Btn
                    C={C}
                    o={() => setShowHist(true)}
                    bg={`${C.pu}18`}
                    fg={C.pu}
                    ch={`${t.hT} (${aiHist.length})`}
                    s={{
                      ...BUTTON_PRESETS.compact,
                      border: `1px solid ${C.pu}44`,
                      borderRadius: 999,
                      padding: "4px 10px",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                  <span style={{ fontSize: 11, color: C.mu }}>{favoriteRecipes.length}</span>
                </div>
              </div>
              {favoriteRecipes.length === 0 ? (
                <div
                  style={{
                    background: C.dim,
                    border: `1px solid ${C.bd}`,
                    borderRadius: 10,
                    padding: "10px 12px",
                    fontSize: 12,
                    color: C.mu,
                  }}
                >
                  {t.emF}
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    overflowX: "auto",
                    paddingBottom: 4,
                    WebkitOverflowScrolling: "touch",
                  }}
                >
                  {favoriteRecipes.slice(0, 18).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => openSelection(r.id, "pub")}
                      style={{
                        flex: "0 0 auto",
                        minWidth: isMobile ? 156 : 176,
                        maxWidth: isMobile ? 210 : 230,
                        background: C.dim,
                        color: C.tx,
                        border: `1px solid ${C.bd}`,
                        borderRadius: 10,
                        padding: "8px 10px",
                        cursor: "pointer",
                        textAlign: "left",
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: TYPO.xs, color: C.mu }}>
                        🍽️ {r.authorName || ""}
                      </span>
                      <span
                        style={{
                          fontSize: TYPO.sm,
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {getRecipeTitleForLang(r, lang)}
                      </span>
                      <span style={{ fontSize: TYPO.xs, color: C.mu }}>
                        ⏱ {r.timeMinutes}m · ❤️ {r.likes?.length || 0}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null;
        return selectedRecipe ? (
          <>
            {filterBarEl}
            <div
              style={{
                display: "flex",
                flex: 1,
                overflow: "hidden",
                position: "relative",
                minHeight: 0,
                height: "100%",
              }}
            >
              {!isMobile && (
                <div
                  style={{
                    width: isTabletOrUp ? 300 : 260,
                    flexShrink: 0,
                    borderRight: `1px solid ${C.bd}`,
                    overflowY: "auto",
                  }}
                >
                  {displayedRecipes.map((r, i) => (
                    <RRow
                      key={r.id}
                      C={C}
                      t={t}
                      r={r}
                      lang={lang}
                      active={r.id === selectedId}
                      isPub={isPublicView || isFavoritesView}
                      idx={i}
                      showAd={showAds}
                      dark={dark}
                      onClick={() =>
                        openSelection(r.id, isPublicView || isFavoritesView ? "pub" : "pr")
                      }
                      onViewUser={isPublicView || isFavoritesView ? (u) => setViewingUser(u) : null}
                      getRecipeTitleForLang={getRecipeTitleForLang}
                    />
                  ))}
                </div>
              )}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  overflowX: "hidden",
                  minWidth: 0,
                  minHeight: 0,
                  maxHeight: "100%",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {isMobile && (
                  <div
                    style={{
                      padding: "8px 10px",
                      borderBottom: `1px solid ${C.bd}`,
                      display: "flex",
                      justifyContent: "flex-start",
                    }}
                  >
                    <Btn
                      C={C}
                      o={resetSelection}
                      bg={C.dim}
                      fg={C.am}
                      ch={lang === "pl" ? "← Wróć do listy" : "← Back to list"}
                      s={{
                        ...BUTTON_PRESETS.normal,
                        border: `1px solid ${C.am}44`,
                        fontSize: 12,
                        padding: "6px 10px",
                      }}
                    />
                  </div>
                )}
                {selectedRecipe && selectedType === "pub" && (
                  <PubD
                    C={C}
                    t={t}
                    r={selectedRecipe}
                    lang={lang}
                    sess={sess}
                    favs={favs}
                    showAds={showAds}
                    onUpd={(p) => updPub(selectedRecipe.id, p)}
                    onFav={() => tglFav(selectedRecipe.id)}
                    onAdmDel={async () => {
                      await adminDeleteRecipe(selectedRecipe.id);
                      setPub((ps) => ps.filter((r) => r.id !== selectedRecipe.id));
                      resetSelection();
                    }}
                    onProf={(id) => {
                      const ar = pub.find((r) => r.authorId === id);
                      setViewingUser({ id, username: ar?.authorName || "?" });
                    }}
                    onReport={(r) => setShowReport(r)}
                    onUpgrade={() => setShowSub(true)}
                    onCook={() => setCookRecipe(selectedRecipe)}
                    inShop={inShop(selectedRecipe)}
                    onShop={() => toggleShop(selectedRecipe)}
                    pub={pub}
                  />
                )}
                {selectedRecipe && selectedType === "pr" && (
                  <PrivD
                    C={C}
                    t={t}
                    r={selectedRecipe}
                    lang={lang}
                    onUpd={(p) => updPr(selectedRecipe.id, p)}
                    onDel={() => delPr(selectedRecipe.id)}
                    onShr={() => doShr(selectedRecipe)}
                    onUns={() => doUns(selectedRecipe)}
                    onCook={() => setCookRecipe(selectedRecipe)}
                    inShop={inShop(selectedRecipe)}
                    onShop={() => toggleShop(selectedRecipe)}
                    sessId={sess?.id}
                  />
                )}
              </div>
            </div>
          </>
        ) : (
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              overflowX: "hidden",
              minHeight: 0,
              height: "100%",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {showDiscoverRecipes && filterBarEl}
            {discoverTabsEl}
            <div style={{ padding: isMobile ? "14px 14px calc(14px + 86px)" : "18px 22px 24px" }}>
              {myFavoritesBlock}
              {softAdStrip}
              {showDiscoverRecipes ? (
                <>
                  {feedBlock}
                  {discoverFollowingActive && followingActivity.length > 0 && (
                    <div
                      style={{
                        background: C.card,
                        border: `1px solid ${C.bd}`,
                        borderRadius: 12,
                        padding: "10px 12px",
                        marginBottom: 10,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          color: C.mu,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                          marginBottom: 7,
                        }}
                      >
                        {lang === "pl" ? "Aktywność obserwowanych" : "Following activity"}
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {followingActivity.map((r) => {
                          const isNew = (r._ts || 0) > followingLastSeen;
                          return (
                            <button
                              key={`act-${r.id}`}
                              onClick={() => openSelection(r.id, "pub")}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                background: C.dim,
                                border: `1px solid ${isNew ? C.am + "66" : C.bd}`,
                                borderRadius: 8,
                                padding: "7px 9px",
                                cursor: "pointer",
                                textAlign: "left",
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 12,
                                  color: C.tx,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {getRecipeTitleForLang(r, lang)}
                              </span>
                              <span
                                style={{ fontSize: 10, color: isNew ? C.am : C.mu, flexShrink: 0 }}
                              >
                                {isNew
                                  ? lang === "pl"
                                    ? "NOWE"
                                    : "NEW"
                                  : new Date(r._ts || 0).toLocaleDateString()}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  {gridBody}
                </>
              ) : (
                <RecipeBattlesView C={C} t={t} lang={lang} sess={sess} priv={priv} pub={pub} />
              )}
              {view === "my" && sess && <FABBtn C={C} t={t} onClick={() => setShowAdd(true)} />}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
