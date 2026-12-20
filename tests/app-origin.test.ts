import { afterEach, describe, expect, it, vi } from "vitest";
import { appOrigin, canonicalLoginRedirect } from "../src/lib/app-origin";

afterEach(() => vi.unstubAllEnvs());
describe("Canonical origin for deployment", () => {
  it("moves an alias to the canonical login before a PKCE cookie is created", () => {
    vi.stubEnv("APP_ORIGIN", "https://ensayo.example.test");
    expect(canonicalLoginRedirect("preview.example.test")).toBe(
      "https://ensayo.example.test/login",
    );
    expect(canonicalLoginRedirect("ENSAYO.EXAMPLE.TEST")).toBeNull();
  });
  it("does not redirect a local login with no configured canonical origin", () => {
    vi.stubEnv("APP_ORIGIN", "");
    expect(canonicalLoginRedirect("localhost:3000")).toBeNull();
  });
  it("uses the configured URL instead of an internal host or forwarded destination", () => {
    vi.stubEnv("APP_ORIGIN", "https://ensayo.example.test");
    expect(
      appOrigin(
        "http://localhost:3000/auth/callback?next=https://outside.test",
      ),
    ).toBe("https://ensayo.example.test");
  });
  it("requires a configured origin in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("APP_ORIGIN", "");
    expect(() => appOrigin("http://localhost:3000")).toThrow(
      "APP_ORIGIN_REQUIRED",
    );
  });
  it("rejects credentials, paths and query parameters in configuration", () => {
    for (const value of [
      "https://user:password@example.test",
      "https://example.test/path",
      "https://example.test?next=elsewhere",
    ]) {
      vi.stubEnv("APP_ORIGIN", value);
      expect(() => appOrigin("http://localhost:3000")).toThrow(
        "APP_ORIGIN_INVALID",
      );
    }
  });
  it("requires HTTPS on Vercel and permits the local development fallback", () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("APP_ORIGIN", "http://example.test");
    expect(() => appOrigin("http://localhost:3000")).toThrow(
      "APP_ORIGIN_INVALID",
    );
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("APP_ORIGIN", "");
    expect(appOrigin("http://localhost:3000/auth/callback")).toBe(
      "http://localhost:3000",
    );
  });
});
