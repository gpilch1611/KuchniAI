import { useEffect } from "react";

export function useShoppingRemoteSync(userId, deps) {
  useEffect(() => {
    if (!userId) return;
  }, [userId]);
}
