import { beforeEach, describe, expect, it, vi } from "vitest";

const { configured, createClient, getUser, redirect } = vi.hoisted(() => ({
  configured: vi.fn(() => true),
  createClient: vi.fn(),
  getUser: vi.fn(),
  redirect: vi.fn((path: string): never => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("../src/lib/supabase/config", () => ({
  isSupabaseConfigured: configured,
}));
vi.mock("../src/lib/supabase/server", () => ({ createClient }));

import { getOptionalSession, requireSession } from "../src/lib/session";

describe("server session navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    configured.mockReturnValue(true);
    createClient.mockResolvedValue({ auth: { getUser } });
    getUser.mockResolvedValue({ data: { user: null }, error: null });
  });

  it("allows public navigation without Supabase configuration", async () => {
    configured.mockReturnValue(false);
    expect(await getOptionalSession()).toBeNull();
    expect(createClient).not.toHaveBeenCalled();
  });

  it("recognizes an existing user without starting another Google login", async () => {
    const user = { id: "fictional-user" };
    getUser.mockResolvedValue({ data: { user }, error: null });
    expect((await requireSession()).user).toEqual(user);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("does not treat an invalid session as signed in", async () => {
    getUser.mockResolvedValue({
      data: { user: { id: "fictional-user" } },
      error: { message: "Session revoked" },
    });
    expect(await getOptionalSession()).toBeNull();
  });

  it("requires login when opening private content without a session", async () => {
    await expect(requireSession()).rejects.toThrow("REDIRECT:/login");
  });
});
