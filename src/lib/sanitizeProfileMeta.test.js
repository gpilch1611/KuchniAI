import { describe, it, expect } from "vitest";
import { sanitizeProfileMetaForStorage } from "./sanitizeProfileMeta.js";

describe("sanitizeProfileMetaForStorage", () => {
  it("strips invalid profileTheme", () => {
    const out = sanitizeProfileMetaForStorage({ profileTheme: "bogus_xyz" });
    expect(out.profileTheme).toBe("none");
  });

  it("keeps valid profile theme", () => {
    const out = sanitizeProfileMetaForStorage({ profileTheme: "ocean" });
    expect(out.profileTheme).toBe("ocean");
  });

  it("filters purchasedPerks to known ids", () => {
    const out = sanitizeProfileMetaForStorage({
      purchasedPerks: { th_grill: 1, unknown_hack: 1, also_bad: true },
    });
    expect(out.purchasedPerks.th_grill).toBe(1);
    expect(out.purchasedPerks.unknown_hack).toBeUndefined();
  });
});
