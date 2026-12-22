import { describe, expect, it } from "vitest";
import {
  normalizeAuthResult,
  normalizeChallenge,
  getMfaErrorMessage,
} from "./mfaUtils";

describe("MFA response utilities", () => {
  it("recognizes authenticated login responses", () => {
    expect(normalizeAuthResult({ User: { EmployeeID: "1" }, Token: "final-token" }).type)
      .toBe("Authenticated");
  });

  it("recognizes MFA and enrollment states", () => {
    expect(normalizeAuthResult({ State: "MFARequired" }).type).toBe("MFARequired");
    expect(normalizeAuthResult({ authenticationState: "MFAEnrollmentRequired" }).type)
      .toBe("MFAEnrollmentRequired");
    expect(normalizeAuthResult({ State: "MFAEnrollmentRequired" }).type)
      .toBe("MFAEnrollmentRequired");
  });

  it("normalizes challenge properties without persisting secrets", () => {
    const challenge = normalizeChallenge({
      ChallengeId: "challenge-1",
      ChallengeToken: "opaque",
      ExpiresInSeconds: 300,
      Purpose: "login",
    }, "password");
    expect(challenge.challengeId).toBe("challenge-1");
    expect(challenge.challengeToken).toBe("opaque");
    expect(challenge.authenticationSource).toBe("password");
  });

  it("maps replay and invalid-code backend codes", () => {
    expect(getMfaErrorMessage({ response: { data: { Code: "MFA_REPLAY_DETECTED" } } }))
      .toContain("already been used");
    expect(getMfaErrorMessage({ response: { data: { Code: "MFA_INVALID_CODE" } } }))
      .toContain("incorrect");
  });
});
