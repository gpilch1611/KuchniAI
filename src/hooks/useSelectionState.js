import { useCallback, useState } from "react";

export function useSelectionState() {
  const [selId, setSelId] = useState(null);
  const [selT, setSelT] = useState(null);

  const resetSelection = useCallback(() => {
    setSelId(null);
    setSelT(null);
  }, []);

  const openSelection = useCallback((id, type) => {
    setSelId(id);
    setSelT(type);
  }, []);

  return {
    selId,
    selT,
    setSelId,
    setSelT,
    resetSelection,
    openSelection,
  };
}
