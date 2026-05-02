import { useState } from "react";

export function useModalStateStage1() {
  const [showAI, setShowAI] = useState(false);
  const [showMan, setShowMan] = useState(false);
  const [showAuth, setShowAuth] = useState(null);
  const [aiCategory, setAiCategory] = useState(null);
  const [manCategory, setManCategory] = useState(null);

  const openAI = (category) => {
    setAiCategory(category ?? null);
    setShowAI(true);
  };

  const closeAI = () => {
    setShowAI(false);
    setAiCategory(null);
  };

  const openManual = (category) => {
    setManCategory(category ?? null);
    setShowMan(true);
  };

  const closeManual = () => {
    setShowMan(false);
    setManCategory(null);
  };

  const openAuth = (mode) => {
    setShowAuth(mode ?? null);
  };

  const closeAuth = () => {
    setShowAuth(null);
  };

  return {
    showAI,
    showMan,
    showAuth,
    aiCategory,
    manCategory,
    setShowAI,
    setShowMan,
    setShowAuth,
    setAiCategory,
    setManCategory,
    openAI,
    closeAI,
    openManual,
    closeManual,
    openAuth,
    closeAuth,
  };
}
