import { useId, useRef, useState } from "react";
import FormButton from "../../../../common/components/Form/FormButton";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import Toast from "../../../../common/components/Popups/Toast";
import { readRecord, writeRecord } from "./complianceStorage.js";

const END_DATE = "2999-12-31";

export const ESIC_TABS = [
  ["code", "ESIC Code"],
  ["contribution", "ESIC Contribution"],
  ["exempted", "ESIC Exempted"],
];

export const ESIC_CONTRIBUTION = [
  ["employeeRate", "ESIC (Employee Share) %", 100],
  ["employerRate", "ESIC (Employer Share) %", 100],
  ["limit", "ESIC Limit (Rs.)"],
  ["disabilityLimit", "ESIC Limit for Employees with Disabilities (Rs.)"],
];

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
          label="Employer ESIC Code"
          name="companyCode"
          required
          value={draft.companyCode ?? ""}
          placeholder="Enter employer ESIC code"
          onChange={({ target }) => update({ companyCode: target.value })}
        />
      </div>
    </div>
  );
}

function ContributionForm({ draft, update }) {
  return (
    <div className="cc-fields">
      <FormDate
        label="From Date"
        name="fromDate"
        required
        max={END_DATE}
        value={draft.fromDate ?? ""}
        onChange={({ target }) => update({ fromDate: target.value })}
      />
      <FormDate
        label="To Date"
        name="toDate"
        required
        readOnly
        value={END_DATE}
      />
      {ESIC_CONTRIBUTION.map(([name, label, max]) => (
        <FormInput
          key={name}
          label={label}
          name={name}
          type="number"
          required
          min="0"
          max={max}
          step="any"
          value={draft[name] ?? ""}
          onChange={({ target }) => update({ [name]: target.value })}
        />
      ))}
    </div>
  );
}

function ExemptedForm({ groups, calculations, draft, update, selectGroup }) {
  const group = groups.find(({ id }) => id === draft.groupId);
  const calculation = calculations.find(({ id }) => id === draft.calculationId);
  const heads = group?.heads ?? [];
  const selected = draft.headIds ?? [];

  return (
    <div className="cc-fields">
      <SelectField
        name="groupId"
        label="Group Name"
        placeholder="Select group"
        options={groups}
        value={draft.groupId}
        onChange={selectGroup}
      />
      <SelectField
        name="calculationId"
        label="ESIC Calculation"
        placeholder="Select calculation"
        options={calculations}
        value={draft.calculationId}
        onChange={(calculationId) => update({ calculationId })}
      />
      {group && (
        <fieldset className="cc-heads cc-wide">
          <legend>Pay Heads</legend>
          <p>
            {heads.length
              ? "Select the pay heads to include."
              : "This group has no configured pay heads."}
          </p>
          {heads.map(({ id, label }) => (
            <div className="cc-check" key={id}>
              <FormCheckbox
                name={`head-${id}`}
                label={label}
                checked={selected.includes(id)}
                onChange={({ target }) =>
                  update({
                    headIds: target.checked
                      ? [...selected, id]
                      : selected.filter((headId) => headId !== id),
                  })
                }
              />
            </div>
          ))}
          {heads.length > 0 && (
            <p className="cc-count">{selected.length} selected</p>
          )}
        </fieldset>
      )}
      <div className="cc-wide">
        <FormInput
          label="Formula"
          name="formula"
          readOnly
          value={calculation?.formula ?? ""}
          placeholder="Select an ESIC calculation to load its formula"
        />
      </div>
    </div>
  );
}

export default function EsicForm({
  data,
  groupId,
  storageKey,
  initialTab = ESIC_TABS[0][0],
  onCancel,
}) {
  const [tab, setTab] = useState(initialTab);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const body = useRef(null);
  const tabId = useId();

  const recordKey = `esic:${tab}`;
  const saved = readRecord(storageKey, groupId, recordKey) ?? {};
  const draft = drafts[tab] ?? saved;
  const activeTabIndex = ESIC_TABS.findIndex(([key]) => key === tab);
  const followingTab = ESIC_TABS[activeTabIndex + 1];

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

  function selectHeadsGroup(id) {
    const existing = readRecord(storageKey, id, recordKey);

    update({
      groupId: id,
      headIds: existing?.headIds ?? [],
      calculationId: existing?.calculationId ?? "",
    });
  }

  function handleSave(event) {
    event.preventDefault();
    setToast(null);

    const values = { ...draft };
    let targetGroup = groupId;

    if (tab === "code") {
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

    if (tab === "contribution") {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(draft.fromDate ?? "") ||
        draft.fromDate > END_DATE
      ) {
        setError("Enter a valid From Date on or before the To Date.");
        return;
      }

      values.toDate = END_DATE;

      for (const [name, label, max] of ESIC_CONTRIBUTION) {
        const raw = draft[name];
        const number = Number(raw);

        if (
          String(raw ?? "").trim() === "" ||
          !Number.isFinite(number) ||
          number < 0 ||
          (max !== undefined && number > max)
        ) {
          setError(`Enter a valid value for ${label}.`);
          return;
        }

        values[name] = number;
      }
    }

    if (tab === "exempted") {
      const selectedGroup = data.groups.find(({ id }) => id === draft.groupId);
      values.headIds = (draft.headIds ?? []).filter((id) =>
        selectedGroup?.heads.some((head) => head.id === id),
      );

      if (!values.headIds.length) {
        setError("Select at least one pay head for the group.");
        return;
      }

      const calculation = data.calculations.find(
        ({ id }) => id === draft.calculationId,
      );

      if (!calculation) {
        setError("Select an ESIC calculation.");
        return;
      }

      delete values.organizationId;
      delete values.entityId;
      values.formula = calculation.formula;
      targetGroup = draft.groupId;
    }

    try {
      writeRecord(storageKey, targetGroup, recordKey, values);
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
      message: `${ESIC_TABS[activeTabIndex][1]} saved in this browser.`,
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
    const last = ESIC_TABS.length - 1;
    const positions = {
      ArrowLeft: (index + last) % ESIC_TABS.length,
      ArrowRight: (index + 1) % ESIC_TABS.length,
      Home: 0,
      End: last,
    };
    const position = positions[event.key];

    if (position === undefined) return;
    event.preventDefault();
    changeTab(ESIC_TABS[position][0]);
    event.currentTarget.parentElement.children[position].focus();
  }

  return (
    <form className="cc-shared-form" onSubmit={handleSave}>
      <div className="cc-tabs" role="tablist" aria-label="ESIC configuration">
        {ESIC_TABS.map(([key, label], index) => (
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
        {tab === "code" && (
          <CodeForm
            organizations={data.organizations}
            draft={draft}
            update={update}
          />
        )}
        {tab === "contribution" && (
          <ContributionForm draft={draft} update={update} />
        )}
        {tab === "exempted" && (
          <ExemptedForm
            groups={data.groups}
            calculations={data.calculations}
            draft={draft}
            update={update}
            selectGroup={selectHeadsGroup}
          />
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