import { describe, expect, it } from "vitest";
import { validateEnvironment } from "../scripts/deployment-config.mjs";

const environment = {
  NEXT_PUBLIC_SUPABASE_URL: "https://fictional.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fictional",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_fictional_server",
  GEMINI_API_KEY: "fictional_gemini_key",
  GEMINI_LIVE_MODEL: "fictional_live_model",
  GEMINI_TEXT_MODEL: "fictional_text_model",
  APP_ORIGIN: "https://ensayo.example.test",
};
describe("Deployment environment checks", () => {
  it("accepts complete HTTPS configuration without requiring a tester list", () => {
    expect(validateEnvironment(environment, { deployment: true })).toEqual([]);
  });
  it("permits localhost locally but rejects it for a public deployment", () => {
    const local = { ...environment, APP_ORIGIN: "http://localhost:3000" };
    expect(validateEnvironment(local)).toEqual([]);
    expect(validateEnvironment(local, { deployment: true })).toHaveLength(1);
  });
  it("rejects missing keys and never includes key values in errors", () => {
    const invalid = {
      ...environment,
      GEMINI_API_KEY: "",
      APP_ORIGIN: "https://username:private-password@example.test",
    };
    const errors = validateEnvironment(invalid, { deployment: true });
    expect(errors).toHaveLength(2);
    expect(errors.join(" ")).not.toContain("private-password");
    expect(errors.join(" ")).not.toContain(
      environment.SUPABASE_SERVICE_ROLE_KEY,
    );
  });
  it("blocks a modern Supabase secret accidentally pasted in the public variable", () => {
    const errors = validateEnvironment({
      ...environment,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
        "sb_secret_another_fictional_secret",
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]).not.toContain("another_fictional_secret");
  });
  it("blocks a legacy service-role token accidentally used as a public key", () => {
    const jwt = `eyJhbGciOiJub25lIn0.${Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url")}.fictional`;
    expect(
      validateEnvironment({
        ...environment,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt,
      }),
    ).toHaveLength(1);
  });
  it("blocks copying the Gemini key into any public environment variable", () => {
    expect(
      validateEnvironment({
        ...environment,
        NEXT_PUBLIC_GEMINI_API_KEY: environment.GEMINI_API_KEY,
      }),
    ).toHaveLength(1);
  });
});
