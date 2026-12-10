import { useId, useRef, useState } from "react";
import FormButton from "../../../../common/components/Form/FormButton";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import Toast from "../../../../common/components/Popups/Toast";
import DynamicCalendar from "../../../../common/components/calendar/DynamicCalendar";
import { readRecord, writeRecord } from "./complianceStorage.js";

export const LWF_TABS = [
  ["LWFcode", "LWF Code"],
  ["slabs", "LWF Slabs"],
];

const CALCULATION_TYPES = [
  { id: "Fixed", label: "Fixed (in rupees)" },
  { id: "Percentage", label: "Percentage (%)" },
  { id: "Limit", label: "Limit" },
];

const LIMIT_OPTIONS = [
  { id: "0-3500", label: "0-3500" },
  { id: ">3500", label: ">3500" },
];

const ESTABLISHMENT_TYPES = [
  { id: "Factory", label: "Factory" },
  { id: "Shop", label: "Shop" },
  { id: "Commercial Establishment", label: "Commercial Establishment" },
  { id: "Other", label: "Other" },
];

function getComplianceStates(data) {
  if (data.states) return data.states;

  const states = data.organizations.flatMap(({ entities }) =>
    entities.map(({ state }) => state).filter(Boolean),
  );

  return [...new Set(states)].map((label) => ({ id: label, label }));
}

function SelectField({
  name,
  label,
  options,
  placeholder,
  value,
  onChange,
  disabled,
  wide,
}) {
  return (
    <div className={wide ? "cc-wide" : undefined}>
      <FormSelect
        label={label}
        name={name}
        options={options.map(({ id, label }) => ({ value: id, label }))}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={({ target }) => {
          const selected = options.find(
            ({ id }) => String(id) === String(target.value),
          );

          onChange(selected?.id ?? "");
        }}
        required
        disabled={disabled}
      />
    </div>
  );
}

function CodeForm({ organizations, countries, states, draft, update }) {
  const entities =
    organizations.find(({ id }) => String(id) === String(draft.organizationId))
      ?.entities ?? [];

  const filteredStates = states.filter(
    ({ countryId }) =>
      countryId == null || String(countryId) === String(draft.countryId),
  );

  return (
    <div className="hrms-form-row-3">
      <SelectField
        name="countryId"
        label="Country"
        placeholder="Select country"
        options={countries}
        value={draft.countryId}
        onChange={(countryId) => update({ countryId, stateId: "" })}
      />
      <SelectField
        name="stateId"
        label="State"
        placeholder="Select state"
        options={filteredStates}
        value={draft.stateId}
        disabled={!draft.countryId}
        onChange={(stateId) => update({ stateId })}
      />
      <SelectField
        name="establishmentType"
        label="Establishment Type"
        placeholder="Select establishment type"
        options={ESTABLISHMENT_TYPES}
        value={draft.establishmentType}
        onChange={(establishmentType) => update({ establishmentType })}
      />
      <SelectField
        name="organizationId"
        label="Organization"
        placeholder="Select organization"
        options={organizations}
        value={draft.organizationId}
        onChange={(organizationId) =>
          update({ organizationId, entityId: "", companyCode: "" })
        }
      />
      <SelectField
        name="entityId"
        label="Entity"
        placeholder="Select entity"
        options={entities}
        disabled={!draft.organizationId}
        value={draft.entityId}
        onChange={(entityId) => update({ entityId, companyCode: "" })}
      />

      <div className="hrms-form-group">
        <FormInput
          label="LWF Code"
          name="companyCode"
          required
          value={draft.companyCode ?? ""}
          placeholder="Enter LWF code"
          onChange={({ target }) => update({ companyCode: target.value })}
        />
      </div>

      <div className="hrms-form-group">
        <FormInput
          name="fundSchemeName"
          label="Fund Scheme Name"
          type="text"
          placeholder="Enter fund scheme name"
          value={draft.fundSchemeName ?? ""}
          onChange={({ target }) => update({ fundSchemeName: target.value })}
          required
        />
      </div>
    </div>
  );
}

