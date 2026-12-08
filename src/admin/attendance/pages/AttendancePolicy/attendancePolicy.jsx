import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FiBriefcase,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiHome,
  FiList,
  FiSave,
  FiSettings,
  FiSmartphone,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";
import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch";

import {
  createAttendancePolicyApi,
  getOrganisationList,
  getEntityList,
  getApiErrorMessage,
} from "../../../attendance/services/AttendancePolicyApi";

import "./attendancePolicy.css";

// =====================================================
// CONSTANTS
// =====================================================

const POLICY_LIST_PATH = "/admin/attendance/attendance-policy";

const punchTypes = ["IN", "OUT", "Both"].map((value) => ({
  value,
  label: value,
}));

const workModes = ["Hybrid", "Office", "Remote"].map((value) => ({
  value,
  label: value,
}));

const appOnly = [{ value: "App", label: "App" }];

const sameDayLabel = "Allow both IN and OUT on the same day";

const initialForm = {
  organizationId: "",
  entityId: "",
  policyName: "",
  backdatedDays: "",
  futureDate: "",
  autoApproval: false,
  autoApprovalDays: "",
  punchType: "",
  limit: "",
  punchAdjustmentRequestLimit: "",
  punchMissingSameDay: false,
  workMode: "",
  checkInMethod: "",
  outDoorSameDay: false,
};

const numberFields = {
  backdatedDays: "Backdated Days",
  limit: "Limit",
  punchAdjustmentRequestLimit: "Punch Adjustment Request Limit",
};

// =====================================================
// API RESPONSE HELPERS
// =====================================================

const extractArray = (response) => {
  let data = response?.data ?? response?.Data ?? response;

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.Data)) return data.Data;
  if (Array.isArray(data?.result)) return data.result;
  if (Array.isArray(data?.Result)) return data.Result;
  if (Array.isArray(data?.items)) return data.items;

  return [];
};

// Organization dropdown mapping
const mapOrganizationOptions = (response) => {
  return extractArray(response)
    .map((item) => ({
      value: String(
        item.RDHR0000IID ??
          item.OrganizationId ??
          item.OrganizationID ??
          item.Id ??
          "",
      ),
      label: item.OrganizationName ?? item.RDHR0000IName ?? item.Name ?? "",
    }))
    .filter((item) => item.value && item.label);
};

// Entity dropdown mapping
const mapEntityOptions = (response) => {
  return extractArray(response)
    .map((item) => ({
      value: String(
        item.RDHR0000IIID ?? item.EntityId ?? item.EntityID ?? item.Id ?? "",
      ),
      label: item.EntityName ?? item.RDHR0000IIName ?? item.Name ?? "",
      organizationId: String(
        item.RDHR0000IID ?? item.OrganizationId ?? item.OrganizationID ?? "",
      ),
    }))
    .filter((item) => item.value && item.label);
};

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

function PolicySection({ title, subtitle, icon: Icon, tone, children }) {
  const headingId = useId();

  return (
    <section
      className="ap-section"
      data-tone={tone}
      aria-labelledby={headingId}
    >
      <header className="ap-section-header">
        <span className="ap-section-icon">
          <Icon aria-hidden="true" />
        </span>

        <div>
          <h2 id={headingId}>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </header>

      <div className="ap-section-body">{children}</div>
    </section>
  );
}

function PolicyToggle({
  label,
  accessibleLabel = label,
  checked,
  onChange,
  showState,
}) {
  const id = useId();

  return (
    <div className={showState ? "ap-toggle ap-toggle-stacked" : "ap-toggle"}>
      <label htmlFor={id}>{label}</label>

      <div className="ap-switch">
        <FormToggleSwitch
          id={id}
          label={accessibleLabel}
          checked={checked}
          onChange={onChange}
        />

        {showState && <span aria-hidden="true">{checked ? "On" : "Off"}</span>}
      </div>
    </div>
  );
}

// =====================================================
// POLICY SNAPSHOT
// =====================================================

