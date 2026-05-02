import { useMemo } from "react";
import { recipeMatches } from "../utils.js";

export function useRecipeSearchSuggestions(pool, search) {
  return useMemo(() => {
    const query = String(search || "").trim();
    if (query.length < 2) return [];
    return [
      ...new Map(
        (pool || [])
          .filter((recipe) => recipeMatches(recipe, query))
          .slice(0, 8)
          .map((recipe) => [recipe.id, recipe])
      ).values(),
    ];
  }, [pool, search]);
}
