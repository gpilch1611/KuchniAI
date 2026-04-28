import { useState } from 'react';

export function useModalStateStage2() {
  const [showSub, setShowSub] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(null);
  const [showShop, setShowShop] = useState(false);
  const [showUnifiedShop, setShowUnifiedShop] = useState(false);
  const [showPerkShop, setShowPerkShop] = useState(false);
  const [showReport, setShowReport] = useState(null);

  return {
    showSub,
    setShowSub,
    showUpgrade,
    setShowUpgrade,
    showShop,
    setShowShop,
    showUnifiedShop,
    setShowUnifiedShop,
    showPerkShop,
    setShowPerkShop,
    showReport,
    setShowReport,
  };
}
