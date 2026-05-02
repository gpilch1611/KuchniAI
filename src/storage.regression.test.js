import { beforeEach, describe, expect, it } from "vitest";
import { getShoppingState, saveShoppingState } from "./storage.js";

describe("storage planner/shopping regression", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("normalizes and persists shopping state shape", () => {
    saveShoppingState({
      recipes: [{ id: "r1", title: "A" }, { title: "missing-id" }, null],
      checked: { r1: true },
    });

    expect(getShoppingState()).toEqual({
      recipes: [{ id: "r1", title: "A" }],
      checked: { r1: true },
    });
  });

  it("migrates shopping list from legacy keys with checked map", () => {
    localStorage.setItem(
      "kai_shop_list",
      JSON.stringify([{ id: "r-legacy", title: "Old recipe" }])
    );
    localStorage.setItem("kai_shop_checked", JSON.stringify({ "r-legacy": true }));

    const migrated = getShoppingState();

    expect(migrated.recipes).toHaveLength(1);
    expect(migrated.recipes[0].id).toBe("r-legacy");
    expect(migrated.checked["r-legacy"]).toBe(true);
  });
});
