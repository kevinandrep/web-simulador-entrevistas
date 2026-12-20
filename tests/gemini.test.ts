import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createToken } = vi.hoisted(() => ({
  createToken: vi.fn(async () => ({ name: "auth_tokens/fictional-token" })),
}));

vi.mock("server-only", () => ({}));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    authTokens = { create: createToken };
  },
  Modality: { AUDIO: "AUDIO" },
}));

import { createLiveToken } from "../src/lib/gemini";
import { examplePlan } from "../src/lib/examples";

describe("Live token restrictions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-19T12:00:00Z"));
    vi.stubEnv("GEMINI_API_KEY", "fictional-key-no-network");
    createToken.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("issues a single-use five-minute credential with a thirty-second start window", async () => {
    const credential = await createLiveToken(examplePlan);
    expect(credential.expiresAt).toBe("2026-12-19T12:05:00.000Z");
    expect(createToken).toHaveBeenCalledWith({
      config: {
        uses: 1,
        expireTime: "2026-12-19T12:05:00.000Z",
        newSessionExpireTime: "2026-12-19T12:00:30.000Z",
        liveConnectConstraints: {
          model: credential.model,
          config: credential.config,
        },
      },
    });
  });
});
