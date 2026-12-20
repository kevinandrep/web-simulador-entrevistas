import { describe, expect, it } from "vitest";
import {
  feedbackSchema,
  hasEnoughEvidence,
  practiceInput,
  publicError,
  transcriptSchema,
  verifyEvidence,
} from "../src/lib/domain";
import {
  exampleFeedback,
  exampleTranscript,
  scenarios,
} from "../src/lib/examples";

describe("Preparation boundaries", () => {
  const valid = {
    jobText: scenarios[0].description,
    level: "basic",
    skills: ["React"],
    consent: true,
  };
  it("accepts a generic practice and requires explicit consent", () => {
    expect(practiceInput.safeParse(valid).success).toBe(true);
    expect(practiceInput.safeParse({ ...valid, consent: false }).success).toBe(
      false,
    );
  });
  it("rejects oversized inputs and skill lists", () => {
    expect(
      practiceInput.safeParse({ ...valid, jobText: "a".repeat(6001) }).success,
    ).toBe(false);
    expect(
      practiceInput.safeParse({ ...valid, skills: Array(9).fill("SQL") })
        .success,
    ).toBe(false);
  });
});
describe("Feedback evidence", () => {
  it("does not accept the interviewer's words as evidence of a candidate skill", () => {
    const input = feedbackSchema.parse(exampleFeedback);
    input.observations[0].evidence = exampleTranscript[0].text;
    expect(
      verifyEvidence(input, exampleTranscript).observations[0].status,
    ).toBe("insufficient");
    expect(
      verifyEvidence(input, exampleTranscript).observations[0].evidence,
    ).toBe("");
  });
  it("preserves literal candidate evidence and downgrades fabricated quotes", () => {
    expect(
      verifyEvidence(exampleFeedback, exampleTranscript).observations[0].status,
    ).toBe("strength");
    const input = structuredClone(exampleFeedback);
    input.observations[0].evidence =
      "Soy un candidato perfecto con diez años de experiencia.";
    expect(
      verifyEvidence(input, exampleTranscript).observations[0].status,
    ).toBe("insufficient");
  });
  it("requires actual candidate speech, not long interviewer questions", () => {
    expect(
      hasEnoughEvidence([{ role: "interviewer", text: "a".repeat(100) }]),
    ).toBe(false);
    expect(hasEnoughEvidence(exampleTranscript)).toBe(true);
  });
  it("bounds transcript size before sending content to the provider", () => {
    expect(
      transcriptSchema.safeParse(
        Array.from({ length: 6 }, () => ({
          role: "user",
          text: "a".repeat(6000),
        })),
      ).success,
    ).toBe(false);
  });
});
describe("Public error handling", () => {
  it("matches actual database quota errors", () => {
    expect(publicError("USER_QUOTA_EXHAUSTED").status).toBe(429);
    expect(publicError("USER_QUOTA_EXHAUSTED").message).toContain(
      "3 prácticas",
    );
    expect(publicError("GLOBAL_QUOTA_EXHAUSTED").status).toBe(429);
    expect(publicError("LIVE_BUSY").status).toBe(409);
  });
  it("does not expose raw provider messages or secrets", () => {
    expect(publicError("invalid API key secret-value").message).not.toContain(
      "secret-value",
    );
  });
  it("distinguishes the shared daily limit from the provider quota", () => {
    const shared = publicError("GLOBAL_QUOTA_EXHAUSTED");
    expect(shared.message).toContain("5 prácticas");
    expect(shared.message).toContain("00:00 UTC");
    const provider = publicError("RESOURCE_EXHAUSTED 429");
    expect(provider.status).toBe(429);
    expect(provider.message).toContain("proveedor de IA");
    expect(provider.message).not.toContain("00:00 UTC");
  });
});
