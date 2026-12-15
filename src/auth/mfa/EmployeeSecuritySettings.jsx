import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuthStore from "../store/authStore";
import {
  getMfaStatus,
  disableMfa,
  replaceAuthenticator,
  regenerateRecoveryCodes,
  enrollMfa,
} from "../services/mfaApi";
import { normalizeChallenge, getMfaErrorMessage, getResponseValue } from "./mfaUtils";
import ConfirmPopup from "../../common/components/Popups/Alert";
import Toast from "../../common/components/Popups/Toast";
import "./Mfa.css";

export default function EmployeeSecuritySettings() {
  const navigate = useNavigate();
  const setMfaChallenge = useAuthStore((state) => state.setMfaChallenge);
  const employeeId = useAuthStore((state) => state.employeeId);
  const clientId = import.meta.env.VITE_CLIENT_ID;
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [operation, setOperation] = useState(null);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");
  const [generatedCodes, setGeneratedCodes] = useState([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setStatus(await getMfaStatus());
    } catch (caught) {
      setError(getMfaErrorMessage(caught, "MFA status is unavailable."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMfaStatus()
      .then((result) => {
        if (active) setStatus(result);
      })
      .catch((caught) => {
        if (active) setError(getMfaErrorMessage(caught, "MFA status is unavailable."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const startChallenge = (response, route = "/mfa/enroll") => {
    const challenge = normalizeChallenge(response, "authenticated");
    if (!challenge.challengeToken && !challenge.challengeId) {
      setToast({ type: "error", message: "The backend did not return a supported MFA challenge." });
      return;
    }
    if (route === "/mfa/replace") {
      challenge.purpose = "replace-authenticator";
    }
    challenge.clientId = challenge.clientId || clientId;
    challenge.employeeId = challenge.employeeId || employeeId;
    setMfaChallenge(challenge);
    navigate(route, { replace: true });
  };

  const optionalEnroll = async () => {
    setOperation("enroll");
    try {
      startChallenge(await enrollMfa({ clientId, employeeId }), "/mfa/enroll");
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    } finally {
      setOperation(null);
    }
  };

  const replace = async () => {
    setOperation("replace");
    try {
      startChallenge(await replaceAuthenticator({ clientId, employeeId }), "/mfa/replace");
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    } finally {
      setOperation(null);
    }
  };

  const disable = async () => {
    setOperation("disable");
    try {
      await disableMfa({ clientId, employeeId });
      setToast({ type: "success", message: "Multi-factor authentication was disabled." });
      await refresh();
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    } finally {
      setOperation(null);
    }
  };

  const regenerate = async () => {
    setOperation("regenerate");
    try {
      const result = await regenerateRecoveryCodes({ clientId, employeeId });
      const codes =
        getResponseValue(result, "RecoveryCodes", "recoveryCodes") ||
        getResponseValue(result?.Data, "RecoveryCodes", "recoveryCodes");
      if (Array.isArray(codes) && codes.length) {
        setGeneratedCodes(codes);
        setToast({ type: "warning", message: "New recovery codes were generated. Copy and store them now." });
      } else {
        setToast({ type: "warning", message: "Recovery codes were regenerated. The backend did not expose one-time display data." });
      }
      await refresh();
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    } finally {
      setOperation(null);
    }
  };

  const policy = getResponseValue(
    status,
    "EffectivePolicyMode",
    "effectivePolicyMode",
    "EffectivePolicy",
    "effectivePolicy",
    "PolicyMode",
    "policyMode",
  );
  const enrollmentStatus =
    getResponseValue(status, "EnrollmentStatus", "enrollmentStatus", "Status", "status") || "Unknown";
  const authenticatorType =
    getResponseValue(status, "AuthenticatorType", "authenticatorType") || "Microsoft Authenticator";

  return (
    <div className="hrms-form-container dv-page">
      <section className="mfa-security-page">
        <h1>Multi-factor authentication</h1>
        {loading ? <p>Loading MFA status...</p> : error ? <div className="mfa-error" role="alert">{error}</div> : (
          <>
            <div className="mfa-status-grid">
              <div><span>Status</span><strong>{String(enrollmentStatus)}</strong></div>
              <div><span>Authenticator</span><strong>{String(authenticatorType)}</strong></div>
              {policy && <div><span>Effective policy</span><strong>{String(policy)}</strong></div>}
            </div>
          {generatedCodes.length > 0 && (
            <div className="mfa-recovery-card">
              <h2>Save your new recovery codes</h2>
              <div className="mfa-recovery-codes">
                {generatedCodes.map((code) => <code key={code}>{code}</code>)}
              </div>
              <button
                type="button"
                className="mfa-link"
                onClick={() => navigator.clipboard?.writeText(generatedCodes.join("\n"))}
              >
                Copy all recovery codes
              </button>
              <button
                type="button"
                className="mfa-link"
                onClick={() => setGeneratedCodes([])}
              >
                I have saved these codes
              </button>
            </div>
          )}
          </>
        )}
        <div className="mfa-action-grid">
          <button type="button" className="signin-btn" onClick={optionalEnroll} disabled={loading || !!operation}>
            Set up / enroll
          </button>
          <button type="button" className="signin-btn" onClick={replace} disabled={loading || !!operation}>
            Replace authenticator
          </button>
          <button type="button" className="signin-btn" onClick={() => setOperation("disable")} disabled={loading || !!operation}>
            Disable MFA
          </button>
          <button type="button" className="signin-btn" onClick={() => setOperation("regenerate")} disabled={loading || !!operation}>
            Regenerate recovery codes
          </button>
        </div>
      </section>
      <ConfirmPopup
        isOpen={operation === "disable"}
        title="Disable MFA"
        message="The authenticator and existing recovery codes may become invalid. Continue only if the current policy permits it?"
        confirmText="Disable MFA"
        loading={false}
        onConfirm={disable}
        onCancel={() => setOperation(null)}
      />
      <ConfirmPopup
        isOpen={operation === "regenerate"}
        title="Regenerate recovery codes"
        message="Previously generated recovery codes will become invalid."
        confirmText="Regenerate"
        loading={false}
        onConfirm={regenerate}
        onCancel={() => setOperation(null)}
      />
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}
