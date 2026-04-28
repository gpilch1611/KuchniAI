import { useMemo, useState } from 'react';
import { filterRecipes, sortRecipes } from '../utils.js';
import { useRecipeSearchSuggestions } from './useRecipeSearchSuggestions.js';

export function useHomeFilters(config) {
  const { view, pub, priv, sort, getOrderedPriv, privOrder } = config;
  const [fM, setFM] = useState('all');
  const [fF, setFF] = useState('all');
  const [srch, setSrch] = useState('');

  const iP = view === 'dis';
  const orderedPriv = getOrderedPriv(priv, privOrder);
  const base = iP ? pub : orderedPriv;
  const searchSuggestions = useRecipeSearchSuggestions(base, srch);

  const disp = useMemo(
    () => ((!iP && !srch && fM === 'all' && fF === 'all')
      ? filterRecipes(base, { meatFilter: fM, flavorFilter: fF, search: srch })
      : sortRecipes(
          filterRecipes(base, { meatFilter: fM, flavorFilter: fF, search: srch }),
          sort,
          iP,
        )),
    [iP, srch, fM, fF, base, sort],
  );

  const filtersActive = !!String(srch || '').trim() || fM !== 'all' || fF !== 'all';
  const resetDiscoverFilters = () => {
    setSrch('');
    setFM('all');
    setFF('all');
  };

  return {
    fM,
    setFM,
    fF,
    setFF,
    srch,
    setSrch,
    filtersActive,
    resetDiscoverFilters,
    base,
    disp,
    searchSuggestions,
  };
}
