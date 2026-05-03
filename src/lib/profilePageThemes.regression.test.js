import { describe, expect, it } from "vitest";
import {
  getProfileThemeMeta,
  normalizeExtUrl,
  PROF_PAGE_THEMES,
} from "./profilePageThemes.js";

describe("profilePageThemes", () => {
  it("getProfileThemeMeta falls back to none", () => {
    expect(getProfileThemeMeta(undefined).name).toBe(PROF_PAGE_THEMES.none.name);
    expect(getProfileThemeMeta("bogus___").icon).toBe(PROF_PAGE_THEMES.none.icon);
    expect(getProfileThemeMeta("ocean").icon).toBe("🌊");
    expect(getProfileThemeMeta("mist").tier).toBe("premium");
  });

  it("normalizeExtUrl adds https for bare host", () => {
    expect(normalizeExtUrl("")).toBe("");
    expect(normalizeExtUrl("  ")).toBe("");
    expect(normalizeExtUrl("https://x.com/y")).toBe("https://x.com/y");
    expect(normalizeExtUrl("instagr.am/foo")).toBe("https://instagr.am/foo");
  });
});
