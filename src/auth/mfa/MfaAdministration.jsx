import { useCallback, useEffect, useState } from "react";
import {
  getMfaPolicies,
  createMfaPolicy,
  updateMfaPolicy,
  deactivateMfaPolicy,
  getMfaAuditLogs,
  resetEmployeeMfa,
  getEmployeeMfaStatus,
} from "../services/mfaApi";
import { getMfaErrorMessage, getResponseValue } from "./mfaUtils";
import ConfirmPopup from "../../common/components/Popups/Alert";
import Toast from "../../common/components/Popups/Toast";
import axiosClientModule from "../../api/axiosClientModule";
import menuClient from "../../api/axiosClientMenu";
import "./Mfa.css";

const POLICY_LEVELS = ["Client", "Organization", "Entity", "Role", "Employee"];
const POLICY_MODES = ["Inherit", "Disabled", "Optional", "Mandatory"];

export function MfaPolicyConfiguration() {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [editingRowVersion, setEditingRowVersion] = useState(null);
  const [form, setForm] = useState({
    policyLevel: "Client",
    policyMode: "Optional",
    organizationId: "",
    entityId: "",
    roleId: "",
    employeeId: "",
  });
  const [confirmId, setConfirmId] = useState(null);
  const [confirmRowVersion, setConfirmRowVersion] = useState(null);
  const [toast, setToast] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [entities, setEntities] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getMfaPolicies();
      setPolicies(Array.isArray(result) ? result : getResponseValue(result, "Items", "items") || []);
    } catch (caught) {
      setError(getMfaErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getMfaPolicies()
      .then((result) => {
        if (active) {
          setPolicies(Array.isArray(result) ? result : getResponseValue(result, "Items", "items") || []);
        }
      })
      .catch((caught) => {
        if (active) setError(getMfaErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      axiosClientModule.get("/Organization/GetOrganisationList"),
      axiosClientModule.get("/Entity/GetAllEntity"),
      menuClient.get("/Menu/GetAllRole"),
      axiosClientModule.get("/Employee/GetEmployeeList", { module: "onboarding" }),
    ]).then((results) => {
      if (!active) return;
      const getArray = (response) => {
        const value = response?.value?.data?.data ?? response?.value?.data;
        return Array.isArray(value) ? value : [];
      };
      setOrganizations(getArray(results[0]));
      setEntities(getArray(results[1]));
      setRoles(getArray(results[2]));
      setEmployees(getArray(results[3]));
    });
    return () => {
      active = false;
    };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.policyLevel || !form.policyMode) {
      setError("Policy level and policy mode are required.");
      return;
    }
    const payload = {
      policyScope: form.policyLevel,
      policyMode: form.policyMode,
      rowVersion: editingRowVersion,
    };
    if (form.policyLevel === "Organization") payload.organizationId = form.organizationId || undefined;
    if (form.policyLevel === "Entity") payload.entityId = form.entityId || undefined;
    if (form.policyLevel === "Role") payload.roleId = form.roleId || undefined;
    if (form.policyLevel === "Employee") payload.employeeId = form.employeeId || undefined;
    if (
      (payload.organizationId === undefined && form.policyLevel === "Organization") ||
      (payload.entityId === undefined && form.policyLevel === "Entity") ||
      (payload.roleId === undefined && form.policyLevel === "Role") ||
      (payload.employeeId === undefined && form.policyLevel === "Employee")
    ) {
      setError("Complete all identifiers required by the selected policy level.");
      return;
    }
    setLoading(true);
    try {
      if (editing) {
        await updateMfaPolicy(editing, payload);
      } else {
        await createMfaPolicy(payload);
      }
      setEditing(null);
      setToast({ type: "success", message: "MFA policy saved." });
      await refresh();
    } catch (caught) {
      setError(getMfaErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const deactivate = async () => {
    try {
      await deactivateMfaPolicy(confirmId, { rowVersion: confirmRowVersion });
      setConfirmId(null);
      setToast({ type: "success", message: "MFA policy deactivated." });
      await refresh();
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    }
  };

  return (
    <div className="hrms-form-container dv-page">
      <section className="mfa-admin-page">
        <h1>MFA policy configuration</h1>
        <p>Mandatory MFA policies take precedence over optional and disabled policies.</p>
        {error && <div className="mfa-error" role="alert">{error}</div>}
        <form className="mfa-admin-form" onSubmit={submit}>
          <label>Policy level
            <select value={form.policyLevel} onChange={(event) => setForm({ ...form, policyLevel: event.target.value })}>
              {POLICY_LEVELS.map((level) => <option key={level}>{level}</option>)}
            </select>
          </label>
          {["Organization", "Entity", "Role", "Employee"].includes(form.policyLevel) && (
            <label>Organization ID
              <select value={form.organizationId} onChange={(event) => setForm({ ...form, organizationId: event.target.value })}>
                <option value="">Select organization</option>
                {organizations.map((item, index) => {
                  const id = item.OrganizationId ?? item.organizationId ?? item.RDHR0000IID ?? item.rdhR0000IID ?? item.id;
                  const name = item.OrganizationName ?? item.organizationName ?? item.Name ?? item.name;
                  return <option key={String(id ?? index)} value={String(id ?? "")}>{name || String(id)}</option>;
                })}
              </select>
            </label>
          )}
          {["Entity", "Role", "Employee"].includes(form.policyLevel) && (
            <label>Entity ID
              <select value={form.entityId} onChange={(event) => setForm({ ...form, entityId: event.target.value })}>
                <option value="">Select entity</option>
                {entities.map((item, index) => {
                  const id = item.EntityId ?? item.entityId ?? item.RDHR0000IIID ?? item.rdhR0000IIID ?? item.id;
                  const name = item.EntityName ?? item.entityName ?? item.Name ?? item.name;
                  return <option key={String(id ?? index)} value={String(id ?? "")}>{name || String(id)}</option>;
                })}
              </select>
            </label>
          )}
          {["Role", "Employee"].includes(form.policyLevel) && (
            <label>Role ID
              <select value={form.roleId} onChange={(event) => setForm({ ...form, roleId: event.target.value })}>
                <option value="">Select role</option>
                {roles.map((item, index) => {
                  const id = item.RDHR0000LIVID ?? item.rdhR0000LIVID ?? item.RoleId ?? item.roleId ?? item.id;
                  const name = item.RDHR0000LIVName ?? item.RoleName ?? item.roleName ?? item.Name ?? item.name;
                  return <option key={String(id ?? index)} value={String(id ?? "")}>{name || String(id)}</option>;
                })}
              </select>
            </label>
          )}
          {form.policyLevel === "Employee" && (
            <label>Employee ID
              <select value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })}>
                <option value="">Select employee</option>
                {employees.map((item, index) => {
                  const id = item.EmployeeID ?? item.EmployeeId ?? item.employeeId ?? item.RDHR0000XIVID ?? item.rdhR0000XIVId ?? item.id;
                  const name = item.EmployeeName ?? item.employeeName ?? item.Name ?? item.name;
                  return <option key={String(id ?? index)} value={String(id ?? "")}>{name || String(id)}</option>;
                })}
              </select>
            </label>
          )}
          <label>Policy mode
            <select value={form.policyMode} onChange={(event) => setForm({ ...form, policyMode: event.target.value })}>
              {POLICY_MODES.map((mode) => <option key={mode}>{mode}</option>)}
            </select>
          </label>
          <button type="submit" className="signin-btn" disabled={loading}>{editing ? "UPDATE POLICY" : "CREATE POLICY"}</button>
        </form>
        {loading ? <p>Loading policies...</p> : (
          <div className="mfa-table-wrapper">
            <table>
              <thead><tr><th>Level</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {policies.map((policy, index) => {
                  const id = getResponseValue(
                    policy,
                    "MFAPolicyID",
                    "mfaPolicyId",
                    "mfapolicyId",
                    "PolicyId",
                    "policyId",
                    "Id",
                    "id",
                  );
                  return (
                    <tr key={String(id ?? index)}>
                      <td>{getResponseValue(policy, "PolicyScope", "policyScope", "PolicyLevel", "policyLevel")}</td>
                      <td>{getResponseValue(policy, "PolicyMode", "policyMode")}</td>
                      <td>{getResponseValue(policy, "Status", "status") || "Unknown"}</td>
                      <td>
                        <button type="button" onClick={() => {
                          setEditing(id);
                          setEditingRowVersion(
                            getResponseValue(policy, "RowVersionHex", "rowVersionHex", "RowVersion", "rowVersion"),
                          );
                          setForm({
                            policyLevel: getResponseValue(policy, "PolicyScope", "policyScope", "PolicyLevel", "policyLevel") || "Client",
                            policyMode: getResponseValue(policy, "PolicyMode", "policyMode") || "Optional",
                            organizationId: getResponseValue(policy, "OrganizationId", "organizationId") || "",
                            entityId: getResponseValue(policy, "EntityId", "entityId") || "",
                            roleId: getResponseValue(policy, "RoleId", "roleId") || "",
                            employeeId: getResponseValue(policy, "EmployeeId", "employeeId") || "",
                          });
                        }}>Edit</button>
                        {id && <button type="button" onClick={() => {
                          setConfirmId(id);
                          setConfirmRowVersion(
                            getResponseValue(policy, "RowVersionHex", "rowVersionHex", "RowVersion", "rowVersion"),
                          );
                        }}>Deactivate</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <ConfirmPopup
        isOpen={confirmId !== null}
        title="Deactivate MFA policy"
        message="This policy will no longer apply after successful backend confirmation."
        confirmText="Deactivate"
        onConfirm={deactivate}
        onCancel={() => setConfirmId(null)}
      />
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}

export function EmployeeMfaManagement() {
  const [employeeId, setEmployeeId] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [employeeStatus, setEmployeeStatus] = useState(null);
  const [employeeOptions, setEmployeeOptions] = useState([]);

  useEffect(() => {
    let active = true;
    axiosClientModule
      .get("/Employee/GetEmployeeList", { module: "onboarding" })
      .then((response) => {
        if (!active) return;
        const value = response?.data?.data ?? response?.data;
        setEmployeeOptions(Array.isArray(value) ? value : []);
      })
      .catch(() => {
        if (active) setEmployeeOptions([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadStatus = async () => {
    if (!employeeId.trim()) {
      setToast({ type: "error", message: "Enter an employee ID." });
      return;
    }
    setLoading(true);
    try {
      setEmployeeStatus(await getEmployeeMfaStatus(employeeId.trim()));
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    } finally {
      setLoading(false);
    }
  };

  const reset = async (event) => {
    event.preventDefault();
    if (!employeeId.trim()) {
      setToast({ type: "error", message: "Enter an authorized employee ID." });
      return;
    }
    if (!reason.trim()) {
      setToast({ type: "error", message: "A reset reason is required." });
      return;
    }
    setLoading(true);
    try {
      await resetEmployeeMfa({
        clientId: import.meta.env.VITE_CLIENT_ID,
        employeeId: employeeId.trim(),
        resetReason: reason.trim(),
      });
      setToast({ type: "success", message: "MFA reset request completed." });
      setReason("");
    } catch (caught) {
      setToast({ type: "error", message: getMfaErrorMessage(caught) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hrms-form-container dv-page">
      <section className="mfa-admin-page">
        <h1>Employee MFA management</h1>
        <form className="mfa-admin-form" onSubmit={reset}>
          <label>Employee ID
            <select value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
              <option value="">Select employee</option>
              {employeeOptions.map((item, index) => {
                const id = item.EmployeeID ?? item.EmployeeId ?? item.employeeId ?? item.RDHR0000XIVID ?? item.rdhR0000XIVId ?? item.id;
                const name = item.EmployeeName ?? item.employeeName ?? item.Name ?? item.name;
                return <option key={String(id ?? index)} value={String(id ?? "")}>{name ? `${name} (${id})` : String(id)}</option>;
              })}
            </select>
          </label>
          <button type="button" className="signin-btn" onClick={loadStatus} disabled={loading}>VIEW MFA STATUS</button>
          <label>Reset reason
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} />
          </label>
          <button type="submit" className="signin-btn" disabled={loading}>RESET EMPLOYEE MFA</button>
        </form>
        {employeeStatus && (
          <div className="mfa-status-grid">
            <div><span>Enrollment</span><strong>{getResponseValue(employeeStatus, "EnrollmentStatus", "enrollmentStatus") || "Unknown"}</strong></div>
            <div><span>Enrolled</span><strong>{getResponseValue(employeeStatus, "Enrolled", "enrolled") ? "Yes" : "No"}</strong></div>
          </div>
        )}
      </section>
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </div>
  );
}

export function MfaAuditLogs() {
  const [filters, setFilters] = useState({ fromDate: "", toDate: "", eventType: "", result: "", employeeId: "", page: 1 });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate) {
        throw new Error("The from date must not be after the to date.");
      }
      const result = await getMfaAuditLogs(filters);
      setLogs(Array.isArray(result) ? result : getResponseValue(result, "Items", "items") || []);
    } catch (caught) {
      setError(getMfaErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    getMfaAuditLogs(filters)
      .then((result) => {
        if (active) {
          setLogs(Array.isArray(result) ? result : getResponseValue(result, "Items", "items") || []);
        }
      })
      .catch((caught) => {
        if (active) setError(getMfaErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  return (
    <div className="hrms-form-container dv-page">
      <section className="mfa-admin-page">
        <h1>MFA audit logs</h1>
        <form className="mfa-admin-form" onSubmit={(event) => { event.preventDefault(); load(); }}>
          <label>Employee ID<input value={filters.employeeId} onChange={(event) => setFilters({ ...filters, employeeId: event.target.value })} /></label>
          <label>Event type<input value={filters.eventType} onChange={(event) => setFilters({ ...filters, eventType: event.target.value })} /></label>
          <label>Result<input value={filters.result} onChange={(event) => setFilters({ ...filters, result: event.target.value })} /></label>
          <label>From date<input type="date" value={filters.fromDate} onChange={(event) => setFilters({ ...filters, fromDate: event.target.value })} /></label>
          <label>To date<input type="date" value={filters.toDate} onChange={(event) => setFilters({ ...filters, toDate: event.target.value })} /></label>
          <button type="submit" className="signin-btn" disabled={loading}>FILTER</button>
        </form>
        {error && <div className="mfa-error" role="alert">{error}</div>}
        {loading ? <p>Loading audit logs...</p> : (
          <div className="mfa-table-wrapper">
            <table>
              <thead><tr><th>Employee</th><th>Event</th><th>Result</th><th>Source</th><th>Performed By</th><th>Date</th><th>Correlation ID</th></tr></thead>
              <tbody>
                {logs.map((log, index) => (
                  <tr key={String(getResponseValue(log, "Id", "id") ?? index)}>
                    <td>{getResponseValue(log, "EmployeeName", "employeeName", "EmployeeId", "employeeId")}</td>
                    <td>{getResponseValue(log, "EventType", "eventType")}</td>
                    <td>{getResponseValue(log, "Result", "result")}</td>
                    <td>{getResponseValue(log, "AuthenticationSource", "authenticationSource")}</td>
                    <td>{getResponseValue(log, "PerformedBy", "performedBy")}</td>
                    <td>{getResponseValue(log, "EventDate", "eventDate", "CreatedDate", "createdDate")}</td>
                    <td>{getResponseValue(log, "CorrelationId", "correlationId")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
