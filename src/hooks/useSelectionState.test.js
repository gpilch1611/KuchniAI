import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSelectionState } from "./useSelectionState.js";

describe("useSelectionState", () => {
  it("starts empty and opens then resets selection", () => {
    const { result } = renderHook(() => useSelectionState());

    expect(result.current.selId).toBeNull();
    expect(result.current.selT).toBeNull();

    act(() => {
      result.current.openSelection("recipe-1", "recipe");
    });

    expect(result.current.selId).toBe("recipe-1");
    expect(result.current.selT).toBe("recipe");

    act(() => {
      result.current.resetSelection();
    });

    expect(result.current.selId).toBeNull();
    expect(result.current.selT).toBeNull();
  });
});
