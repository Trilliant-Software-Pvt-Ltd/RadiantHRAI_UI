import { useId, useRef, useState } from "react";
import FormButton from "../../../../common/components/Form/FormButton";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import Toast from "../../../../common/components/Popups/Toast";
import { readRecord, writeRecord } from "./complianceStorage.js";

const END_DATE = "2999-12-31";

export const PF_TABS = [
  ["code", "PF Code"],
  ["charges", "PF Admin Charges"],
  ["wages", "PF Wages"],
];

export const PF_CHARGES = [
  ["employeeRate", "PF (Employee Share) %", 100],
  ["employerRate", "PF (Employer Share) %", 100],
  ["pfac1", "PFAC1"],
  ["pfac2", "PFAC2"],
  ["pfac10", "PFAC10"],
  ["pfac21", "PFAC21"],
  ["pfac22", "PFAC22"],
  ["ageLimit", "PF Age Limit", undefined, "1"],
  ["pfLimit", "PF Ceiling Limit"],
  ["epsLimit", "EPS Ceiling Limit"],
  ["edliLimit", "EDLI Ceiling Limit"],
];

export const OPTIONAL_PF_CHARGES = new Set(["pfac21", "pfac22"]);

const PF_CHARGE_ROWS = [
  { columns: 2, names: ["employeeRate", "employerRate"] },
  { columns: 3, names: ["pfac1", "pfac2", "pfac10"] },
  { columns: 3, names: ["pfac21", "pfac22"] },
  { columns: 3, names: ["ageLimit", "pfLimit", "epsLimit"] },
  { columns: 3, names: ["edliLimit"] },
];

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
          label="Employer PF Code"
          name="companyCode"
          required
          value={draft.companyCode ?? ""}
          placeholder="Enter employer pf code"
          onChange={({ target }) => update({ companyCode: target.value })}
        />
      </div>
    </div>
  );
}

function ContributionForm({ draft, update }) {
  function renderField([name, label, max, step = "any"]) {
    return (
      <FormInput
        key={name}
        label={label}
        name={name}
        type="number"
        required={!OPTIONAL_PF_CHARGES.has(name)}
        min="0"
        max={max}
        step={step}
        value={draft[name] ?? ""}
        onChange={({ target }) => update({ [name]: target.value })}
      />
    );
  }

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
      <FormDate label="To Date" name="toDate" required readOnly value={END_DATE} />
      {PF_CHARGE_ROWS.map(({ columns, names }) => (
        <div
          key={names[0]}
          className="cc-wide"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: "0.75rem",
          }}
        >
          {names.map((name) =>
            renderField(PF_CHARGES.find(([key]) => key === name)),
          )}
        </div>
      ))}
    </div>
  );
}

function WagesForm({ groups, draft, update, selectGroup }) {
  const group = groups.find(({ id }) => id === draft.groupId);
  const heads = group?.heads ?? [];
  const selected = draft.headIds ?? [];

  return (
    <div className="cc-fields">
      <SelectField
        name="groupId"
        label="Group"
        placeholder="Select group"
        wide
        options={groups}
        value={draft.groupId}
        onChange={selectGroup}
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
          value={draft.formula ?? ""}
          placeholder="Enter PF wages formula"
          onChange={({ target }) => update({ formula: target.value })}
        />
      </div>
    </div>
  );
}

export default function ProvidentFundForm({
  data,
  groupId,
  storageKey,
  initialTab = PF_TABS[0][0],
  onCancel,
}) {
  const [tab, setTab] = useState(initialTab);
  const [drafts, setDrafts] = useState({});
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const body = useRef(null);
  const tabId = useId();

  const recordKey = `pf:${tab}`;
  const saved = readRecord(storageKey, groupId, recordKey) ?? {};
  const draft = drafts[tab] ?? saved;
  const activeTabIndex = PF_TABS.findIndex(([key]) => key === tab);
  const followingTab = PF_TABS[activeTabIndex + 1];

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
      formula: existing?.formula ?? "",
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

    if (tab === "charges") {
      values.toDate = END_DATE;

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(draft.fromDate ?? "") ||
        draft.fromDate > END_DATE
      ) {
        setError("Enter a valid From Date on or before the To Date.");
        return;
      }

      for (const [name, label, max, step] of PF_CHARGES) {
        const raw = draft[name];
        const number = Number(raw);
        const isBlank = String(raw ?? "").trim() === "";

        if (isBlank && OPTIONAL_PF_CHARGES.has(name)) {
          delete values[name];
          continue;
        }

        if (
          isBlank ||
          !Number.isFinite(number) ||
          number < 0 ||
          (max !== undefined && number > max) ||
          (step === "1" && !Number.isInteger(number))
        ) {
          setError(`Enter a valid value for ${label}.`);
          return;
        }
        values[name] = number;
      }
    }

    if (tab === "wages") {
      const selectedGroup = data.groups.find(({ id }) => id === draft.groupId);
      values.headIds = (draft.headIds ?? []).filter((id) =>
        selectedGroup?.heads.some((head) => head.id === id),
      );

      if (!values.headIds.length) {
        setError("Select at least one pay head for the group.");
        return;
      }

      values.formula = draft.formula?.trim() ?? "";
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
      message: `${PF_TABS[activeTabIndex][1]} saved in this browser.`,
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
    const last = PF_TABS.length - 1;
    const positions = {
      ArrowLeft: (index + last) % PF_TABS.length,
      ArrowRight: (index + 1) % PF_TABS.length,
      Home: 0,
      End: last,
    };
    const position = positions[event.key];

    if (position === undefined) return;
    event.preventDefault();
    changeTab(PF_TABS[position][0]);
    event.currentTarget.parentElement.children[position].focus();
  }

  return (
    <form className="cc-shared-form" onSubmit={handleSave}>
      <div className="cc-tabs" role="tablist" aria-label="PF configuration">
        {PF_TABS.map(([key, label], index) => (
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
        {tab === "charges" && (
          <ContributionForm draft={draft} update={update} />
        )}
        {tab === "wages" && (
          <WagesForm
            groups={data.groups}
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