import { useEffect } from "react";

export function usePlannerPantryLiveSync(userId, deps) {
  useEffect(() => {
    if (!userId) return;
  }, [userId]);
}
