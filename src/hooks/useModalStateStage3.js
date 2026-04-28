import { useState } from 'react';

export function useModalStateStage3() {
  const [showNut, setShowNut] = useState(false);
  const [showCols, setShowCols] = useState(false);
  const [showPlan, setShowPlan] = useState(false);
  const [showPantry, setShowPantry] = useState(false);
  const [showDiet, setShowDiet] = useState(false);
  const [showGam, setShowGam] = useState(false);
  const [showHist, setShowHist] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showChatFloat, setShowChatFloat] = useState(false);

  return {
    showNut,
    setShowNut,
    showCols,
    setShowCols,
    showPlan,
    setShowPlan,
    showPantry,
    setShowPantry,
    showDiet,
    setShowDiet,
    showGam,
    setShowGam,
    showHist,
    setShowHist,
    showNotif,
    setShowNotif,
    showChatFloat,
    setShowChatFloat,
  };
}
