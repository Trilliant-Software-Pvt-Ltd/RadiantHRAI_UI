import { useState, useRef } from "react";
import { InteractionRequiredAuthError } from "@azure/msal-browser";
import { msalInstance, microsoftScope } from "../msal/msalConfig";
import { microsoftLoginApi } from "../services/microsoftLoginApi";

const getSanitizedMessage = (error) => {
  const errorCode = error?.errorCode;

  if (errorCode === "user_cancelled") {
    return "Microsoft sign-in was cancelled.";
  }

  if (errorCode === "popup_window_error") {
    return "Unable to complete the Microsoft sign-in popup.";
  }

  if (errorCode === "interaction_in_progress") {
    return "Microsoft sign-in is already in progress.";
  }

  if (error?.response?.status === 401) {
    return "Microsoft sign-in was not authorized.";
  }

  if (error?.response?.status === 403) {
    return "Your account is not authorized to access this client.";
  }

  if (error?.code === "ERR_NETWORK") {
    return "Unable to connect to the authentication service.";
  }

  return "Microsoft sign-in failed. Please try again.";
};

const useMicrosoftLogin = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inProgress = useRef(false);

  const login = async ({ clientId }) => {
    if (inProgress.current) return null;

    inProgress.current = true;
    setLoading(true);
    setError("");

    let stage = "Initialization";

    try {
      if (!clientId) {
        throw new Error("RadiantHR Client ID is missing.");
      }

      if (!microsoftScope?.trim()) {
        throw new Error("Microsoft API scope is not configured.");
      }

      await msalInstance.initialize();

      // STEP 1: Microsoft authentication
      stage = "Microsoft Login Popup";

      const response = await msalInstance.loginPopup({
        scopes: [microsoftScope],
        prompt: "select_account",
      });

      if (!response?.account) {
        throw new Error("Microsoft account was not returned.");
      }

      msalInstance.setActiveAccount(response.account);

      // STEP 2: Acquire API access token
      stage = "Access Token Acquisition";

      let accessToken = response.accessToken;

      if (!accessToken) {
        try {
          const silentResult =
            await msalInstance.acquireTokenSilent({
              scopes: [microsoftScope],
              account: response.account,
            });

          accessToken = silentResult.accessToken;
        } catch (silentError) {
          if (
            silentError instanceof InteractionRequiredAuthError
          ) {
            const interactiveResult =
              await msalInstance.acquireTokenPopup({
                scopes: [microsoftScope],
                account: response.account,
              });

            accessToken = interactiveResult.accessToken;
          } else {
            throw silentError;
          }
        }
      }

      if (!accessToken) {
        throw new Error(
          "Microsoft access token was not returned."
        );
      }

      // STEP 3: RadiantHR authentication
      stage = "RadiantHR Microsoft Login API";

      const backendResponse = await microsoftLoginApi({
        clientId,
        accessToken,
      });

      const result =
        backendResponse?.data ?? backendResponse;

      if (!result) {
        throw new Error("Empty authentication response.");
      }

      const status = result.Status ?? result.status;

      if (status === false) {
        throw new Error("RadiantHR authentication rejected.");
      }

      // STEP 4: Handle MFA authentication states
      stage = "MFA Response Processing";

      const authenticationState =
        result.AuthenticationState ??
        result.authenticationState;

      const enrollmentRequired =
        authenticationState === "MFAEnrollmentRequired" ||
        result.MFAEnrollmentRequired === true ||
        result.mfaEnrollmentRequired === true;

      const verificationRequired =
        authenticationState === "MFARequired" ||
        authenticationState === "MFAVerificationRequired" ||
        result.MFARequired === true ||
        result.mfaRequired === true;

      // MFA challenge responses do not contain a JWT.
      // LoginForm handles the MFA navigation.
      if (enrollmentRequired || verificationRequired) {
        return result;
      }

      // STEP 5: Normal successful authentication
      const token = result.Token ?? result.token;
      const user = result.User ?? result.user;

      if (!token || !user) {
        throw new Error(
          "Unexpected authentication response."
        );
      }

      return result;
    } catch (caughtError) {
      if (import.meta.env.DEV) {
        console.error("Microsoft Login Error:", {
          stage,
          name: caughtError?.name,
          message: caughtError?.message,
          errorCode: caughtError?.errorCode,
          errorMessage: caughtError?.errorMessage,
          subError: caughtError?.subError,
          code: caughtError?.code,
          status: caughtError?.response?.status,
          correlationId: caughtError?.correlationId,
        });
      }

      setError(getSanitizedMessage(caughtError));

      return null;
    } finally {
      inProgress.current = false;
      setLoading(false);
    }
  };

  return { login, loading, error };
};

export default useMicrosoftLogin;