import { useEffect } from "react";

export function useRecipesLiveSync(userId, deps) {
  useEffect(() => {
    if (!userId) return;
  }, [userId]);
}
