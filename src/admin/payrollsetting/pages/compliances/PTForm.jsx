import { useId, useRef, useState } from "react";
import { FiPlus } from "react-icons/fi";
import FormButton from "../../../../common/components/Form/FormButton";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch.jsx";
import Toast from "../../../../common/components/Popups/Toast";
import DynamicCalendar from "../../../../common/components/calendar/DynamicCalendar.jsx";
import { readRecord, writeRecord } from "./complianceStorage.js";

export const PT_TABS = [
  ["PTcode", "PT Code"],
  ["slabs", "PT Slabs"],
];

const PT_TYPES = ["Monthly", "Quarterly", "Half Yearly"].map(
  (label) => ({ id: label, label }),
);

const PT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function getPtSlabs(record) {
  if (Array.isArray(record?.slabs)) return record.slabs;
  if (!record?.stateId || record.lowerLimit == null) return [];

  // Older records store one slab directly and may use a single month field.
  const { month, ...slab } = record;
  return [{ ...slab, months: slab.months ?? (month ? [month] : []) }];
}

function getPtSpecialMonths(slab) {
  const months = Array.isArray(slab.specialMonths)
    ? slab.specialMonths
    : [slab.specialMonth];

  return PT_MONTHS.filter((month) => months.includes(month));
}

function formatPtMonth(month) {
  const index = PT_MONTHS.indexOf(month);
  return index < 0 ? "—" : `${String(index + 1).padStart(2, "0")} - ${month}`;
}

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
}) {
  return (
    <div>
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

function CodeForm({ organizations, draft, update }) {
  const entities =
    organizations.find(({ id }) => id === draft.organizationId)?.entities ??
    [];

  return (
    <div className="cc-fields">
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
          label="Code"
          name="companyCode"
          required
          value={draft.companyCode ?? ""}
          placeholder="Enter code"
          onChange={({ target }) => update({ companyCode: target.value })}
        />
      </div>
    </div>
  );
}

function PtSlabForm({ states, draft, update, slabs, onAdd, error }) {
  const specialAmountToggleId = useId();
  const hasSpecialMonth = draft.hasSpecialMonth === true;

  function input(name, label, { type = "number", required = true } = {}) {
    return (
      <FormInput
        name={name}
        label={label}
        type={type}
        required={required}
        {...(type === "number" ? { min: "0", step: "any" } : {})}
        value={draft[name] ?? ""}
        onChange={({ target }) => update({ [name]: target.value })}
      />
    );
  }

  return (
    <div className="cc-pt-slabs">
      <div className="cc-fields cc-pt-fields">
        <SelectField
          name="stateId"
          label="State"
          placeholder="Select state"
          options={states}
          value={draft.stateId}
          onChange={(stateId) => update({ stateId })}
        />
        {input("remark", "PT Remark", { type: "text", required: false })}
        <SelectField
          name="ptType"
          label="PT Type"
          placeholder="Select PT type"
          options={PT_TYPES}
          value={draft.ptType}
          onChange={(ptType) => update({ ptType })}
        />
        {input("lowerLimit", "Lower Limit")}
        {input("upperLimit", "Upper Limit")}
        {input("ptAmount", "PT Amount")}

        <div className="hrms-form-group">
          <DynamicCalendar
            mode="months-only"
            name="months"
            label="Months"
            value={draft.months ?? []}
            placeholder="Select months"
            required
            onChange={({ target }) => update({ months: target.value })}
          />
        </div>

        <div className="cc-pt-special-toggle">
          <label htmlFor={specialAmountToggleId}>Apply Special Amount?</label>
          <FormToggleSwitch
            id={specialAmountToggleId}
            label="Apply Special Amount?"
            checked={hasSpecialMonth}
            onChange={(checked) =>
              update({
                hasSpecialMonth: checked,
                ...(checked ? {} : { specialMonths: [], specialAmount: "" }),
              })
            }
          />
        </div>

        {hasSpecialMonth && (
          <div className="cc-pt-special">
            <div className="hrms-form-group">
              <DynamicCalendar
                mode="months-only"
                name="specialMonths"
                label="Special Months"
                value={draft.specialMonths ?? []}
                placeholder="Select months"
                onChange={({ target }) => update({ specialMonths: target.value })}
                required
              />
            </div>
            {input("specialAmount", "Special Amount")}
          </div>
        )}
      </div>

      {error && <p role="alert" className="cc-error cc-pt-error">{error}</p>}

      <div className="cc-pt-actions">
        <FormButton type="button" variant="primary" onClick={onAdd}>
          <FiPlus aria-hidden="true" /> Add
        </FormButton>
      </div>

      <div
        className="cc-pt-table-scroll"
        role="region"
        aria-label="PT slab list"
        tabIndex={0}
      >
        <table className="cc-pt-table" aria-label="PT slabs">
          <thead>
            <tr>
              <th scope="col">Lower Limit</th>
              <th scope="col">Upper Limit</th>
              <th scope="col">PT Amount</th>
              <th scope="col">Additional Months</th>
              <th scope="col">Additional Amount</th>
              <th scope="col">Months</th>
            </tr>
          </thead>
          <tbody>
            {slabs.length ? (
              slabs.map((slab, index) => (
                <tr key={index}>
                  <td>{slab.lowerLimit}</td>
                  <td>{slab.upperLimit}</td>
                  <td>{slab.ptAmount}</td>
                  <td>
                    {getPtSpecialMonths(slab).map(formatPtMonth).join(", ") || "—"}
                  </td>
                  <td>{slab.specialAmount ?? "—"}</td>
                  <td>{slab.months?.join(", ") || "—"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>No slabs added yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function normalizePtSlab(values, states) {
  const state = states.find(({ id }) => id === values.stateId);
  if (!state) return "Select a state.";
  if (!PT_TYPES.some(({ id }) => id === values.ptType)) {
    return "Select a PT type.";
  }

  const months = PT_MONTHS.filter((month) => values.months?.includes(month));
  if (!months.length) return "Select at least one month.";

  const hasSpecialMonth = values.hasSpecialMonth === true;
  const numberFields = [
    ["lowerLimit", "Lower Limit"],
    ["upperLimit", "Upper Limit"],
    ["ptAmount", "PT Amount"],
  ];

  if (hasSpecialMonth) {
    numberFields.push(["specialAmount", "Special Month Amount"]);
  }

  for (const [name, label] of numberFields) {
    const raw = String(values[name] ?? "").trim();
    const number = Number(raw);

    if (!raw || !Number.isFinite(number) || number < 0) {
      return `Enter a valid value for ${label}.`;
    }

    values[name] = number;
  }

  if (values.upperLimit < values.lowerLimit) {
    return "Upper Limit must be greater than or equal to Lower Limit.";
  }

  if (hasSpecialMonth) {
    const specialMonths = getPtSpecialMonths(values);
    if (!specialMonths.length) return "Select at least one special month.";
    values.specialMonths = specialMonths;
  } else {
    delete values.specialMonths;
    delete values.specialAmount;
  }

  delete values.specialMonth;
  delete values.hasSpecialMonth;

  // Remove obsolete fields from older slabs.
  delete values.ptRate;
  delete values.effectiveFrom;
  delete values.effectiveTo;
  delete values.specialEffectiveFrom;
  delete values.specialEffectiveTo;

  values.stateLabel = state.label;
  values.months = months;
  values.remark = values.remark?.trim() ?? "";

  return "";
}

export default function ProfessionalTaxForm({
  data,
  groupId,
  storageKey,
  initialTab = PT_TABS[0][0],
  onCancel,
}) {
  const [tab, setTab] = useState(initialTab);
  const [codeDraft, setCodeDraft] = useState(null);
  const [slabDraft, setSlabDraft] = useState({});
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const body = useRef(null);
  const tabId = useId();

  const states = getComplianceStates(data);
  const isPtSlabs = tab === "slabs";
  const recordKey = `pt:${tab}`;
  const saved = readRecord(storageKey, groupId, recordKey) ?? {};
  const slabs = isPtSlabs ? slabDraft.slabs ?? getPtSlabs(saved) : [];
  const draft = isPtSlabs ? slabDraft.entry ?? {} : codeDraft ?? saved;
  const activeTabIndex = PT_TABS.findIndex(([key]) => key === tab);
  const followingTab = PT_TABS[activeTabIndex + 1];

  function changeTab(key) {
    setTab(key);
    setError("");
    body.current?.scrollTo(0, 0);
  }

  function updateCode(values) {
    setCodeDraft((previous) => ({ ...draft, ...previous, ...values }));
    setError("");
  }

  function updatePtEntry(values) {
    setSlabDraft((previous) => ({
      ...previous,
      entry: { ...previous.entry, ...values },
      pending: true,
    }));
    setError("");
  }

  function addPtSlab() {
    const values = { ...draft };
    const slabError = normalizePtSlab(values, states);

    if (slabError) {
      setError(slabError);
      return;
    }

    setSlabDraft((previous) => ({
      slabs: [...(previous.slabs ?? slabs), values],
      entry: {
        stateId: draft.stateId,
        remark: draft.remark,
        ptType: draft.ptType,
        months: values.months,
      },
      pending: false,
    }));

    setError("");
  }

  function handleSave(event) {
    event.preventDefault();
    setToast(null);

    let values;

    if (isPtSlabs) {
      if (slabDraft.pending) {
        setError("Click Add to include the current slab before saving.");
        return;
      }

      if (!slabs.length) {
        setError("Add at least one PT slab before saving.");
        return;
      }

      const stateLabel = [
        ...new Set(slabs.map((slab) => slab.stateLabel).filter(Boolean)),
      ].join(", ");

      values = { stateLabel, slabs };
    } else {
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

      values = { ...draft, companyCode: draft.companyCode.trim() };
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
      message: `${PT_TABS[activeTabIndex][1]} saved in this browser.`,
    });

    if (followingTab) changeTab(followingTab[0]);
  }

  function handleCancel() {
    setCodeDraft(null);
    setSlabDraft({});
    setToast(null);
    changeTab(initialTab);
    onCancel?.();
  }

  function handleTabKey(event, index) {
    const last = PT_TABS.length - 1;
    const positions = {
      ArrowLeft: (index + last) % PT_TABS.length,
      ArrowRight: (index + 1) % PT_TABS.length,
      Home: 0,
      End: last,
    };
    const position = positions[event.key];

    if (position === undefined) return;
    event.preventDefault();
    changeTab(PT_TABS[position][0]);
    event.currentTarget.parentElement.children[position].focus();
  }

  return (
    <form
      className={isPtSlabs ? "cc-shared-form cc-pt-form" : "cc-shared-form"}
      noValidate={isPtSlabs}
      onSubmit={handleSave}
    >
      <div className="cc-tabs" role="tablist" aria-label="PT configuration">
        {PT_TABS.map(([key, label], index) => (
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
        {isPtSlabs ? (
          <PtSlabForm
            states={states}
            draft={draft}
            update={updatePtEntry}
            slabs={slabs}
            onAdd={addPtSlab}
            error={error}
          />
        ) : (
          <>
            <CodeForm
              organizations={data.organizations}
              draft={draft}
              update={updateCode}
            />
            {error && <p role="alert" className="cc-error">{error}</p>}
          </>
        )}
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