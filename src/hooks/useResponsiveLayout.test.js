import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BREAKPOINTS } from "../constants.js";
import { useResponsiveLayout } from "./useResponsiveLayout.js";

describe("useResponsiveLayout", () => {
  it("works when matchMedia is present and window resizes", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (query) => ({
        matches: window.innerWidth < Number.parseInt(query.match(/\d+/)?.[0] || "0", 10),
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }),
    });

    window.innerWidth = 900;
    const { result } = renderHook(() => useResponsiveLayout(BREAKPOINTS.md));
    expect(result.current).toBe(false);

    act(() => {
      window.innerWidth = 500;
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(true);
  });

  it("returns true below breakpoint and updates on resize", () => {
    window.innerWidth = 500;
    const { result } = renderHook(() => useResponsiveLayout(BREAKPOINTS.md));

    expect(result.current).toBe(true);

    act(() => {
      window.innerWidth = 900;
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(false);

    act(() => {
      window.innerWidth = 320;
      window.dispatchEvent(new Event("resize"));
    });
    expect(result.current).toBe(true);
  });
});
