import { beforeEach, describe, expect, it, vi } from "vitest";

const { fromMock, invokeMock, rpcMock } = vi.hoisted(() => ({
  fromMock: vi.fn(),
  invokeMock: vi.fn(),
  rpcMock: vi.fn(),
}));

vi.mock("./supabase.js", () => ({
  supabase: {
    from: fromMock,
    functions: {
      invoke: invokeMock,
    },
    rpc: rpcMock,
  },
}));

import { generateRecipeViaEdge, getAllUsers, getPublicProfilesByUsernames } from "./api.js";

describe("generateRecipeViaEdge regression", () => {
  beforeEach(() => {
    fromMock.mockReset();
    invokeMock.mockReset();
    rpcMock.mockReset();
  });

  it("returns recipe payload and injects correlationId", async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        title: "Zupa pomidorowa",
        portions: 2,
        ingredients: [{ name: "Pomidor", amount: 2, unit: "szt" }],
        steps: ["Pokroj i ugotuj"],
      },
      error: null,
    });

    const result = await generateRecipeViaEdge("zupa");

    expect(result.title).toBe("Zupa pomidorowa");
    expect(result.correlationId).toBeTypeOf("string");
    expect(result.correlationId.length).toBeGreaterThan(8);
  });

  it("passes through chef_chat payload without remapping", async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        mode: "chef_chat",
        message: "To nie jest pytanie o przepis.",
      },
      error: null,
    });

    const result = await generateRecipeViaEdge("hej");

    expect(result.mode).toBe("chef_chat");
    expect(result.message).toContain("nie jest pytanie");
    expect(result.correlationId).toBeTypeOf("string");
  });

  it("maps app-level limit error code from response body", async () => {
    invokeMock.mockResolvedValueOnce({
      data: {
        code: "limit_daily",
        message: "Daily limit reached",
      },
      error: null,
    });

    await expect(generateRecipeViaEdge("kotlet")).rejects.toMatchObject({
      code: "limit_daily",
      edgeMessage: "Daily limit reached",
    });
  });

  it("maps fetch transport error to edge_not_deployed", async () => {
    const error = new Error("Failed to send a request to the Edge Function");
    error.name = "FunctionsFetchError";
    invokeMock.mockResolvedValueOnce({ data: null, error });

    await expect(generateRecipeViaEdge("pizza")).rejects.toMatchObject({
      code: "edge_not_deployed",
      edgeMessage: "Edge function transport failure",
    });
  });
});

describe("profile lookup security regressions", () => {
  beforeEach(() => {
    fromMock.mockReset();
    invokeMock.mockReset();
    rpcMock.mockReset();
  });

  it("does not fall back to direct profile scans when admin RPC is missing", async () => {
    const missingRpc = { code: "PGRST202", message: "Could not find the function admin_list_profiles" };
    rpcMock.mockResolvedValueOnce({ data: null, error: missingRpc });

    await expect(getAllUsers()).rejects.toBe(missingRpc);
    expect(fromMock).not.toHaveBeenCalled();
  });

  it("does not fall back to direct profile scans when public lookup RPC is missing", async () => {
    const missingRpc = { code: "PGRST202", message: "Could not find the function get_public_profiles_by_usernames" };
    rpcMock.mockResolvedValueOnce({ data: null, error: missingRpc });

    await expect(getPublicProfilesByUsernames(["alice"])).rejects.toBe(missingRpc);
    expect(fromMock).not.toHaveBeenCalled();
  });
});
