import { useCallback, useState } from "react";

const PRIV_ORDER_STORAGE_KEY = "kai_priv_order";

export function useRecipeDnDOrder(priv) {
  const [privOrder, setPrivOrder] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(PRIV_ORDER_STORAGE_KEY) || "null") || null;
    } catch {
      return null;
    }
  });
  const [dragOverId, setDragOverId] = useState(null);

  const savePrivOrder = useCallback((order) => {
    localStorage.setItem(PRIV_ORDER_STORAGE_KEY, JSON.stringify(order));
    setPrivOrder(order);
  }, []);

  const getOrderedPriv = useCallback((list, order) => {
    if (!order) return list;
    const byId = Object.fromEntries((list || []).map((r) => [r.id, r]));
    const ordered = order.map((id) => byId[id]).filter(Boolean);
    const orderSet = new Set(order);
    const extra = (list || []).filter((r) => !orderSet.has(r.id));
    return [...ordered, ...extra];
  }, []);

  const onDragStartRecipe = useCallback((e, id) => {
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.effectAllowed = "move";
  }, []);

  const onDragOverRecipe = useCallback((e, id) => {
    e.preventDefault();
    setDragOverId(id);
  }, []);

  const onDropRecipe = useCallback(
    (e, targetId) => {
      e.preventDefault();
      setDragOverId(null);
      const dragId = e.dataTransfer.getData("text/plain");
      if (!dragId || dragId === targetId) return;
      const ordered = getOrderedPriv(priv, privOrder);
      const from = ordered.findIndex((r) => r.id === dragId);
      const to = ordered.findIndex((r) => r.id === targetId);
      if (from === -1 || to === -1) return;
      const next = [...ordered];
      next.splice(to, 0, next.splice(from, 1)[0]);
      savePrivOrder(next.map((r) => r.id));
    },
    [getOrderedPriv, priv, privOrder, savePrivOrder]
  );

  const clearDragOverRecipe = useCallback(() => {
    setDragOverId(null);
  }, []);

  return {
    privOrder,
    dragOverId,
    getOrderedPriv,
    onDragStartRecipe,
    onDragOverRecipe,
    onDropRecipe,
    clearDragOverRecipe,
  };
}