function LwfContributionFields({ title, prefix, draft, update }) {
  const typeKey = `${prefix}CalculationType`;
  const limitKey = `${prefix}Limit`;
  const amountKey = `${prefix}Amount`;
  const calculationType = draft[typeKey] ?? "";
  const limit = draft[limitKey] ?? "";
  const isPercentage = calculationType === "Percentage";
  const isLimited = calculationType === "Limit";
  const hasLowerLimit = isLimited && limit === "0-3500";

  const showAmount =
    calculationType === "Fixed" || isPercentage || (isLimited && Boolean(limit));

  const maxAmount = isPercentage ? 100 : hasLowerLimit ? 3500 : undefined;

  function handleAmountChange({ target }) {
    const value = target.value;

    if (value === "") {
      update({ [amountKey]: "" });
      return;
    }

    const amount = Number(value);
    if (
      !/^\d*\.?\d{0,2}$/.test(value) ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      (maxAmount !== undefined && amount > maxAmount)
    ) {
      return;
    }

    update({ [amountKey]: value });
  }

  return (
    <div className="cc-wide">
      <h3 style={{ fontSize: "0.9rem", fontWeight: 600, marginBottom: "12px" }}>
        {title}
      </h3>

      <div className="hrms-form-row-3">
        <SelectField
          name={typeKey}
          label="Calculation Type"
          placeholder="Select calculation type"
          options={CALCULATION_TYPES}
          value={calculationType}
          onChange={(value) =>
            update({
              [typeKey]: value,
              [limitKey]: "",
              [amountKey]: "",
            })
          }
        />

        {isLimited && (
          <SelectField
            name={limitKey}
            label="Limit"
            placeholder="Select limit"
            options={LIMIT_OPTIONS}
            value={limit}
            onChange={(value) => update({ [limitKey]: value, [amountKey]: "" })}
          />
        )}

        {showAmount && (
          <div>
            <FormInput
              name={amountKey}
              label={isPercentage ? "Percentage (%)" : "Amount (₹)"}
              type="number"
              min={0}
              max={maxAmount}
              step="0.01"
              placeholder={isPercentage ? "Enter percentage" : "Enter amount"}
              value={draft[amountKey] ?? ""}
              onChange={handleAmountChange}
              required
            />
            {hasLowerLimit && (
              <small
                style={{
                  display: "block",
                  color: "#64748b",
                  fontSize: "0.75rem",
                  marginTop: "4px",
                }}
              >
                Maximum allowed amount ₹3,500
              </small>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function LwfSlabForm({ states, draft, update }) {
  return (
    <div className="hrms-form-row-3">
      <div className="hrms-form-group">
        <SelectField
          name="stateId"
          label="State"
          placeholder="Select state"
          options={states}
          value={draft.stateId}
          onChange={(stateId) => update({ stateId })}
          wide
        />
      </div>

      <LwfContributionFields
        title="Employee Contribution"
        prefix="employee"
        draft={draft}
        update={update}
      />
      <LwfContributionFields
        title="Employer Contribution"
        prefix="employer"
        draft={draft}
        update={update}
      />

      <DynamicCalendar
        mode="month-only"
        name="contributionMonth"
        label="Contribution Month"
        placeholder="Select month"
        value={draft.contributionMonth ?? ""}
        onChange={({ target }) => update({ contributionMonth: target.value })}
        required
        clearable
        showToday={false}
      />
    </div>
  );
}

export default function LabourWelfareFundForm({
  data,
  groupId,
  storageKey,
  initialTab = LWF_TABS[0][0],
  onCancel,
}) {
  const [tab, setTab] = useState(initialTab);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const body = useRef(null);
  const tabId = useId();

  const states = getComplianceStates(data);
  const recordKey = `lwf:${tab}`;
  const saved = readRecord(storageKey, groupId, recordKey) ?? {};
  const draft = drafts[tab] ?? saved;
  const activeTabIndex = LWF_TABS.findIndex(([key]) => key === tab);
  const followingTab = LWF_TABS[activeTabIndex + 1];

  function changeTab(key) {
    setTab(key);
    setError("");
    body.current?.scrollTo(0, 0);
  }

  function update(values) {
    setDrafts((previous) => ({
      ...previous,
      [tab]: { ...draft, ...previous[tab], ...values },
    }));
    setError("");
  }

  function handleSave(event) {
    event.preventDefault();
    setToast(null);

    const values = { ...draft };

    if (tab === "LWFcode") {
      const organization = data.organizations.find(
        ({ id }) => id === draft.organizationId,
      );

      if (
        !organization?.entities.some(({ id }) => id === draft.entityId) ||
        !draft.companyCode?.trim()
      ) {
        setError("Select an organization and entity, and enter a company code.");
        return;
      }

      values.companyCode = draft.companyCode.trim();
    }

    if (tab === "slabs") {
      const state = states.find(({ id }) => id === draft.stateId);

      if (!state || !draft.contributionMonth) {
        setError("Select a state and contribution month.");
        return;
      }

      values.stateLabel = state.label;
    }

    try {
      writeRecord(storageKey, groupId, recordKey, values);
    } catch {
      setToast({
        type: "error",
        message: "Could not save to this browser. Check that local storage is available.",
      });
      return;
    }

    setError("");
    setToast({
      type: "success",
      message: `${LWF_TABS[activeTabIndex][1]} saved in this browser.`,
    });

    if (followingTab) changeTab(followingTab[0]);
  }

  function handleCancel() {
    setDrafts({});
    setToast(null);
    changeTab(initialTab);
    onCancel?.();
  }

  function handleTabKey(event, index) {
    const last = LWF_TABS.length - 1;
    const positions = {
      ArrowLeft: (index + last) % LWF_TABS.length,
      ArrowRight: (index + 1) % LWF_TABS.length,
      Home: 0,
      End: last,
    };
    const position = positions[event.key];

    if (position === undefined) return;
    event.preventDefault();
    changeTab(LWF_TABS[position][0]);
    event.currentTarget.parentElement.children[position].focus();
  }

  return (
    <form className="cc-shared-form" onSubmit={handleSave}>
      <div className="cc-tabs" role="tablist" aria-label="LWF configuration">
        {LWF_TABS.map(([key, label], index) => (
          <button
            type="button"
            role="tab"
            key={key}
            id={`${tabId}-${key}`}
            aria-controls={`${tabId}-panel`}
            aria-selected={tab === key}
            tabIndex={tab === key ? 0 : -1}
            onClick={() => changeTab(key)}
            onKeyDown={(event) => handleTabKey(event, index)}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        className="cc-drawer-body"
        ref={body}
        role="tabpanel"
        id={`${tabId}-panel`}
        aria-labelledby={`${tabId}-${tab}`}
      >
        {tab === "LWFcode" && (
          <CodeForm
            organizations={data.organizations}
            countries={data.countries ?? []}
            states={states}
            draft={draft}
            update={update}
          />
        )}
        {tab === "slabs" && (
          <LwfSlabForm states={states} draft={draft} update={update} />
        )}
        {error && <p role="alert" className="cc-error">{error}</p>}
      </div>

      <div className="cc-shared-footer">
        <FormButton type="button" variant="secondary" onClick={handleCancel}>
          Cancel
        </FormButton>
        <FormButton type="submit" variant="primary">
          {followingTab ? "Save and Next" : "Save"}
        </FormButton>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </form>
  );
}