import { useEffect, useState } from "react";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import Toast from "../../../../common/components/Popups/Toast";
import { FormActions, SelectField } from "./ComplianceFormUI.jsx";
import {
  DEMO,
  END_DATE,
  STORAGE_KEY,
  readRecord,
  writeRecord,
} from "./complianceStorage.js";

const RECORD_KEY = "gratuity:rule";

const SERVICE_YEAR_ROUNDING = [
  { id: "completed-year", label: "Completed Year" },
  {
    id: "part-exceeding-six-months",
    label: "Part Exceeding 6 Months",
  },
];

const INITIAL_DRAFT = {
  countryId: "",
  ruleName: "",
  groupId: "",
  eligibility: "",
  yearsOfService: "",
  headIds: [],
  serviceYearRounding: "",
  maximumGratuity: "",
  fromDate: "",
  toDate: END_DATE,
};

const sameId = (a, b) => String(a) === String(b);

function loadDraft(storageKey, groupId) {
  const saved = readRecord(storageKey, groupId, RECORD_KEY) ?? {};

  return {
    ...INITIAL_DRAFT,
    ...saved,
    groupId,
    headIds: Array.isArray(saved.headIds) ? saved.headIds : [],
  };
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) return false;

  const date = new Date(value);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export default function GratuityForm({
  data = DEMO,
  groupId = "",
  storageKey = STORAGE_KEY,
  onCancel,
}) {
  const groups = data.groups ?? [];
  const countries = data.countries ?? [];
  const initialGroupId = groupId || "";

  const [draft, setDraft] = useState(() => loadDraft(storageKey, initialGroupId));
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setDraft(loadDraft(storageKey, initialGroupId));
    setError("");
  }, [storageKey, initialGroupId]);

  const selectedGroup = groups.find(({ id }) => sameId(id, draft.groupId));
  const heads = selectedGroup?.heads ?? [];
  const selectedHeadIds = heads
    .filter(({ id }) => draft.headIds.some((item) => sameId(item, id)))
    .map(({ id }) => id);

  function update(patch) {
    setDraft((previous) => ({ ...previous, ...patch }));
    setError("");
  }

  function handleGroupChange(id) {
    if (sameId(id, draft.groupId)) return;

    const saved = readRecord(storageKey, id, RECORD_KEY) ?? {};

    setDraft((previous) =>
      Object.keys(saved).length || previous.groupId
        ? loadDraft(storageKey, id)
        : { ...previous, groupId: id, headIds: [] },
    );

    setError("");
  }

  function handleHeadChange(id, checked) {
    setDraft((previous) => {
      const remaining = previous.headIds.filter((item) => !sameId(item, id));

      return {
        ...previous,
        headIds: checked ? [...remaining, id] : remaining,
      };
    });

    setError("");
  }

  function handleSave(event) {
    event.preventDefault();
    setError("");
    setToast(null);

    if (!countries.some(({ id }) => sameId(id, draft.countryId))) {
      setError("Select a country.");
      return;
    }

    const ruleName = draft.ruleName?.trim();
    if (!ruleName) {
      setError("Enter the rule name.");
      return;
    }

    if (!selectedGroup) {
      setError("Select a payroll group.");
      return;
    }

    const eligibility = draft.eligibility?.trim();
    if (!eligibility) {
      setError("Enter the eligibility criteria.");
      return;
    }

    const yearsOfService = Number(draft.yearsOfService);
    if (
      String(draft.yearsOfService ?? "").trim() === "" ||
      !Number.isInteger(yearsOfService) ||
      yearsOfService < 0
    ) {
      setError("Enter valid years of service.");
      return;
    }

    if (!selectedHeadIds.length) {
      setError("Select at least one dynamic pay head.");
      return;
    }

    if (
      !SERVICE_YEAR_ROUNDING.some(({ id }) => id === draft.serviceYearRounding)
    ) {
      setError("Select a service year rounding method.");
      return;
    }

    const maximumGratuity = Number(draft.maximumGratuity);
    if (
      String(draft.maximumGratuity ?? "").trim() === "" ||
      !Number.isFinite(maximumGratuity) ||
      maximumGratuity < 0
    ) {
      setError("Enter a valid maximum gratuity amount.");
      return;
    }

    if (
      !isValidDate(draft.fromDate) ||
      !isValidDate(draft.toDate) ||
      draft.fromDate > draft.toDate
    ) {
      setError(
        "Enter valid effective dates. Effective To cannot be before Effective From.",
      );
      return;
    }

    const values = {
      ...draft,
      ruleName,
      eligibility,
      yearsOfService,
      maximumGratuity,
      headIds: selectedHeadIds,
    };

    try {
      writeRecord(storageKey, draft.groupId, RECORD_KEY, values);
      setToast({
        type: "success",
        message: "Gratuity rule saved successfully.",
      });
    } catch (err) {
      setToast({
        type: "error",
        message: err?.message || "Unable to save gratuity rule.",
      });
    }
  }

  function handleCancel() {
    setDraft(loadDraft(storageKey, draft.groupId));
    setError("");
    setToast(null);
    onCancel?.();
  }

  return (
    <form className="cc-shared-form" noValidate onSubmit={handleSave}>
      <div className="cc-fields">
        <div className="cc-wide hrms-form-row-3">
          <SelectField
            name="countryId"
            label="Country"
            placeholder="Select country"
            options={countries}
            value={draft.countryId}
            onChange={(countryId) => update({ countryId })}
          />

          <FormInput
            name="ruleName"
            label="Rule Name"
            type="text"
            placeholder="Enter rule name"
            value={draft.ruleName}
            onChange={({ target }) => update({ ruleName: target.value })}
            required
          />

          <SelectField
            name="groupId"
            label="Group"
            placeholder="Select group"
            options={groups}
            value={draft.groupId}
            onChange={handleGroupChange}
          />
        </div>

        <div className="cc-wide hrms-form-row-3">
          <FormInput
            name="eligibility"
            label="Eligibility"
            type="text"
            placeholder="Enter eligibility criteria"
            value={draft.eligibility}
            onChange={({ target }) => update({ eligibility: target.value })}
            required
          />

          <FormInput
            name="yearsOfService"
            label="Years of Service"
            type="number"
            min={0}
            step={1}
            placeholder="Enter years of service"
            value={draft.yearsOfService}
            onChange={({ target }) => {
              if (/^\d*$/.test(target.value)) {
                update({ yearsOfService: target.value });
              }
            }}
            required
          />
        </div>

        <fieldset className="cc-heads cc-wide">
          <legend>Dynamic Pay Heads *</legend>

          {!selectedGroup ? (
            <p>Select a group to view its pay heads.</p>
          ) : heads.length === 0 ? (
            <p>No pay heads configured for this group.</p>
          ) : (
            <>
              <p>Select the pay heads to include in gratuity calculation.</p>

              {heads.map(({ id, label }) => (
                <div className="cc-check" key={id}>
                  <FormCheckbox
                    name={`gratuity-head-${id}`}
                    label={label}
                    checked={selectedHeadIds.includes(id)}
                    onChange={({ target }) => handleHeadChange(id, target.checked)}
                  />
                </div>
              ))}

              <p className="cc-count">{selectedHeadIds.length} selected</p>
            </>
          )}
        </fieldset>

        <div className="cc-wide hrms-form-row-3">
          <SelectField
            name="serviceYearRounding"
            label="Service Year Rounding"
            placeholder="Select rounding method"
            options={SERVICE_YEAR_ROUNDING}
            value={draft.serviceYearRounding}
            onChange={(serviceYearRounding) => update({ serviceYearRounding })}
          />

          <FormInput
            name="maximumGratuity"
            label="Maximum Gratuity"
            type="number"
            min={0}
            step="0.01"
            placeholder="Enter maximum gratuity"
            value={draft.maximumGratuity}
            onChange={({ target }) => {
              if (/^\d*\.?\d{0,2}$/.test(target.value)) {
                update({ maximumGratuity: target.value });
              }
            }}
            required
          />
        </div>

        <div className="cc-wide hrms-form-row-3">
          <FormDate
            name="fromDate"
            label="Effective From"
            value={draft.fromDate}
            max={draft.toDate || undefined}
            onChange={({ target }) => update({ fromDate: target.value })}
            required
          />

          <FormDate
            name="toDate"
            label="Effective To"
            value={draft.toDate}
            min={draft.fromDate || undefined}
            onChange={({ target }) => update({ toDate: target.value })}
            required
          />
        </div>
      </div>

      {error && <p role="alert" className="cc-error">{error}</p>}

      <FormActions onCancel={handleCancel} label="Save" />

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