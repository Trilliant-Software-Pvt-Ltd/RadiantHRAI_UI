import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useLogin from "../../hooks/useLogin";

import { FiUser, FiLock, FiEye, FiEyeOff } from "react-icons/fi";

import "./LoginForm.css";
import productLogo from "../../../assets/logo.png";
import useAuthStore from "../../store/authStore";
import getClientIp from "../../services/getClientIP";
import useMicrosoftLogin from "../../hooks/useMicrosoftLogin";
import MicrosoftLogo from "../MicrosoftLogo";
import {
  normalizeAuthResult,
  normalizeChallenge,
} from "../../mfa/mfaUtils";

const LoginForm = () => {
  const navigate = useNavigate();

  const {
    login: loginApiCall,
    loading,
    error,
  } = useLogin();

  const login = useAuthStore((state) => state.login);

  const setMfaChallenge = useAuthStore(
    (state) => state.setMfaChallenge
  );

  const clearMfaChallenge = useAuthStore(
    (state) => state.clearMfaChallenge
  );

  const logout = useAuthStore((state) => state.logout);

  const microsoftEnabled =
    String(
      import.meta.env.VITE_MICROSOFT_SSO_ENABLED
    ).toLowerCase() === "true";

  const {
    login: microsoftLogin,
    loading: microsoftLoading,
    error: microsoftError,
  } = useMicrosoftLogin();

  const [showPassword, setShowPassword] = useState(false);
  const [fetchingIp, setFetchingIp] = useState(false);
  const [mfaError, setMfaError] = useState("");

  /* =========================================================
     CLIENT IDENTIFICATION
  ========================================================= */

  const getClientIdFromUrl = () => {
    const hostname = window.location.hostname;

    if (hostname === "localhost") {
      return import.meta.env.VITE_CLIENT_ID || "";
    }
    return hostname.split(".")[0];
  };
  const [formData, setFormData] = useState({
    clientId: getClientIdFromUrl(),
    id: "",
    pass: "",
    sourceID: "",
    isweb: true,
  });

  /* =========================================================
     FORM CHANGE HANDLER
  ========================================================= */

  const handleChange = (e) => {
    const { name, value } = e.target;
    setMfaError("");

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* =========================================================
     COMMON MFA CHALLENGE HANDLER
     Supports Password Login and Microsoft SSO
  ========================================================= */
  const handleMfaChallenge = (
    normalized,
    authenticationSource,
    originalResult
  ) => {
    const result = normalized.result ?? originalResult;

    const user =
      result?.User ??
      result?.user ??
      originalResult?.User ??
      originalResult?.user;

    const challenge = normalizeChallenge(
      result,
      authenticationSource
    );

    // Resolve Client ID
    challenge.clientId =
      result?.ClientId ??
      result?.ClientID ??
      result?.clientId ??
      originalResult?.ClientId ??
      originalResult?.ClientID ??
      originalResult?.clientId ??
      challenge.clientId ??
      formData.clientId;

    // Resolve Employee ID
    challenge.employeeId =
      result?.EmployeeID ??
      result?.EmployeeId ??
      result?.employeeId ??
      originalResult?.EmployeeID ??
      originalResult?.EmployeeId ??
      originalResult?.employeeId ??
      user?.EmployeeID ??
      user?.EmployeeId ??
      user?.employeeId ??
      challenge.employeeId ??
      null;

    // Resolve MFA Challenge ID
    challenge.challengeId =
      result?.MFAChallengeId ??
      result?.mfaChallengeId ??
      result?.ChallengeId ??
      result?.challengeId ??
      originalResult?.MFAChallengeId ??
      originalResult?.mfaChallengeId ??
      originalResult?.ChallengeId ??
      originalResult?.challengeId ??
      user?.MFAChallengeId ??
      user?.mfaChallengeId ??
      user?.ChallengeId ??
      user?.challengeId ??
      challenge.challengeId ??
      null;

    // Resolve MFA Challenge Token
    challenge.challengeToken =
      result?.ChallengeToken ??
      result?.challengeToken ??
      originalResult?.ChallengeToken ??
      originalResult?.challengeToken ??
      user?.ChallengeToken ??
      user?.challengeToken ??
      challenge.challengeToken ??
      null;

    // Preserve authentication source
    challenge.authenticationSource = authenticationSource;

    /* =====================================================
       VALIDATE MFA CHALLENGE
    ===================================================== */

    const missingFields = [];

    if (!challenge.clientId) {
      missingFields.push("Client ID");
    }

    if (!challenge.employeeId) {
      missingFields.push("Employee ID");
    }

    if (!challenge.challengeId) {
      missingFields.push("Challenge ID");
    }

    if (!challenge.challengeToken) {
      missingFields.push("Challenge Token");
    }

    if (missingFields.length > 0) {
      clearMfaChallenge();

      setMfaError(
        `Unable to initialize MFA. Missing ${missingFields.join(
          ", "
        )}. Please sign in again.`
      );

      return;
    }

    // Store MFA challenge temporarily in memory
    setMfaChallenge(challenge);

    // Navigate based on authentication state
    if (normalized.type === "MFAEnrollmentRequired") {
      navigate("/mfa/enroll", {
        replace: true,
      });

      return;
    }

    if (normalized.type === "MFARequired") {
      navigate("/mfa/verify", {
        replace: true,
      });
    }
  };

  /* =========================================================
     PASSWORD LOGIN
  ========================================================= */

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.id ||
      !formData.pass ||
      loading ||
      fetchingIp ||
      microsoftLoading
    ) {
      return;
    }

    setMfaError("");
    clearMfaChallenge();
    logout();

    setFetchingIp(true);

    try {
      // Fetch client IP address
      const clientIp = await getClientIp();

      setFormData((prev) => ({
        ...prev,
        sourceID: clientIp,
      }));

      // Execute password login
      const response = await loginApiCall({
        clientId: formData.clientId,
        id: formData.id,
        pass: formData.pass,
        sourceID: clientIp,
      });

      if (!response) {
        return;
      }

      // Support Axios response and direct API response
      const result = response?.data ?? response;

      const normalized = normalizeAuthResult(result);

      /* ===================================================
         MFA VERIFICATION OR ENROLLMENT REQUIRED
      =================================================== */

      if (
        normalized.type === "MFARequired" ||
        normalized.type === "MFAEnrollmentRequired"
      ) {
        handleMfaChallenge(
          normalized,
          "password",
          result
        );

        return;
      }

      /* ===================================================
         SUCCESSFUL AUTHENTICATION
      =================================================== */

      if (normalized.type !== "Authenticated") {
        return;
      }

      const user =
        normalized.result?.User ??
        normalized.result?.user;

      const token =
        normalized.result?.Token ??
        normalized.result?.token;

      if (!user || !token) {
        setMfaError(
          "Authentication response is incomplete. Please sign in again."
        );

        return;
      }

      login(
        {
          ...user,
          id: formData.id,
          sourceID: clientIp,
        },
        token
      );

      navigate("/dashboard", {
        replace: true,
      });
    } catch {
      setMfaError(
        "Unable to complete sign in. Please try again."
      );
    } finally {
      setFetchingIp(false);
    }
  };

  /* =========================================================
     MICROSOFT SSO LOGIN
  ========================================================= */

  const handleMicrosoftLogin = async () => {
    if (
      !microsoftEnabled ||
      microsoftLoading ||
      loading ||
      fetchingIp
    ) {
      return;
    }

    setMfaError("");
    clearMfaChallenge();
    logout();

    try {
      const response = await microsoftLogin({
        clientId: formData.clientId,
      });

      if (!response) {
        return;
      }

      // Support Axios response and direct API response
      const result = response?.data ?? response;

      const normalized = normalizeAuthResult(result);

      /* ===================================================
         MFA VERIFICATION OR ENROLLMENT REQUIRED
      =================================================== */

      if (
        normalized.type === "MFARequired" ||
        normalized.type === "MFAEnrollmentRequired"
      ) {
        handleMfaChallenge(
          normalized,
          "microsoft",
          result
        );

        return;
      }

      /* ===================================================
         SUCCESSFUL MICROSOFT AUTHENTICATION
      =================================================== */

      if (normalized.type !== "Authenticated") {
        return;
      }

      const user =
        normalized.result?.User ??
        normalized.result?.user;

      const token =
        normalized.result?.Token ??
        normalized.result?.token;

      if (!user || !token) {
        setMfaError(
          "Microsoft authentication response is incomplete. Please sign in again."
        );

        return;
      }

      login(
        {
          ...user,
          id:
            user?.Id ??
            user?.id ??
            user?.EmployeeID ??
            user?.employeeId ??
            "",
          sourceID:
            user?.SourceID ??
            user?.sourceID ??
            "",
        },
        token,
        "microsoft"
      );

      navigate("/dashboard", {
        replace: true,
      });
    } catch {
      setMfaError(
        "Unable to complete Microsoft sign in. Please try again."
      );
    }
  };

  /* =========================================================
     LOGIN UI
  ========================================================= */

  return (
    <div className="login-form-wrapper">
      <h1>Welcome!</h1>

      <p className="subtitle">
        Sign in to your Account
      </p>

      <form onSubmit={handleSubmit}>
        {/* Username */}
        <div className="input-group">
          <span className="input-icon">
            <FiUser />
          </span>

          <input
            type="text"
            name="id"
            placeholder="Enter Username"
            value={formData.id}
            onChange={handleChange}
            autoComplete="username"
          />
        </div>

        {/* Password */}
        <div className="input-group">
          <span className="input-icon">
            <FiLock />
          </span>

          <input
            type={showPassword ? "text" : "password"}
            name="pass"
            placeholder="Enter Password"
            value={formData.pass}
            onChange={handleChange}
            autoComplete="current-password"
          />

          <button
            type="button"
            className="eye-btn"
            aria-label={
              showPassword
                ? "Hide password"
                : "Show password"
            }
            onClick={() =>
              setShowPassword((prev) => !prev)
            }
          >
            {showPassword ? <FiEyeOff /> : <FiEye />}
          </button>
        </div>

        {/* Forgot Password */}
        <div className="forgot-password">
          <a href="#">Forgot Password?</a>
        </div>

        {/* Login Errors */}
        {error && (
          <p className="login-error">{error}</p>
        )}

        {microsoftError && (
          <p className="login-error">
            {microsoftError}
          </p>
        )}

        {mfaError && (
          <p className="login-error" role="alert">
            {mfaError}
          </p>
        )}

        {/* Login Button */}
        <div className="button-group">
          <button
            type="submit"
            className="signin-btn"
            disabled={
              loading ||
              fetchingIp ||
              microsoftLoading
            }
          >
            {loading || fetchingIp
              ? "SIGNING IN..."
              : "SIGN IN"}
          </button>
        </div>

        {/* Microsoft Login */}
        {microsoftEnabled && (
          <button
            type="button"
            className="microsoft-signin-btn"
            onClick={handleMicrosoftLogin}
            disabled={
              microsoftLoading ||
              loading ||
              fetchingIp
            }
          >
            <MicrosoftLogo />

            <span>
              {microsoftLoading
                ? "SIGNING IN..."
                : "Sign in with Microsoft"}
            </span>
          </button>
        )}

        {/* Download Apps */}
        <div className="divider">
          DOWNLOAD OUR APP
        </div>

        <div className="store-buttons">
          <a
            href="https://play.google.com/store/apps/details?id=com.radiantHR"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
              alt="Google Play"
            />
          </a>

          <a
            href="https://apps.apple.com/in/app/radianthr/id6752555816"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg"
              alt="App Store"
            />
          </a>
        </div>

        {/* Company Footer */}
        <div className="login-footer">
          <img
            src={productLogo}
            alt="RadiantHR Logo"
            className="our-company-logo"
          />

          <p className="footer-text">
            RadiantHR Powered By
            <br />
            Trilliant Software Pvt. Ltd
          </p>
        </div>
      </form>
    </div>
  );
};

export default LoginForm;