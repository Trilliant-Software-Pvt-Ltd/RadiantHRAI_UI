import axiosClient from "../../api/axiosClient";

/* =========================================================
   MFA ROUTE CONFIGURATION
========================================================= */

const MFA_ROUTE = (
  import.meta.env.VITE_MFA_ROUTE || "auth/mfa"
).replace(/^\/+|\/+$/g, "");

const MFA_SETUP_ENDPOINT =
  import.meta.env.VITE_MFA_SETUP_ENDPOINT || "setup";

const mfaUrl = (endpoint) => `/${MFA_ROUTE}/${endpoint}`;

/* =========================================================
   CHALLENGE PAYLOAD
========================================================= */

const withChallenge = (challenge) => {
  if (!challenge) return {};

  return {
    clientId: challenge.clientId,
    employeeId: challenge.employeeId,
    mfaChallengeId:
      challenge.challengeId ??
      challenge.mfaChallengeId ??
      challenge.MFAChallengeId,
    challengeToken: challenge.challengeToken,
  };
};

/* =========================================================
   MFA ENROLLMENT
========================================================= */

export const setupMfa = (challenge, payload = {}) =>
  axiosClient
    .post(mfaUrl(MFA_SETUP_ENDPOINT), {
      ...withChallenge(challenge),
    })
    .then((response) => response.data);

export const confirmMfaSetup = (challenge, payload) =>
  axiosClient
    .post(mfaUrl("confirm-setup"), {
      ...withChallenge(challenge),
      otp: payload?.otp ?? payload?.code ?? payload?.Otp,
    })
    .then((response) => response.data);

export const cancelMfaSetup = (challenge) =>
  axiosClient
    .post(mfaUrl("cancel-setup"), withChallenge(challenge))
    .then((response) => response.data);

export const enrollMfa = (payload = {}) =>
  axiosClient
    .post(mfaUrl("enroll"), payload)
    .then((response) => response.data);

/* =========================================================
   MFA VERIFICATION
========================================================= */

export const verifyMfa = (challenge, code) =>
  axiosClient
    .post(mfaUrl("verify"), {
      ...withChallenge(challenge),
      otp: code,
    })
    .then((response) => response.data);

export const verifyMfaRecoveryCode = (
  challenge,
  recoveryCode
) =>
  axiosClient
    .post(mfaUrl("verify-recovery-code"), {
      ...withChallenge(challenge),
      recoveryCode,
    })
    .then((response) => response.data);

/* =========================================================
   MFA STATUS
========================================================= */

export const getMfaStatus = () =>
  axiosClient
    .get(mfaUrl("status"))
    .then((response) => response.data);

export const getEmployeeMfaStatus = (employeeId) =>
  axiosClient
    .get(mfaUrl(`status/${encodeURIComponent(employeeId)}`))
    .then((response) => response.data);

/* =========================================================
   MFA MANAGEMENT
========================================================= */

export const disableMfa = (payload = {}) =>
  axiosClient
    .post(mfaUrl("disable"), payload)
    .then((response) => response.data);

export const resetEmployeeMfa = (payload) =>
  axiosClient
    .post(mfaUrl("reset"), payload)
    .then((response) => response.data);

/* =========================================================
   AUTHENTICATOR REPLACEMENT
========================================================= */

export const replaceAuthenticator = (payload = {}) =>
  axiosClient
    .post(mfaUrl("replace-authenticator"), payload)
    .then((response) => response.data);

export const confirmAuthenticatorReplacement = (
  challenge,
  payload
) =>
  axiosClient
    .post(mfaUrl("confirm-replacement"), {
      ...payload,
      ...withChallenge(challenge),
      otp: payload?.otp ?? payload?.code ?? payload?.Otp,
    })
    .then((response) => response.data);

/* =========================================================
   RECOVERY CODES
========================================================= */

export const regenerateRecoveryCodes = (payload = {}) =>
  axiosClient
    .post(mfaUrl("recovery-codes"), payload)
    .then((response) => response.data);

/* =========================================================
   MFA POLICY MANAGEMENT
========================================================= */

export const getMfaPolicies = (params = {}) =>
  axiosClient
    .get(mfaUrl("policies"), { params })
    .then((response) => response.data);

export const createMfaPolicy = (payload) =>
  axiosClient
    .post(mfaUrl("policies"), payload)
    .then((response) => response.data);

export const updateMfaPolicy = (id, payload) =>
  axiosClient
    .put(
      mfaUrl(`policies/${encodeURIComponent(id)}`),
      payload
    )
    .then((response) => response.data);

export const deactivateMfaPolicy = (id, payload = {}) =>
  axiosClient
    .delete(
      mfaUrl(`policies/${encodeURIComponent(id)}`),
      { data: payload }
    )
    .then((response) => response.data);

/* =========================================================
   MFA AUDIT LOGS
========================================================= */

export const getMfaAuditLogs = (params = {}) =>
  axiosClient
    .get(mfaUrl("audit-logs"), { params })
    .then((response) => response.data);