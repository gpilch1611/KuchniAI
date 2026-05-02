/**
 * Lightweight prop contract.
 * @param {Object} props
 * @param {{AddChoiceMdl:Function,GenMdl:Function,ManMdl:Function,AuthMdl:Function,CookingMode:Function,ShoppingListMdl:Function,SubMdl:Function,NotifMdl:Function,HistMdl:Function,UpgradeMdl:Function,NutritionGoalsMdl:Function,CollectionsMdl:Function,MealPlannerMdl:Function,DietPrefsMdl:Function,GamMdl:Function,UserProfilePreview:Function,UserProfileFullView:Function,PerkShopMdl:Function,UnifiedShopMdl:Function,ChatFloatMdl:Function,OnboardingMdl:Function,ReportMdl:Function}} props.components Modal/component registry.
 * @param {{C:Object,t:Object,lang:string,isMobile:boolean}} props.ui Theme and locale data.
 * @param {{sess:Object|null,pub:Array,priv:Array,favs:Array,shopList:Array,shopChecked:Object,aiHist:Array,dmUnreadHint?:number}} props.data Shared recipe/session data.
 * @param {{showAdd:boolean,showAI:boolean,showMan:boolean,showAuth:string|null,cookRecipe?:Object,showShop:boolean,showSub:boolean,showNotif:boolean,ns:Array,showHist:boolean,showUpgrade:string|null,showNut:boolean,showCols:boolean,showPlan:boolean,showDiet:boolean,showGam:boolean,viewingUser?:Object,viewingUserFull?:Object,showChatFloat:boolean,initialDMUser?:Object,showPerkShop:boolean,showUnifiedShop:boolean,showOnboard:boolean,showReport?:Object,aiCategory?:string,manCategory?:string}} props.state Modal visibility and transient UI state.
 * @param {{setShowAdd:Function,setShowAI:Function,setShowAuth:Function,setCookRecipe:Function,setShowShop:Function,setShopList:Function,setShopChecked:Function,setShowSub:Function,setShowNotif:Function,setShowHist:Function,setShowUpgrade:Function,setShowNut:Function,setShowCols:Function,setShowPlan:Function,setShowDiet:Function,setDietPrefs:Function,setShowGam:Function,setViewingUser:Function,setViewingUserFull:Function,setShowChatFloat:Function,setInitialDMUser:Function,setShowPerkShop:Function,setPerkShopKey:Function,setShowUnifiedShop:Function,setShowOnboard:Function,setShowReport:Function,clrNotif:Function,setShellToast?:Function}} props.setters State mutators.
 * @param {{closeAuth:Function,doLg:Function,onUpgraded:Function,openAI:Function,openManual:Function,closeAI:Function,closeManual:Function,aiDone:Function,manDone:Function,openSelection:Function,setView:Function,openDMWithUser:Function}} props.callbacks Flow callbacks.
 * @param {{getProfApp:Function,getOnboarded:Function}} props.helpers Profile/helper adapters.
 */
