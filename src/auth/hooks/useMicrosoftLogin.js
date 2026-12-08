import { useState } from "react";
import { InteractionRequiredAuthError } from "@azure/msal-browser";
import { msalInstance, microsoftScope } from "../msal/msalConfig";
import { microsoftLoginApi } from "../services/microsoftLoginApi";

const isCanceled = (error) =>
  error?.errorCode === "user_cancelled" ||
  error?.errorCode === "access_denied" ||
  error?.errorCode === "popup_window_error";

const getSanitizedMessage = (error) => {
  if (isCanceled(error)) {
    return "Microsoft sign-in was cancelled.";
  }

  if (error?.errorCode === "interaction_in_progress") {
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

  return error?.response?.data?.Message ||
    error?.response?.data?.message ||
    "Microsoft sign-in failed. Please try again.";
};

const useMicrosoftLogin = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async ({ clientId }) => {
    if (loading) return null;

    setLoading(true);
    setError("");

    try {
      let response;

      try {
        response = await msalInstance.loginPopup({
          scopes: [microsoftScope],
          prompt: "select_account",
        });
      } catch (popupError) {
        if (
          popupError?.errorCode === "popup_window_error" ||
          popupError?.errorCode === "interaction_in_progress"
        ) {
          throw popupError;
        }
        throw popupError;
      }

      let accessToken = "";

      try {
        const silentResult = await msalInstance.acquireTokenSilent({
          scopes: [microsoftScope],
          account: response.account,
        });
        accessToken = silentResult.accessToken;
      } catch (silentError) {
        if (silentError instanceof InteractionRequiredAuthError) {
          const interactiveResult = await msalInstance.acquireTokenPopup({
            scopes: [microsoftScope],
            account: response.account,
            prompt: "select_account",
          });
          accessToken = interactiveResult.accessToken;
        } else {
          throw silentError;
        }
      }

      if (!accessToken) {
        throw new Error("Microsoft access token was not returned.");
      }

      const backendResponse = await microsoftLoginApi({
        clientId,
        accessToken,
      });

      const result = backendResponse?.data ?? backendResponse;
      const status = result?.Status;

      if (status === false) {
        throw {
          response: {
            status: 403,
            data: { Message: result?.Message || "Authentication was rejected." },
          },
        };
      }

      if (!result?.Token || !result?.User) {
        throw new Error("Unexpected authentication response.");
      }

      return result;
    } catch (caughtError) {
      setError(getSanitizedMessage(caughtError));
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { login, loading, error };
};

export default useMicrosoftLogin;
