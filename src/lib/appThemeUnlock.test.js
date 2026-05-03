import { describe, it, expect } from "vitest";
import { getUnlockedAppThemeIds, isAppThemeUnlocked } from "./appThemeUnlock.js";

describe("appThemeUnlock", () => {
  it("free tier unlocks only dark and light", () => {
    const ids = getUnlockedAppThemeIds("free", {});
    expect(ids).toContain("dark");
    expect(ids).toContain("light");
    expect(ids).not.toContain("oat");
  });

  it("basic tier unlocks oat", () => {
    expect(isAppThemeUnlocked("oat", "basic", {})).toBe(true);
    expect(isAppThemeUnlocked("forest_night", "basic", {})).toBe(false);
  });

  it("shop perks unlock app themes", () => {
    expect(isAppThemeUnlocked("twilight", "free", { app_twilight: 1 })).toBe(true);
  });

  it("pro tier unlocks pro_ink; premium does not", () => {
    expect(isAppThemeUnlocked("pro_ink", "pro", {})).toBe(true);
    expect(isAppThemeUnlocked("pro_ink", "premium", {})).toBe(false);
  });
});
