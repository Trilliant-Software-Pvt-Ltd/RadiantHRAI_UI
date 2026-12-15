import { useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import { verifyMfa, verifyMfaRecoveryCode, cancelMfaSetup } from "../services/mfaApi";
import { normalizeAuthResult, getMfaErrorMessage } from "./mfaUtils";
import useMfaCountdown from "./useMfaCountdown";
import "./Mfa.css";

export default function MfaVerification() {
  const navigate = useNavigate();
  const challenge = useAuthStore((state) => state.mfaChallenge);
  const clearMfaChallenge = useAuthStore((state) => state.clearMfaChallenge);
  const completeLogin = useAuthStore((state) => state.login);
  const countdown = useMfaCountdown(challenge);
  const [code, setCode] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!challenge) {
    return (
      <div className="mfa-page">
        <div className="mfa-card">
          <h1>Verification session unavailable</h1>
          <button type="button" className="signin-btn" onClick={() => navigate("/login", { replace: true })}>
            Return to login
          </button>
        </div>
      </div>
    );
  }

  const complete = (result) => {
    const normalized = normalizeAuthResult(result);
    if (normalized.type !== "Authenticated") {
      setError(normalized.result?.Message || normalized.result?.message || "Authentication is not complete.");
      return;
    }
    const user = normalized.result?.User ?? normalized.result?.user;
    const token = normalized.result?.Token ?? normalized.result?.token;
    if (!user || !token) {
      setError("The authentication response did not include a completed session.");
      return;
    }
    clearMfaChallenge();
    completeLogin(
      user,
      token,
      challenge.authenticationSource?.toLowerCase().includes("microsoft") ? "microsoft" : "password",
    );
    navigate("/dashboard", { replace: true });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (loading || countdown.expired) return;
    if ((!recoveryMode && !/^\d{6}$/.test(code)) || (recoveryMode && !code.trim())) {
      setError(recoveryMode ? "Enter your recovery code." : "Enter exactly six numeric digits.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const result = recoveryMode
        ? await verifyMfaRecoveryCode(challenge, code.trim())
        : await verifyMfa(challenge, code);
      complete(result);
    } catch (caught) {
      setError(getMfaErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    if (loading) return;
    try {
      await cancelMfaSetup(challenge);
    } catch {
      // Cancellation must also work locally even if the server challenge is already expired.
    }
    clearMfaChallenge();
    navigate("/login", { replace: true });
  };

  return (
    <div className="mfa-page">
      <div className="mfa-card">
        <h1>{recoveryMode ? "Verify using a recovery code" : "Verify your identity"}</h1>
        <p>{recoveryMode
          ? "Enter an unused recovery code."
          : "Enter the six-digit code displayed in Microsoft Authenticator."}</p>
        <div className="mfa-countdown" aria-label="Challenge expiration">
          Session expires in <strong>{countdown.label}</strong>
        </div>
        <form onSubmit={submit}>
          <label htmlFor="mfa-code">{recoveryMode ? "Recovery code" : "Six-digit code"}</label>
          <input
            id="mfa-code"
            name="mfa-code"
            type="text"
            inputMode={recoveryMode ? "text" : "numeric"}
            autoComplete="one-time-code"
            value={code}
            maxLength={recoveryMode ? 64 : 6}
            onChange={(event) => setCode(recoveryMode
              ? event.target.value
              : event.target.value.replace(/\D/g, "").slice(0, 6))}
            disabled={loading || countdown.expired}
          />
          {error && <div className="mfa-error" role="alert">{error}</div>}
          <button type="submit" className="signin-btn" disabled={loading || countdown.expired}>
            {loading ? "VERIFYING..." : "VERIFY"}
          </button>
        </form>
        <button type="button" className="mfa-link" onClick={() => {
          setRecoveryMode((current) => !current);
          setCode("");
          setError("");
        }}>
          {recoveryMode ? "Use authenticator code" : "Use a recovery code"}
        </button>
        <button type="button" className="mfa-link" onClick={cancel} disabled={loading}>
          Back to login
        </button>
      </div>
    </div>
  );
}