export default function ModalHost({ components, ui, data, state, setters, callbacks, helpers }) {
  const { C, t, lang, isMobile } = ui;
  const { sess, pub, priv, favs, shopList, shopChecked, aiHist, dmUnreadHint = 0 } = data;
  const {
    showAdd,
    showAI,
    showMan,
    showAuth,
    cookRecipe,
    showShop,
    showSub,
    showNotif,
    ns,
    showHist,
    showUpgrade,
    showNut,
    showCols,
    showPlan,
    showDiet,
    showGam,
    viewingUser,
    viewingUserFull,
    showChatFloat,
    initialDMUser,
    showPerkShop,
    showUnifiedShop,
    showOnboard,
    showReport,
    aiCategory,
    manCategory,
  } = state;
  const {
    setShowAdd,
    setShowAI,
    setShowAuth,
    setCookRecipe,
    setShowShop,
    setShopList,
    setShopChecked,
    setShowSub,
    setShowNotif,
    setShowHist,
    setShowUpgrade,
    setShowNut,
    setShowCols,
    setShowPlan,
    setShowDiet,
    setDietPrefs,
    setShowGam,
    setViewingUser,
    setViewingUserFull,
    setShowChatFloat,
    setInitialDMUser,
    setShowPerkShop,
    setPerkShopKey,
    setShowUnifiedShop,
    setShowOnboard,
    setShowReport,
    clrNotif,
    setShellToast,
  } = setters;
  const {
    closeAuth,
    doLg,
    onUpgraded,
    openAI,
    openManual,
    closeAI,
    closeManual,
    aiDone,
    manDone,
    openSelection,
    setView,
    openDMWithUser,
  } = callbacks;
  const { getProfApp, getOnboarded } = helpers;
  const {
    AddChoiceMdl,
    GenMdl,
    ManMdl,
    AuthMdl,
    CookingMode,
    ShoppingListMdl,
    SubMdl,
    NotifMdl,
    HistMdl,
    UpgradeMdl,
    NutritionGoalsMdl,
    CollectionsMdl,
    MealPlannerMdl,
    DietPrefsMdl,
    GamMdl,
    UserProfilePreview,
    UserProfileFullView,
    PerkShopMdl,
    UnifiedShopMdl,
    ChatFloatMdl,
    OnboardingMdl,
    ReportMdl,
  } = components;
  const favoritePublicRecipes = pub.filter((r) => favs.includes(r.id));
  const selectableRecipes = [...priv, ...favoritePublicRecipes].filter(
    (recipe, index, arr) => arr.findIndex((x) => x.id === recipe.id) === index
  );
  const openRecipeAndSetView = (recipe) => {
    const type = priv.some((p) => p.id === recipe.id) ? "pr" : "pub";
    openSelection(recipe.id, type);
    setView(type === "pr" ? "my" : "dis");
  };
  const handlePerkPurchase = () => setPerkShopKey((k) => k + 1);

  return (
    <>
      {showAdd && sess && (
        <AddChoiceMdl
          C={C}
          t={t}
          lang={lang}
          onAI={(cat) => {
            setShowAdd(false);
            openAI(cat);
          }}
          onM={(cat) => {
            setShowAdd(false);
            openManual(cat);
          }}
          onCl={() => setShowAdd(false)}
        />
      )}
      {showAI && sess && (
        <GenMdl
          C={C}
          t={t}
          lang={lang}
          sess={sess}
          onCl={closeAI}
          onDn={aiDone}
          onUpgrade={() => {
            setShowAI(false);
            setShowSub(true);
          }}
          category={aiCategory}
        />
      )}
      {showMan && sess && (
        <ManMdl C={C} t={t} lang={lang} onCl={closeManual} onSv={manDone} category={manCategory} />
      )}
      {showAuth && (
        <AuthMdl
          C={C}
          t={t}
          mode={showAuth}
          onSw={(m) => setShowAuth(m)}
          onCl={closeAuth}
          onLg={doLg}
        />
      )}
      {cookRecipe && (
        <CookingMode C={C} t={t} lang={lang} r={cookRecipe} onClose={() => setCookRecipe(null)} />
      )}
      {showShop && (
        <ShoppingListMdl
          C={C}
          t={t}
          lang={lang}
          recipes={shopList}
          checked={shopChecked}
          onCheckedChange={setShopChecked}
          onRemove={(id) => setShopList((sl) => sl.filter((x) => x.id !== id))}
          onClear={() => {
            setShopList([]);
            setShopChecked({});
          }}
          onClose={() => setShowShop(false)}
        />
      )}
      {showSub && sess && (
        <SubMdl
          C={C}
          t={t}
          lang={lang}
          sess={sess}
          onCl={() => setShowSub(false)}
          onUpgraded={onUpgraded}
          onShellToast={setShellToast}
        />
      )}
      {showNotif && sess && (
        <NotifMdl
          C={C}
          t={t}
          sess={sess}
          pub={pub}
          ns={ns}
          onCl={() => setShowNotif(false)}
          onClr={clrNotif}
        />
      )}
      {showHist && sess && (
        <HistMdl
          C={C}
          t={t}
          hist={aiHist}
          onCl={() => setShowHist(false)}
          onSel={(id) => {
            openSelection(id, "pr");
            setView("my");
            setShowHist(false);
          }}
        />
      )}
      {showUpgrade && (
        <UpgradeMdl
          C={C}
          t={t}
          reason={showUpgrade}
          onCl={() => setShowUpgrade(null)}
          onSub={() => setShowSub(true)}
        />
      )}
      {showNut && sess && <NutritionGoalsMdl C={C} t={t} onClose={() => setShowNut(false)} />}
      {showCols && (
        <CollectionsMdl
          C={C}
          t={t}
          lang={lang}
          recipes={selectableRecipes}
          onClose={() => setShowCols(false)}
          onSelect={(recipe) => {
            setShowCols(false);
            openRecipeAndSetView(recipe);
          }}
        />
      )}
      {showPlan && sess && (
        <MealPlannerMdl
          C={C}
          t={t}
          recipes={selectableRecipes}
          onClose={() => setShowPlan(false)}
          onSelectRecipe={(recipe) => {
            setShowPlan(false);
            openRecipeAndSetView(recipe);
          }}
        />
      )}
      {showDiet && sess && (
        <DietPrefsMdl
          C={C}
          t={t}
          lang={lang}
          onClose={() => setShowDiet(false)}
          onSave={(p) => setDietPrefs(p)}
        />
      )}
      {showGam && sess && (
        <GamMdl C={C} t={t} sess={sess} pub={pub} onClose={() => setShowGam(false)} />
      )}
      {viewingUser && !viewingUserFull && (
        <UserProfilePreview
          C={C}
          lang={lang}
          uid={viewingUser.id}
          username={viewingUser.username}
          pub={pub}
          sess={sess}
          onOpenDMUser={openDMWithUser}
          onClose={() => setViewingUser(null)}
          onViewFull={() => {
            setViewingUserFull({ ...viewingUser });
            setViewingUser(null);
          }}
          onShellToast={setShellToast}
        />
      )}
      {viewingUserFull && (
        <UserProfileFullView
          C={C}
          lang={lang}
          uid={viewingUserFull.id}
          username={viewingUserFull.username}
          pub={pub}
          sess={sess}
          onOpenDMUser={openDMWithUser}
          onClose={() => setViewingUserFull(null)}
          profData={viewingUserFull.id === sess?.id ? getProfApp() : null}
        />
      )}
      {sess && !showChatFloat && (
        <button
          type="button"
          onClick={() => setShowChatFloat(true)}
          title={lang === "pl" ? "Otwórz czat" : "Open chat"}
          aria-label={lang === "pl" ? "Otwórz czat" : "Open chat"}
          style={{
            position: "fixed",
            right: 18,
            bottom: isMobile ? "calc(68px + env(safe-area-inset-bottom))" : 18,
            zIndex: 1000,
            width: 52,
            height: 52,
            minWidth: 52,
            minHeight: 52,
            borderRadius: "50%",
            border: `1px solid ${C.bl}55`,
            background: `linear-gradient(135deg, ${C.bl}22, ${C.am}22)`,
            color: C.tx,
            cursor: "pointer",
            fontSize: 22,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 10px 24px rgba(0,0,0,0.35)",
            touchAction: "manipulation",
          }}
        >
          {dmUnreadHint > 0 && (
            <span
              style={{
                position: "absolute",
                top: -3,
                right: -3,
                background: C.rd,
                color: "#fff",
                borderRadius: 999,
                minWidth: 18,
                height: 18,
                padding: "0 5px",
                fontSize: 10,
                lineHeight: "18px",
                fontWeight: 700,
                border: `1px solid ${C.card}`,
              }}
            >
              {dmUnreadHint > 9 ? "9+" : dmUnreadHint}
            </span>
          )}
          💬
        </button>
      )}
      {showPerkShop && sess && (
        <PerkShopMdl
          C={C}
          t={t}
          lang={lang}
          sess={sess}
          onClose={() => setShowPerkShop(false)}
          onBought={handlePerkPurchase}
        />
      )}
      {showUnifiedShop && sess && (
        <UnifiedShopMdl
          C={C}
          t={t}
          lang={lang}
          sess={sess}
          onClose={() => setShowUnifiedShop(false)}
          onBought={handlePerkPurchase}
          onUpgraded={onUpgraded}
          onShellToast={setShellToast}
        />
      )}
      {showChatFloat && sess && (
        <ChatFloatMdl
          C={C}
          t={t}
          lang={lang}
          sess={sess}
          pub={pub}
          onClose={() => setShowChatFloat(false)}
          onViewUser={(u) => setViewingUser(u)}
          onOpenRecipe={(recipeId) => {
            const rec = (pub || []).find((r) => String(r.id) === String(recipeId));
            if (rec) {
              openSelection(rec.id, "pub");
              setView("dis");
              setShowChatFloat(false);
            }
          }}
          initialDMUser={initialDMUser}
          onConsumeInitialDMUser={() => setInitialDMUser(null)}
          isMobile={isMobile}
        />
      )}
      {showOnboard && sess && !getOnboarded() && (
        <OnboardingMdl
          C={C}
          t={t}
          lang={lang}
          sess={sess}
          onClose={() => setShowOnboard(false)}
          onShowShop={() => setShowUnifiedShop(true)}
        />
      )}
      {showReport && (
        <ReportMdl
          C={C}
          t={t}
          lang={lang}
          type={showReport.type}
          targetId={showReport.targetId}
          targetName={showReport.targetName}
          reporterSess={sess}
          onClose={() => setShowReport(null)}
        />
      )}
    </>
  );
}
