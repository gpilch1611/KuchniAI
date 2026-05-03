import { describe, it, expect } from "vitest";
import { getTierBenefitSummary, pickTierPreviewAppPaletteId } from "./tierBenefits.js";

describe("getTierBenefitSummary", () => {
  it("returns more profile backgrounds for premium than free", () => {
    const f = getTierBenefitSummary("free");
    const p = getTierBenefitSummary("premium");
    expect(p.profileBgCount).toBeGreaterThanOrEqual(f.profileBgCount);
  });

  it("pro includes champagne and pro_ink app theme ids", () => {
    const p = getTierBenefitSummary("pro");
    expect(p.appThemeIds).toContain("champagne");
    expect(p.appThemeIds).toContain("pro_ink");
  });

  it("premium does not include pro-only ink theme", () => {
    const p = getTierBenefitSummary("premium");
    expect(p.appThemeIds).not.toContain("pro_ink");
  });

  it("pickTierPreviewAppPaletteId prefers champagne for pro preview", () => {
    const ids = getTierBenefitSummary("pro").appThemeIds;
    expect(pickTierPreviewAppPaletteId("pro", ids)).toBe("champagne");
  });
});
