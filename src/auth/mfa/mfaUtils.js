export const MFA_STATES = {
  AUTHENTICATED: "Authenticated",
  REQUIRED: "MFARequired",
  ENROLLMENT_REQUIRED: "MFAEnrollmentRequired",
  FAILED: "AuthenticationFailed",
};

export const getResponseValue = (value, ...keys) => {
  for (const key of keys) {
    if (value?.[key] !== undefined && value?.[key] !== null) return value[key];
  }
  return undefined;
};

export const normalizeAuthResult = (response) => {
  const result = response?.data ?? response;
  const success = getResponseValue(result, "Success", "success");
  if (success === false || success === "false") {
    return { type: MFA_STATES.FAILED, result };
  }
  const rawState =
    getResponseValue(
      result,
      "AuthenticationState",
      "authenticationState",
      "State",
      "state",
      "Status",
      "status",
    ) ||
    (result?.Token || result?.token ? MFA_STATES.AUTHENTICATED : "");

  const state =
    String(rawState).replace(/[\s_-]/g, "").toLowerCase();

  if (
    state.includes("mfaenrollment") ||
    state.includes("enrollmentrequired")
  ) return { type: MFA_STATES.ENROLLMENT_REQUIRED, result };
  if (state.includes("mfarequired") || state.includes("multifactorauthrequired")) {
    return { type: MFA_STATES.REQUIRED, result };
  }
  if (state.includes("failed") || state === "false") {
    return { type: MFA_STATES.FAILED, result };
  }
  if (result?.Token || result?.token) {
    return { type: MFA_STATES.AUTHENTICATED, result };
  }
  return { type: MFA_STATES.FAILED, result };
};

export const normalizeChallenge = (result, authenticationSource) => {
  const source = result?.Challenge ?? result?.challenge ?? result?.Data ?? result?.data ?? result;
  const challengeId =
    getResponseValue(
      source,
      "MFAChallengeId",
      "mfaChallengeId",
      "ChallengeId",
      "challengeId",
    ) ??
    getResponseValue(
      source?.User ?? source?.user,
      "MFAChallengeId",
      "mfaChallengeId",
      "ChallengeId",
      "challengeId",
    ) ??
    null;
  return {
    clientId:
      getResponseValue(source, "ClientId", "clientId") || null,
    employeeId:
      getResponseValue(source, "EmployeeId", "employeeId") || null,
    authenticationSource:
      getResponseValue(source, "AuthenticationSource", "authenticationSource") ||
      authenticationSource ||
      null,
    challengeId,
    challengeToken:
      getResponseValue(
        source,
        "ChallengeToken",
        "challengeToken",
        "OpaqueChallengeToken",
        "opaqueChallengeToken",
        "Token",
        "token",
      ) || null,
    expiresAt:
      getResponseValue(
        source,
        "ExpiresAtUtc",
        "expiresAtUtc",
        "ExpiresAt",
        "expiresAt",
        "Expiration",
        "expiration",
      ) || null,
    expiresInSeconds:
      getResponseValue(source, "ExpiresIn", "expiresIn", "ExpiresInSeconds", "expiresInSeconds") || null,
    purpose:
      getResponseValue(source, "Purpose", "purpose") || null,
    methods:
      getResponseValue(source, "Methods", "methods", "AvailableMethods", "availableMethods") || [],
  };
};

export const normalizeEnrollment = (response) => {
  const result = response?.data ?? response;
  const success = getResponseValue(result, "Success", "success");
  const challengeToken =
    getResponseValue(result, "ChallengeToken", "challengeToken") || null;
  return {
    success: success === true || String(success).toLowerCase() === "true",
    status:
      getResponseValue(result, "Status", "status") || null,
    message:
      getResponseValue(result, "Message", "message") || null,
    challengeId:
      getResponseValue(
        result,
        "MFAChallengeId",
        "mfaChallengeId",
        "ChallengeId",
        "challengeId",
      ) || null,
    challengeToken,
    secret:
      getResponseValue(result, "Secret", "secret") || null,
    otpauthUri:
      getResponseValue(result, "OtpauthUri", "otpauthUri") || null,
    qrCodeDataUri:
      getResponseValue(
        result,
        "QrCodeDataUri",
        "qrCodeDataUri",
        "QrCode",
        "qrCode",
      ) || null,
    expiresAt:
      getResponseValue(
        result,
        "ExpiresAtUtc",
        "expiresAtUtc",
        "ExpiresAt",
        "expiresAt",
      ) || null,
    expiresInSeconds:
      getResponseValue(
        result,
        "ExpiresInSeconds",
        "expiresInSeconds",
        "ExpiresIn",
        "expiresIn",
      ) ?? null,
  };
};

export const getMfaErrorMessage = (error, fallback = "The MFA request could not be completed.") => {
  const data = error?.response?.data;
  const code = getResponseValue(data, "Code", "code", "ErrorCode", "errorCode");
  const messages = {
    MFA_INVALID_CODE: "The verification code is incorrect. Check Microsoft Authenticator and try again.",
    MFA_CHALLENGE_EXPIRED: "Your verification session has expired. Please sign in again.",
    MFA_CHALLENGE_INVALID: "This verification challenge is no longer valid. Please sign in again.",
    MFA_CHALLENGE_CONSUMED: "This verification challenge has already been used.",
    MFA_ATTEMPTS_EXCEEDED: "Too many unsuccessful verification attempts.",
    MFA_ACCOUNT_LOCKED: "Too many unsuccessful attempts. Try again after the lockout period.",
    MFA_REPLAY_DETECTED: "This code has already been used. Wait for a new code in Microsoft Authenticator.",
    MFA_RECOVERY_CODE_INVALID: "The recovery code is invalid or has already been used.",
    MFA_SERVICE_UNAVAILABLE: "Authentication verification is temporarily unavailable.",
  };
  return messages[code] ||
    getResponseValue(data, "Message", "message", "Error", "error") ||
    error?.message ||
    fallback;
};
