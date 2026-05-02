import { describe, expect, it, vi } from "vitest";
import {
  aggregateShoppingItems,
  getFocusableDialogNodes,
  getPlannerHistoryStats,
  getRealtimeMessageKey,
  handleDialogTabKeyDown,
  isRecipeTranslationShapeValid,
  mergeRealtimeMessages,
  normalizeInitialDMUser,
  normalizeOpenDMUser,
} from "./coreHelpers.js";

describe("coreHelpers modal focus helpers", () => {
  it("lists focusable controls inside a container", () => {
    const root = document.createElement("div");
    root.setAttribute("role", "dialog");
    const a = document.createElement("button");
    a.textContent = "A";
    const b = document.createElement("button");
    b.textContent = "B";
    root.append(a, b);
    document.body.append(root);

    const nodes = getFocusableDialogNodes(root);
    expect(nodes.length).toBe(2);

    root.remove();
  });

  it("handleDialogTabKeyDown wraps Tab from last to first focusable", () => {
    const panel = document.createElement("div");
    panel.setAttribute("role", "dialog");
    const a = document.createElement("button");
    a.textContent = "A";
    const b = document.createElement("button");
    b.textContent = "B";
    panel.append(a, b);
    document.body.append(panel);
    b.focus();

    const preventDefault = vi.fn();
    handleDialogTabKeyDown(
      { key: "Tab", altKey: false, target: b, preventDefault },
      panel,
    );

    expect(preventDefault).toHaveBeenCalled();
    expect(document.activeElement).toBe(a);

    panel.remove();
  });
});

describe("coreHelpers AI/social/planner regression", () => {
  it("validates AI recipe translation shape", () => {
    expect(
      isRecipeTranslationShapeValid({
        title: "Tomato Soup",
        ingredients: [{ name: "Tomato" }],
        steps: ["Cook"],
      }),
    ).toBe(true);

    expect(
      isRecipeTranslationShapeValid({
        title: "Chef chat text",
        message: "Need more details",
        ingredients: null,
        steps: null,
      }),
    ).toBe(false);
  });

  it("aggregates shopping ingredients with unit aliases and serving scale", () => {
    const items = aggregateShoppingItems(
      [
        {
          id: "r1",
          portions: 2,
          ingredients: [{ name: "Cebula", amount: 100, unit: "gram" }],
        },
        {
          id: "r2",
          portions: 1,
          ingredients: [{ name: "cebula", amount: 0.5, unit: "kg" }],
        },
      ],
      { r1: 4 },
    );

    expect(items).toEqual([
      { name: "Cebula", unit: "g", amount: 200 },
      { name: "Cebula", unit: "kg", amount: 0.5 },
    ]);
  });

  it("computes planner history top recipes and weekday frequency", () => {
    const stats = getPlannerHistoryStats([
      {
        plan: {
          "2026-01-05": { brk: "r1", lun: "r2", din: null },
          "2026-01-06": { brk: "r1" },
        },
      },
      {
        plan: {
          "2026-01-12": { brk: "r3", lun: "r1" },
        },
      },
    ]);

    expect(stats.topRecipes[0]).toEqual(["r1", 3]);
    expect(stats.dayFreq[1]).toBe(4);
    expect(stats.dayFreq[2]).toBe(1);
  });

  it("normalizes DM bootstrap/open payload variants", () => {
    expect(normalizeInitialDMUser("Anna")).toEqual({ peerId: null, peerName: "Anna" });
    expect(normalizeOpenDMUser("Bob")).toEqual({ id: null, username: "Bob", starterText: "" });
    expect(normalizeInitialDMUser({ id: "u-1", username: "Eva" })).toEqual({
      peerId: "u-1",
      peerName: "Eva",
      starterText: "",
    });
  });

  it("deduplicates realtime social messages via stable key", () => {
    const createdAt = "2026-02-01T10:00:00.000Z";
    const first = { userId: "u1", toUserId: "u2", text: "hej", createdAt };
    const second = { fromUserId: "u1", toUserId: "u2", text: "hej", createdAt };
    const withId = { id: "m-1", text: "x", createdAt };

    expect(getRealtimeMessageKey(withId)).toBe("id:m-1");

    const merged = mergeRealtimeMessages([first], [second, withId], 10);
    expect(merged).toHaveLength(2);
    expect(merged[1].id).toBe("m-1");
  });
});
