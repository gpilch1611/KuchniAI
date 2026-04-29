import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const OverlayDepthCtx = createContext(null);

export function OverlayDepthProvider({ children }) {
  const [depth, setDepth] = useState(0);
  const inc = useCallback(() => setDepth(d => d + 1), []);
  const dec = useCallback(() => setDepth(d => Math.max(0, d - 1)), []);
  const api = useMemo(() => ({ depth, inc, dec }), [depth, inc, dec]);
  return <OverlayDepthCtx.Provider value={api}>{children}</OverlayDepthCtx.Provider>;
}

export function useOverlayDepth() {
  const v = useContext(OverlayDepthCtx);
  return v?.depth ?? 0;
}

/** Portaled leaf overlays (CostMdl) — increments depth so main shell stays focusable when only subtree portals exist. */
export function useRegisterLeafOverlay(active) {
  const ctx = useContext(OverlayDepthCtx);
  useEffect(() => {
    if (!active || !ctx) return;
    ctx.inc();
    return ctx.dec;
  }, [active, ctx]);
}
