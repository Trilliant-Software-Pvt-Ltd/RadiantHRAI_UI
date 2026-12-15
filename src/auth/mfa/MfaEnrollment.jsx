import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import {
  setupMfa,
  confirmMfaSetup,
  cancelMfaSetup,
  confirmAuthenticatorReplacement,
} from "../services/mfaApi";
import {
  getMfaErrorMessage,
  normalizeAuthResult,
  normalizeEnrollment,
  getResponseValue,
} from "./mfaUtils";
import useMfaCountdown from "./useMfaCountdown";
import "./Mfa.css";

const normalizeQrSource = (value) => {
  if (typeof value !== "string") return "";
  if (/^data:image\/(png|jpeg|gif|webp);base64,/i.test(value)) return value;
  if (/^https?:\/\//i.test(value) || /^blob:/i.test(value)) return value;
  if (/^[A-Za-z0-9+/=\s]+$/.test(value) && value.length > 100) {
    return `data:image/png;base64,${value.replace(/\s/g, "")}`;
  }
  return "";
};

export default function MfaEnrollment() {
  const navigate = useNavigate();
  const challenge = useAuthStore((state) => state.mfaChallenge);
  const clearMfaChallenge = useAuthStore((state) => state.clearMfaChallenge);
  const completeLogin = useAuthStore((state) => state.login);
  const setMfaChallenge = useAuthStore((state) => state.setMfaChallenge);
  const countdown = useMfaCountdown(challenge);
  const setupRequested = useRef(false);
  const [setup, setSetup] = useState(null);
  const [uiState, setUiState] = useState("Initializing");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState([]);
  const [acknowledged, setAcknowledged] = useState(false);
  const [completedAuth, setCompletedAuth] = useState(null);

  useEffect(() => {
    if (!challenge || setupRequested.current) return undefined;
    setupRequested.current = true;
    setLoading(true);
    setupMfa(challenge)
      .then((response) => {
        const enrollment = normalizeEnrollment(response);
        setSetup(enrollment);
        const hasExpiry =
          !!enrollment.expiresAt ||
          (enrollment.expiresInSeconds !== null &&
            Number(enrollment.expiresInSeconds) > 0);
        if (!enrollment.success || !enrollment.qrCodeDataUri || !hasExpiry) {
          setUiState("Failed");
          setError(
            !enrollment.success
              ? (enrollment.message || "MFA enrollment setup could not be completed.")
              : (!enrollment.qrCodeDataUri
                ? "MFA enrollment setup did not return a provisioning QR code."
                : "MFA enrollment setup did not return a valid challenge expiry."),
          );
          return;
        }
        setMfaChallenge({
          ...challenge,
          challengeId: enrollment.challengeId || challenge.challengeId,
          challengeToken: enrollment.challengeToken || challenge.challengeToken,
          expiresAt: enrollment.expiresAt || challenge.expiresAt,
          expiresInSeconds:
            enrollment.expiresInSeconds ?? challenge.expiresInSeconds,
        });
        setUiState("ReadyForConfirmation");
      })
      .catch((caught) => {
        setUiState("Failed");
        setError(getMfaErrorMessage(caught));
      })
      .finally(() => setLoading(false));
  }, [challenge, setMfaChallenge]);

  useEffect(() => {
    if (countdown.hasExpiryInformation && countdown.expired) {
      setUiState("Expired");
      clearMfaChallenge();
    }
  }, [countdown.expired, countdown.hasExpiryInformation, clearMfaChallenge]);

  if (uiState === "Failed") {
    return (
      <div className="mfa-page">
        <div className="mfa-card">
          <h1>Unable to start MFA enrollment</h1>
          {error && <div className="mfa-error" role="alert">{error}</div>}
          <button type="button" className="signin-btn" onClick={() => navigate("/login", { replace: true })}>
            Return to login
          </button>
        </div>
      </div>
    );
  }

  if (uiState === "Expired") {
    return (
      <div className="mfa-page">
        <div className="mfa-card">
          <h1>Enrollment session expired</h1>
          <p>The enrollment session is no longer valid. Sign in again to receive a fresh challenge.</p>
          <button type="button" className="signin-btn" onClick={() => navigate("/login", { replace: true })}>
            Return to login
          </button>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="mfa-page">
        <div className="mfa-card">
          <h1>Enrollment session unavailable</h1>
          <button type="button" className="signin-btn" onClick={() => navigate("/login", { replace: true })}>
            Return to login
          </button>
        </div>
      </div>
    );
  }

  const qrValue = setup?.qrCodeDataUri || "";
  const manualKey = setup?.secret || "";
  const qrSource = normalizeQrSource(qrValue);

  const cancel = async () => {
    if (loading) return;
    try {
      await cancelMfaSetup(challenge);
    } catch {
      // Clear local challenge even if the backend challenge is already expired.
    }
    clearMfaChallenge();
    navigate(
      String(challenge.purpose || "").toLowerCase().includes("replace")
        ? "/security/mfa"
        : "/login",
      { replace: true },
    );
  };

  const confirm = async (event) => {
    event.preventDefault();
    if (loading || countdown.expired) return;
    if (!/^\d{6}$/.test(code)) {
      setError("Enter exactly six numeric digits.");
      return;
    }
    setLoading(true);
    setUiState("Submitting");
    setError("");
    try {
      const isReplacement =
        String(challenge.purpose || "").toLowerCase().includes("replace");
      const result = isReplacement
        ? await confirmAuthenticatorReplacement(challenge, { code })
        : await confirmMfaSetup(challenge, { code });
      const normalized = normalizeAuthResult(result);
      const codes =
        getResponseValue(result, "RecoveryCodes", "recoveryCodes") ||
        getResponseValue(result?.Data, "RecoveryCodes", "recoveryCodes") ||
        [];
      if (Array.isArray(codes) && codes.length) {
        setRecoveryCodes(codes);
        setUiState("Completed");
      }

      if (normalized.type !== "Authenticated") {
        if (normalized.type === "AuthenticationFailed" && !codes.length) {
          setError(normalized.result?.Message || normalized.result?.message || "Setup could not be confirmed.");
        }
        setUiState("ReadyForConfirmation");
        return;
      }

      setCompletedAuth(normalized.result);

      if (!codes.length) {
        const user = normalized.result?.User ?? normalized.result?.user;
        const token = normalized.result?.Token ?? normalized.result?.token;
        if (user && token) {
          clearMfaChallenge();
          completeLogin(user, token, challenge.authenticationSource?.includes("microsoft") ? "microsoft" : "password");
          navigate("/dashboard", { replace: true });
        }
      }
    } catch (caught) {
      setError(getMfaErrorMessage(caught));
      setUiState("ReadyForConfirmation");
    } finally {
      setLoading(false);
    }
  };

  const finish = () => {
    const result = completedAuth?.FinalAuthenticationResult ?? completedAuth;
    const user = getResponseValue(result, "User", "user");
    const token = getResponseValue(result, "Token", "token");
    setRecoveryCodes([]);
    clearMfaChallenge();
    if (user && token) {
      completeLogin(user, token, challenge.authenticationSource?.includes("microsoft") ? "microsoft" : "password");
      navigate("/dashboard", { replace: true });
    } else if (String(challenge.purpose || "").toLowerCase().includes("replace")) {
      navigate("/security/mfa", { replace: true });
    } else {
      navigate("/login", { replace: true });
    }
  };

  if (recoveryCodes.length) {
    return (
      <div className="mfa-page">
        <div className="mfa-card mfa-recovery-card">
          <h1>Save your recovery codes</h1>
          <p>Store these codes securely. Each code can be used only once.</p>
          <div className="mfa-recovery-codes" aria-label="Recovery codes">
            {recoveryCodes.map((item) => <code key={item}>{item}</code>)}
          </div>
          <button
            type="button"
            className="mfa-link"
            onClick={() => navigator.clipboard?.writeText(recoveryCodes.join("\n"))}
          >
            Copy all recovery codes
          </button>
          <label className="mfa-acknowledge">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => setAcknowledged(event.target.checked)}
            />
            I have saved these recovery codes.
          </label>
          <button type="button" className="signin-btn" disabled={!acknowledged} onClick={finish}>
            CONTINUE
          </button>
        </div>
      </div>
    );
  }

  if (uiState === "Initializing") {
    return (
      <div className="mfa-page">
        <div className="mfa-card">
          <h1>Preparing secure enrollment</h1>
          <p>Requesting your Microsoft Authenticator setup session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mfa-page">
      <div className="mfa-card">
        <h1>Set up Microsoft Authenticator</h1>
        <ol className="mfa-steps">
          <li>Install Microsoft Authenticator.</li>
          <li>Add another account and choose Other.</li>
          <li>Scan the QR code below.</li>
          <li>Enter the six-digit code.</li>
        </ol>
        <div className="mfa-countdown">Session expires in <strong>{countdown.label}</strong></div>
        {qrSource && <img className="mfa-qr" src={qrSource} alt="Authenticator setup QR code" />}
        {manualKey && (
          <div className="mfa-manual-key">
            <span>Manual setup key</span>
            <code>{manualKey}</code>
            <button type="button" onClick={() => navigator.clipboard?.writeText(manualKey)}>Copy</button>
          </div>
        )}
        {loading && !setup && <p>Preparing secure enrollment...</p>}
        {error && <div className="mfa-error" role="alert">{error}</div>}
        <form onSubmit={confirm}>
          <label htmlFor="mfa-enrollment-code">Six-digit code</label>
          <input
            id="mfa-enrollment-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            disabled={loading || countdown.expired}
          />
          <button type="submit" className="signin-btn" disabled={loading || countdown.expired}>
            {loading ? "CONFIRMING..." : "CONFIRM SETUP"}
          </button>
        </form>
        <button type="button" className="mfa-link" onClick={cancel} disabled={loading}>Cancel setup</button>
      </div>
    </div>
  );
}