function PolicySnapshot({ form, organization, entity, method }) {
  return (
    <aside className="ap-snapshot" aria-label="Policy Snapshot">
      <h2>Policy Snapshot</h2>

      <svg className="ap-illustration" viewBox="0 0 240 150" aria-hidden="true">
        <path
          d="M27 140C3 103 12 51 77 36c47-10 101 9 125 43 17 24 15 45 9 61Z"
          fill="#e0ede4"
        />

        <rect
          x="55"
          y="29"
          width="102"
          height="96"
          rx="10"
          fill="#fcfdfa"
          stroke="#63927e"
          strokeWidth="2"
        />

        <path
          d="M55 42a13 13 0 0 1 13-13h76a13 13 0 0 1 13 13v10H55Z"
          fill="#244b44"
        />

        <path
          d="M77 22v15m58-15v15"
          stroke="#76a895"
          strokeWidth="7"
          strokeLinecap="round"
        />

        {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
          <rect
            key={index}
            x={67 + (index % 4) * 20}
            y={63 + Math.floor(index / 4) * 21}
            width="14"
            height="14"
            rx="3"
            fill="#dcece2"
          />
        ))}

        <rect x="106" y="82" width="22" height="20" rx="4" fill="#397d69" />

        <path
          d="m111 92 4 4 8-8"
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
        />

        <circle
          cx="178"
          cy="68"
          r="28"
          fill="#f6fbf8"
          stroke="#397d69"
          strokeWidth="4"
        />

        <path
          d="M178 53v15l11-8"
          fill="none"
          stroke="#244b44"
          strokeWidth="3"
          strokeLinecap="round"
        />

        <path
          d="M30 139c4-18 16-30 27-22 1-17 9-25 22-28-2 27-11 42-28 50Zm143 1c-5-19 1-32 13-43 5 16 1 30-5 43Zm16 0c2-17 13-24 28-25-6 12-13 22-28 25Z"
          fill="#79a891"
        />

        <path
          d="M21 141h197"
          stroke="#aac9b8"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <p className="ap-snapshot-scope">
        {[organization, entity].filter(Boolean).join(" / ") ||
          "Select an organization and entity"}
      </p>

      {form.policyName.trim() && (
        <p className="ap-snapshot-name">{form.policyName.trim()}</p>
      )}

      <ul>
        <li>
          <FiCheckCircle aria-hidden="true" />
          <span>
            {form.punchType
              ? `Punch Missing covers ${
                  form.punchType === "Both" ? "IN and OUT" : form.punchType
                }.`
              : "Select a punch type to define what Punch Missing covers."}
          </span>
        </li>

        <li>
          <FiSmartphone aria-hidden="true" />
          <span>
            {form.workMode && method
              ? `Work mode is ${form.workMode}. Check-in method is ${method}.`
              : "Select a work mode and check-in method."}
          </span>
        </li>

        <li>
          <FiCalendar aria-hidden="true" />
          <span>
            Same-day IN and OUT is {form.punchMissingSameDay ? "on" : "off"} for
            Punch Missing and {form.outDoorSameDay ? "on" : "off"} for Out Door.
          </span>
        </li>
      </ul>
    </aside>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function AttendancePolicy({
  onSave = createAttendancePolicyApi,
  listPath = POLICY_LIST_PATH,
  checkInMethods = appOnly,
}) {
  const navigate = useNavigate();

  const handleList = () => {
    navigate(listPath?.trim() || POLICY_LIST_PATH);
  };

  // ---------------------------------------------------
  // FORM STATES
  // ---------------------------------------------------

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);

  const saveLock = useRef(false);

  // ---------------------------------------------------
  // ORGANIZATION AND ENTITY STATES
  // ---------------------------------------------------

  const [organizations, setOrganizations] = useState([]);
  const [allEntities, setAllEntities] = useState([]);

  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  // ---------------------------------------------------
  // LOAD ORGANIZATION AND ENTITY APIs
  // ---------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const loadDropdownData = async () => {
      try {
        setLookupLoading(true);
        setLookupError("");

        const [organizationResponse, entityResponse] = await Promise.all([
          getOrganisationList(),
          getEntityList(),
        ]);

        if (!isMounted) return;

        const organizationOptions =
          mapOrganizationOptions(organizationResponse);

        const entityOptions = mapEntityOptions(entityResponse);

        setOrganizations(organizationOptions);
        setAllEntities(entityOptions);
      } catch (error) {
        console.error("Dropdown API Error:", error);

        if (isMounted) {
          setLookupError(getApiErrorMessage(error));
        }
      } finally {
        if (isMounted) {
          setLookupLoading(false);
        }
      }
    };

    loadDropdownData();

    return () => {
      isMounted = false;
    };
  }, []);

  // ---------------------------------------------------
  // FILTER ENTITY BY SELECTED ORGANIZATION
  // ---------------------------------------------------

  const entities = allEntities.filter((entity) => {
    if (!entity.organizationId) {
      return true;
    }

    return entity.organizationId === String(form.organizationId);
  });

  // ---------------------------------------------------
  // COMMON FUNCTIONS
  // ---------------------------------------------------

  const findOption = (options, value) =>
    options.find((option) => String(option.value) === String(value));

  function setField(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,

      ...(name === "organizationId" &&
      String(previous.organizationId) !== String(value)
        ? { entityId: "" }
        : {}),
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: undefined,

      ...(name === "organizationId" ? { entityId: undefined } : {}),
    }));

    setSaveError("");
  }

  const handleChange = ({ target }) => {
    setField(target.name, target.value);
  };

  const fields = (name) => ({
    name,
    value: form[name],
    onChange: handleChange,
    required: true,
    error: errors[name],
  });

  const numberInput = (name) => (
    <FormInput
      {...fields(name)}
      label={numberFields[name]}
      type="number"
      placeholder={numberFields[name]}
      min={0}
      step={1}
    />
  );

  // ---------------------------------------------------
  // FORM SUBMIT
  // ---------------------------------------------------

  async function handleSubmit(event) {
    event.preventDefault();

    if (saveLock.current || typeof onSave !== "function") {
      return;
    }

    const nextErrors = {};

    if (!findOption(organizations, form.organizationId)) {
      nextErrors.organizationId = "Select an organization.";
    }

    if (!findOption(entities, form.entityId)) {
      nextErrors.entityId = "Select an entity.";
    }

    if (!form.policyName.trim()) {
      nextErrors.policyName = "Enter a policy name.";
    }

    if (!form.futureDate) {
      nextErrors.futureDate = "Select a date.";
    }

    if (!findOption(punchTypes, form.punchType)) {
      nextErrors.punchType = "Select a punch type.";
    }

    if (!findOption(workModes, form.workMode)) {
      nextErrors.workMode = "Select a work mode.";
    }

    if (!findOption(checkInMethods, form.checkInMethod)) {
      nextErrors.checkInMethod = "Select a check-in method.";
    }

    for (const name of Object.keys(numberFields)) {
      const input = String(form[name]).trim();

      if (!/^\d+$/.test(input) || !Number.isSafeInteger(Number(input))) {
        nextErrors[name] = "Enter a whole number of zero or more.";
      }
    }

    setErrors(nextErrors);
    setSaveError("");

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    saveLock.current = true;
    setSaving(true);

    try {
      const result = await onSave({
        ...form,
        policyName: form.policyName.trim(),
        organizationId: Number(form.organizationId),
        entityId: Number(form.entityId),
        backdatedDays: Number(form.backdatedDays),
        limit: Number(form.limit),
        autoApprovalDays: Number(form.autoApprovalDays),
        punchAdjustmentRequestLimit: Number(form.punchAdjustmentRequestLimit),
      });

      console.log("Attendance Policy Saved:", result);

      handleList();
    } catch (error) {
      console.error("Attendance Policy Save Error:", error);

      setSaveError(
        getApiErrorMessage(error) || "Could not save the attendance policy.",
      );
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  // =====================================================
  // JSX
  // =====================================================

  return (
    <form
      className="attendance-policy"
      aria-label="Attendance Policy"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="ap-layout">
        <fieldset
          className="ap-fields"
          disabled={saving}
          aria-label="Policy settings"
        >
          {/* COMMON SETTINGS */}
          <PolicySection
            title="Common Settings"
            icon={FiSettings}
            subtitle="Set the policy scope, date limits and approval rules."
          >
            <div className="ap-grid ap-grid-three">
              <FormSelect
                {...fields("organizationId")}
                label="Organization"
                options={organizations}
                placeholder={
                  lookupLoading
                    ? "Loading organizations..."
                    : "Select organization"
                }
                disabled={saving || lookupLoading}
              />

              <FormSelect
                {...fields("entityId")}
                label="Entity"
                options={entities}
                placeholder={
                  !form.organizationId
                    ? "Select organization first"
                    : lookupLoading
                      ? "Loading entities..."
                      : "Select entity"
                }
                disabled={saving || lookupLoading || !form.organizationId}
              />

              <FormInput
                {...fields("policyName")}
                label="Policy Name"
                placeholder="Enter policy name"
              />

              {numberInput("backdatedDays")}

              <FormDate {...fields("futureDate")} label="Future Date" />
              <div className="hrms-form-group">
                <label className="hrms-form-label">Auto Approval</label>
                <div className="d-flex gap-2">
                  <PolicyToggle
                    label=""
                    checked={form.autoApproval}
                    onChange={(value) => setField("autoApproval", value)}
                    showState
                  />
                  <FormInput
                    name="autoApprovalDays"
                    type="number"
                    min="0"
                    step="1"
                    value={form.autoApprovalDays || ""}
                    onChange={handleChange}
                    placeholder="Days"
                    disabled={!form.autoApproval}
                  />
                </div>
              </div>
            </div>
          </PolicySection>

          {/* PUNCH MISSING */}
          <PolicySection
            title="Punch Missing"
            icon={FiClock}
            subtitle="Set rules for missing or incomplete punches."
          >
            <div className="ap-grid ap-grid-three">
              <FormSelect
                {...fields("punchType")}
                label="Punch Type"
                options={punchTypes}
                placeholder="Select punch type"
              />

              {numberInput("limit")}

              {numberInput("punchAdjustmentRequestLimit")}
            </div>

            <PolicyToggle
              label={sameDayLabel}
              accessibleLabel={`Punch Missing: ${sameDayLabel}`}
              checked={form.punchMissingSameDay}
              onChange={(value) => setField("punchMissingSameDay", value)}
            />
          </PolicySection>

          {/* WORK FROM HOME */}
          <PolicySection
            title="Work From Home"
            icon={FiHome}
            tone="green"
            subtitle="Set the work mode and check-in method."
          >
            <div className="ap-grid ap-grid-two">
              <FormSelect
                {...fields("workMode")}
                label="Work Mode"
                options={workModes}
                placeholder="Select work mode"
              />

              <FormSelect
                {...fields("checkInMethod")}
                label="Check-in Method"
                options={checkInMethods}
                placeholder="Select check-in method"
              />
            </div>
          </PolicySection>

          {/* OUT DOOR */}
          <PolicySection title="Out Door" icon={FiBriefcase}>
            <PolicyToggle
              label={sameDayLabel}
              accessibleLabel={`Out Door: ${sameDayLabel}`}
              checked={form.outDoorSameDay}
              onChange={(value) => setField("outDoorSameDay", value)}
            />
          </PolicySection>
        </fieldset>

        {/* POLICY SNAPSHOT */}
        <PolicySnapshot
          form={form}
          organization={findOption(organizations, form.organizationId)?.label}
          entity={findOption(entities, form.entityId)?.label}
          method={findOption(checkInMethods, form.checkInMethod)?.label}
        />
      </div>

      {/* API LOOKUP ERROR */}
      {lookupError && (
        <p className="ap-error" role="alert">
          {lookupError}
        </p>
      )}

      {/* SAVE ERROR */}
      {saveError && (
        <p className="ap-error" role="alert">
          {saveError}
        </p>
      )}

      {/* ACTION BUTTONS */}
      <footer className="ap-actions">
        <FormButton
          type="button"
          variant="secondary"
          disabled={saving}
          onClick={handleList}
        >
          <FiList aria-hidden="true" />
          List
        </FormButton>

        <FormButton
          type="submit"
          disabled={saving || lookupLoading || typeof onSave !== "function"}
        >
          <FiSave aria-hidden="true" />
          {saving ? "Saving..." : "Save Policy"}
        </FormButton>
      </footer>
    </form>
  );
}
