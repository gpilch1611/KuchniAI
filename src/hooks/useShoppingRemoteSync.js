import { useEffect, useRef } from 'react';
import { getShoppingStateRemote, replaceShoppingStateRemote } from '../lib/api.js';

export function useShoppingRemoteSync({
  appReady,
  userId,
  shopList,
  shopChecked,
  setShopList,
  setShopChecked,
}) {
  const hydratedRef = useRef(false);
  const skipNextPushRef = useRef(false);

  useEffect(() => {
    if (!appReady || !userId) {
      hydratedRef.current = false;
      return;
    }

    let alive = true;
    hydratedRef.current = false;

    (async () => {
      try {
        const remote = await getShoppingStateRemote();
        if (!alive) return;
        if (remote?.available) {
          skipNextPushRef.current = true;
          setShopList(Array.isArray(remote.recipes) ? remote.recipes : []);
          setShopChecked(remote.checked && typeof remote.checked === 'object' ? remote.checked : {});
        }
      } catch {
        // Local shopping state remains the source of truth if remote sync is unavailable.
      } finally {
        if (alive) hydratedRef.current = true;
      }
    })();

    return () => {
      alive = false;
    };
  }, [appReady, userId, setShopList, setShopChecked]);

  useEffect(() => {
    if (!appReady || !userId || !hydratedRef.current) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    const tid = setTimeout(() => {
      replaceShoppingStateRemote({ recipes: shopList, checked: shopChecked }).catch(() => {});
    }, 500);

    return () => clearTimeout(tid);
  }, [appReady, userId, shopList, shopChecked]);
}
