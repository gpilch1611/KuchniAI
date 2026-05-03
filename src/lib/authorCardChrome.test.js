import { describe, expect, it } from "vitest";
import { DK } from "../app/themeConfig.js";
import { getAuthorCardChrome, normalizeCardMetaRaw, pickAuthorCardMeta } from "./authorCardChrome.js";

const C = DK;

describe("pickAuthorCardMeta", () => {
  it("returns null for null input", () => {
    expect(pickAuthorCardMeta(null)).toBeNull();
  });

  it("normalizes partial API payload", () => {
    const m = pickAuthorCardMeta({
      profileTheme: "ocean",
      frameStyle: "sapphire",
      accentStyle: "arcane",
      color: "#60a5fa",
      animation: "glow",
      profileEmblem: "none",
      avatar: "👨‍🍳",
    });
    expect(m.profileTheme).toBe("ocean");
    expect(m.frameStyle).toBe("sapphire");
    expect(m.accentStyle).toBe("arcane");
    expect(m.color).toBe("#60a5fa");
  });

  it("maps snake_case keys from PostgREST-style payloads", () => {
    const m = pickAuthorCardMeta({
      profile_theme: "ocean",
      frame_style: "none",
      accent_style: "none",
    });
    expect(m.profileTheme).toBe("ocean");
    expect(m.frameStyle).toBe("none");
  });

  it("parses JSON string meta when needed", () => {
    const m = pickAuthorCardMeta(JSON.stringify({ profileTheme: "ocean", frameStyle: "none" }));
    expect(m?.profileTheme).toBe("ocean");
  });

  it("uses nickColor when color is absent (legacy profile_meta)", () => {
    const m = pickAuthorCardMeta({
      profileTheme: "ocean",
      frameStyle: "none",
      nickColor: "#60a5fa",
    });
    expect(m.color).toBe("#60a5fa");
  });
});

describe("normalizeCardMetaRaw", () => {
  it("returns null for invalid JSON string", () => {
    expect(normalizeCardMetaRaw("{")).toBeNull();
  });
});

describe("getAuthorCardChrome", () => {
  it("falls back to theme card background when frame is none", () => {
    const chrome = getAuthorCardChrome({
      profileMeta: pickAuthorCardMeta({
        profileTheme: "ocean",
        frameStyle: "none",
      }),
      C,
      density: "feed",
      reducedMotion: true,
    });
    expect(chrome.shell.background).toContain("gradient");
    expect(chrome.shell.border).toMatch(/^\d+px solid /);
  });

  it("strips frame animation in feed density", () => {
    const chrome = getAuthorCardChrome({
      profileMeta: pickAuthorCardMeta({
        profileTheme: "none",
        frameStyle: "sapphire",
      }),
      C,
      density: "feed",
      reducedMotion: false,
    });
    expect(chrome.shell.animation).toBeUndefined();
  });

  it("allows frame animation string in preview density when frame animates", () => {
    const chrome = getAuthorCardChrome({
      profileMeta: pickAuthorCardMeta({
        profileTheme: "none",
        frameStyle: "sapphire",
      }),
      C,
      density: "preview",
      reducedMotion: false,
    });
    expect(String(chrome.shell.animation || "")).toContain("profileHeroFrameSapphire");
  });
});
