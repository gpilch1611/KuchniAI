import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  refreshMyCommentsCount,
  useNotificationsState,
} from "./useNotificationsState.js";
import * as api from "../lib/api.js";

describe("refreshMyCommentsCount", () => {
  it("counts only unseen comments on my published recipes", () => {
    const sess = { id: "me" };
    const seenAt = new Date("2026-01-01T10:00:00.000Z").getTime();
    const pub = [
      {
        authorId: "me",
        comments: [
          { userId: "other", createdAt: "2026-01-01T11:00:00.000Z" },
          { userId: "other", createdAt: "2025-12-31T09:00:00.000Z" },
          { userId: "me", createdAt: "2026-01-01T12:00:00.000Z" },
        ],
      },
      {
        authorId: "someone-else",
        comments: [{ userId: "other", createdAt: "2026-01-01T13:00:00.000Z" }],
      },
    ];

    expect(refreshMyCommentsCount(pub, sess, seenAt)).toBe(1);
  });
});

describe("useNotificationsState", () => {
  it("clears notification count and persists seen timestamp", async () => {
    const setShowNotif = vi.fn();
    const setNotifSeenAtSpy = vi
      .spyOn(api, "setNotifSeenAt")
      .mockResolvedValue(undefined);
    const sess = { id: "u-1" };

    const { result } = renderHook(() =>
      useNotificationsState({ sess, setShowNotif }),
    );

    act(() => {
      result.current.setNc(4);
    });
    expect(result.current.nc).toBe(4);

    await act(async () => {
      await result.current.clrNotif();
    });

    expect(result.current.nc).toBe(0);
    expect(result.current.ns).toBeTypeOf("number");
    expect(setNotifSeenAtSpy).toHaveBeenCalledOnce();
    expect(setNotifSeenAtSpy).toHaveBeenCalledWith("u-1", result.current.ns);
    expect(setShowNotif).toHaveBeenCalledWith(false);
  });
});
