import { useEffect } from "react";

export function useEscapeCloseStack(config) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const ae = document.activeElement;
      if (
        ae &&
        (ae.tagName === "INPUT" ||
          ae.tagName === "TEXTAREA" ||
          ae.tagName === "SELECT" ||
          ae.isContentEditable)
      )
        return;

      if (config.cookRecipe) {
        e.preventDefault();
        config.setCookRecipe(null);
        return;
      }
      if (config.showChatFloat) {
        e.preventDefault();
        config.setShowChatFloat(false);
        return;
      }
      if (config.viewingUserFull) {
        e.preventDefault();
        config.setViewingUserFull(null);
        return;
      }
      if (config.viewingUser) {
        e.preventDefault();
        config.setViewingUser(null);
        return;
      }
      if (config.showReport) {
        e.preventDefault();
        config.setShowReport(null);
        return;
      }
      if (config.showOnboard) {
        e.preventDefault();
        config.setShowOnboard(false);
        return;
      }
      if (config.showPerkShop) {
        e.preventDefault();
        config.setShowPerkShop(false);
        return;
      }
      if (config.showUnifiedShop) {
        e.preventDefault();
        config.setShowUnifiedShop(false);
        return;
      }
      if (config.showSub) {
        e.preventDefault();
        config.setShowSub(false);
        return;
      }
      if (config.showUpgrade) {
        e.preventDefault();
        config.setShowUpgrade(null);
        return;
      }
      if (config.showShop) {
        e.preventDefault();
        config.setShowShop(false);
        return;
      }
      if (config.showHist) {
        e.preventDefault();
        config.setShowHist(false);
        return;
      }
      if (config.showNotif) {
        e.preventDefault();
        config.setShowNotif(false);
        return;
      }
      if (config.showNut) {
        e.preventDefault();
        config.setShowNut(false);
        return;
      }
      if (config.showCols) {
        e.preventDefault();
        config.setShowCols(false);
        return;
      }
      if (config.showPlan) {
        e.preventDefault();
        config.setShowPlan(false);
        return;
      }
      if (config.showDiet) {
        e.preventDefault();
        config.setShowDiet(false);
        return;
      }
      if (config.showGam) {
        e.preventDefault();
        config.setShowGam(false);
        return;
      }
      if (config.showAI) {
        e.preventDefault();
        config.setShowAI(false);
        config.setAiCategory(null);
        return;
      }
      if (config.showMan) {
        e.preventDefault();
        config.setShowMan(false);
        config.setManCategory(null);
        return;
      }
      if (config.showAdd) {
        e.preventDefault();
        config.setShowAdd(false);
        return;
      }
      if (config.showAuth) {
        e.preventDefault();
        config.setShowAuth(null);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- whole `config` omitted to avoid re-binding all Escape handlers each render
  }, [
    config.cookRecipe,
    config.showChatFloat,
    config.viewingUserFull,
    config.viewingUser,
    config.showReport,
    config.showOnboard,
    config.showPerkShop,
    config.showUnifiedShop,
    config.showSub,
    config.showUpgrade,
    config.showShop,
    config.showHist,
    config.showNotif,
    config.showNut,
    config.showCols,
    config.showPlan,
    config.showDiet,
    config.showGam,
    config.showAI,
    config.showMan,
    config.showAdd,
    config.showAuth,
    config.setCookRecipe,
    config.setShowChatFloat,
    config.setViewingUserFull,
    config.setViewingUser,
    config.setShowReport,
    config.setShowOnboard,
    config.setShowPerkShop,
    config.setShowUnifiedShop,
    config.setShowSub,
    config.setShowUpgrade,
    config.setShowShop,
    config.setShowHist,
    config.setShowNotif,
    config.setShowNut,
    config.setShowCols,
    config.setShowPlan,
    config.setShowDiet,
    config.setShowGam,
    config.setShowAI,
    config.setAiCategory,
    config.setShowMan,
    config.setManCategory,
    config.setShowAdd,
    config.setShowAuth,
  ]);
}
