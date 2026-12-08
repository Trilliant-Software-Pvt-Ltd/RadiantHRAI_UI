import { useCallback, useId, useRef, useState } from "react";
import {
  FiCheck,
  FiClipboard,
  FiDatabase,
  FiFileText,
  FiGift,
  FiLayers,
  FiPlus,
  FiShield,
} from "react-icons/fi";
import FormButton from "../../../../common/components/Form/FormButton";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch.jsx";
import FormOffcanvas from "../../../../common/components/offcanvas/FormOffcanvas.jsx";
import Toast from "../../../../common/components/Popups/Toast";
import DynamicCalendar from "../../../../common/components/calendar/DynamicCalendar.jsx";
import "./Compliance.css";

const STORAGE_KEY = "radianthr.compliance.preview.v1";
const END_DATE = "2999-12-31";

const DEMO = {
  organizations: [
    {
      id: "trilliant",
      label: "Trilliant Software Pvt Ltd",
      entities: [
        { id: "pune", label: "Pune", state: "Maharashtra" },
        { id: "mumbai", label: "Mumbai", state: "Maharashtra" },
      ],
    },
  ],
  groups: [
    {
      id: "india",
      label: "India Payroll",
      heads: [
        { id: "basic", label: "Basic" },
        { id: "da", label: "Dearness Allowance" },
        { id: "hra", label: "House Rent Allowance" },
      ],
    },
    {
      id: "staff",
      label: "Staff",
      heads: [
        { id: "basic", label: "Basic" },
        { id: "special", label: "Special Allowance" },
      ],
    },
  ],
  calculations: [
    { id: "gross", label: "Gross Salary Based", formula: "Gross Salary" },
    {
      id: "half-gross",
      label: "Half Gross Salary Based",
      formula: "Gross Salary / 2",
    },
    {
      id: "conditional",
      label: "Conditional Allowance Based",
      formula: "Configured conditional allowance formula",
    },
  ],
};

const SCHEMES = [
  {
    id: "pf",
    title: "Provident Fund",
    Icon: FiDatabase,
    color: "blue",
    tabs: [
      ["code", "PF Code"],
      ["charges", "PF Admin Charges"],
      ["wages", "PF Wages"],
    ],
  },
  {
    id: "esic",
    title: "ESIC",
    Icon: FiShield,
    color: "purple",
    tabs: [
      ["code", "ESIC Code"],
      ["contribution", "ESIC Contribution"],
      ["exempted", "ESIC Exempted"],
    ],
  },
  { id: "pt", title: "Professional Tax", Icon: FiFileText, color: "peach",
    tabs: [["PTcode", "PT Code"], ["slabs", "PT Slabs"]],
   },
  { id: "lwf", title: "Labour Welfare Fund", Icon: FiLayers, color: "cyan" ,
    tabs: [["LWFcode", "LWF Code"], ["slabs", "LWF Slabs"]],
  },
  { id: "gratuity", title: "Gratuity", Icon: FiGift, color: "gold" },
];

const PF_CHARGES = [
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

const OPTIONAL_PF_CHARGES = new Set(["pfac21", "pfac22"]);
const PF_CHARGE_ROWS = [
  { columns: 2, names: ["employeeRate", "employerRate"] },
  { columns: 3, names: ["pfac1", "pfac2", "pfac10"] },
  { columns: 3, names: ["pfac21", "pfac22"] },
  { columns: 3, names: ["ageLimit", "pfLimit", "epsLimit"] },
  { columns: 3, names: ["edliLimit"] },
];

const ESIC_CONTRIBUTION = [
  ["employeeRate", "ESIC(Employee Share) % ", 100],
  ["employerRate", "ESIC(Employer Share) %", 100],
  ["limit", "ESIC Limit (Rs.)"],
  ["disabilityLimit", "ESIC Limit for Employees with Disabilities (Rs.)"],
];

const PT_TYPES = ["Monthly", "Quarterly", "Half Yearly"].map(
  (label) => ({ id: label, label }),
);

const PT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
].map((label) => ({ id: label, label }));

function getComplianceStates(data) {
  if (data.states) return data.states;
  const states = data.organizations.flatMap(({ entities }) =>
    entities.map(({ state }) => state).filter(Boolean),
  );
  return [...new Set(states)].map((label) => ({ id: label, label }));
}

function getPtSlabs(record) {
  if (Array.isArray(record?.slabs)) return record.slabs;
  if (!record?.stateId || record.lowerLimit == null) return [];

  // Previously saved records contain one slab with a single month.
  const { month, ...slab } = record;
  return [{ ...slab, months: slab.months ?? (month ? [month] : []) }];
}

function getPtSpecialMonths(slab) {
  const months = Array.isArray(slab.specialMonths)
    ? slab.specialMonths
    : [slab.specialMonth];
  return PT_MONTHS.map(({ id }) => id).filter((id) => months.includes(id));
}

function formatPtMonth(month) {
  const index = PT_MONTHS.findIndex(({ id }) => id === month);
  return index < 0 ? "—" : `${String(index + 1).padStart(2, "0")} - ${month}`;
}

function SelectField({ name, label, options, placeholder, value, onChange, disabled, wide, required = true }) {
  return (
    <div className={wide ? "cc-wide" : undefined}>
      <FormSelect
        label={label}
        name={name}
        options={options.map(({ id, label }) => ({ value: id, label }))}
        placeholder={placeholder}
        value={value ?? ""}
        onChange={({ target }) => {
          const selected = options.find(({ id }) => String(id) === String(target.value));
          onChange(selected?.id ?? "");
        }}
        required={required}
        disabled={disabled}
      />
    </div>
  );
}

function CodeForm({ scheme, organizations, draft, update }) {
  const entities =
    organizations.find(({ id }) => id === draft.organizationId)?.entities ?? [];
  const codeLabel = {
    pf: "Employer PF Code",
    esic: "Employer ESIC Code",
    pt: "Code",
    lwf: "LWF Code",
  }[scheme];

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
          label={codeLabel}
          name="companyCode"
          required
          value={draft.companyCode ?? ""}
          placeholder={`Enter ${codeLabel.toLowerCase()}`}
          onChange={({ target }) => update({ companyCode: target.value })}
        />
      </div>
    </div>
  );
}

function PtSlabForm({ states, draft, update, slabs, onAdd, error }) {
  const specialAmountToggleId = useId();
  const hasSpecialMonth = draft.hasSpecialMonth === true;

  function select(name, label, options, required = true) {
    return (
      <SelectField
        name={name}
        label={label}
        placeholder={`Select ${label.toLowerCase()}`}
        options={options}
        value={draft[name]}
        onChange={(value) => update({ [name]: value })}
        required={required}
      />
    );
  }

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
        {select("stateId", "State", states)}
        {input("remark", "PT Remark", { type: "text", required: false })}
        {select("ptType", "PT Type", PT_TYPES)}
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
            onChange={(checked) => update({
              hasSpecialMonth: checked,
              ...(checked ? {} : { specialMonths: [], specialAmount: "" }),
            })}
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
      <div className="cc-pt-table-scroll" role="region" aria-label="PT slab list" tabIndex={0}>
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
            {slabs.length ? slabs.map((slab, index) => (
              <tr key={index}>
                <td>{slab.lowerLimit}</td>
                <td>{slab.upperLimit}</td>
                <td>{slab.ptAmount}</td>
                <td>{getPtSpecialMonths(slab).map(formatPtMonth).join(", ") || "—"}</td>
                <td>{slab.specialAmount ?? "—"}</td>
                <td>{slab.months?.join(", ") || "—"}</td>
              </tr>
            )) : (
              <tr><td colSpan={6}>No slabs added yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LwfSlabForm({ states, draft, update }) {
  return (
    <div className="cc-fields">
      <SelectField
        name="stateId"
        label="State"
        placeholder="Select state"
        options={states}
        value={draft.stateId}
        onChange={(stateId) => update({ stateId })}
      />
      <FormInput
        name="contributionCycle"
        label="Contribution Cycle"
        type="text"
        placeholder="Enter contribution cycle"
        value={draft.contributionCycle ?? ""}
        onChange={({ target }) => update({ contributionCycle: target.value })}
        required
      />
    </div>
  );
}

function normalizePtSlab(values, states) {
  const state = states.find(({ id }) => id === values.stateId);
  if (!state) return "Select a state.";
  if (!PT_TYPES.some(({ id }) => id === values.ptType)) return "Select a PT type.";
  const months = PT_MONTHS.filter(({ id }) => values.months?.includes(id)).map(({ id }) => id);
  if (!months.length) return "Select at least one month.";

  const hasSpecialMonth = values.hasSpecialMonth === true;
  const numberFields = [
    ["lowerLimit", "Lower Limit"],
    ["upperLimit", "Upper Limit"],
    ["ptAmount", "PT Amount"],
  ];
  if (hasSpecialMonth) numberFields.push(["specialAmount", "Special Month Amount"]);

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

  // Remove fields that may still be present in previously saved PT slabs.
  delete values.ptRate;
  delete values.effectiveFrom;
  delete values.effectiveTo;
  delete values.specialEffectiveFrom;
  delete values.specialEffectiveTo;

  values.stateLabel = state.label;
  values.months = months;
  delete values.hasSpecialMonth;
  values.remark = values.remark?.trim() ?? "";
  return "";
}

function ContributionForm({ fields, rows, draft, update }) {
  function renderField([name, label, max, step = "any"]) {
    return (
      <FormInput key={name} label={label} name={name} type="number"
        required={!OPTIONAL_PF_CHARGES.has(name)}
        min="0" max={max} step={step} value={draft[name] ?? ""}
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
      {rows ? rows.map(({ columns, names }) => (
        <div
          key={names[0]}
          className="cc-wide"
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gap: "0.75rem",
          }}
        >
          {names.map((name) => renderField(fields.find(([key]) => key === name)))}
        </div>
      )) : fields.map(renderField)}
    </div>
  );
}

function HeadsForm({ exempted, data, draft, update, selectGroup }) {
  const group = data.groups.find(({ id }) => id === draft.groupId);
  const calculation = data.calculations.find(
    ({ id }) => id === draft.calculationId,
  );
  const heads = group?.heads ?? [];
  const selected = draft.headIds ?? [];

  return (
    <div className="cc-fields">
      <SelectField
        name="groupId"
        label={exempted ? "Group Name" : "Group"}
        placeholder="Select group"
        wide={!exempted}
        options={data.groups}
        value={draft.groupId}
        onChange={selectGroup}
      />
      {exempted && (
        <SelectField
          name="calculationId"
          label="ESIC Calculation"
          placeholder="Select calculation"
          options={data.calculations}
          value={draft.calculationId}
          onChange={(calculationId) => update({ calculationId })}
        />
      )}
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
                onChange={(event) =>
                  update({
                    headIds: event.target.checked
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
          readOnly={exempted}
          value={exempted ? (calculation?.formula ?? "") : (draft.formula ?? "")}
          placeholder={exempted
            ? "Select an ESIC calculation to load its formula"
            : "Enter PF wages formula"}
          onChange={exempted ? undefined : ({ target }) =>
            update({ formula: target.value })}
        />
      </div>
    </div>
  );
}

function summary(id, records) {
  const unset = "Not set";
  switch (id) {
    case "pf": {
      const rates = records["pf:charges"];
      return [
        ["Establishment Code", records["pf:code"]?.companyCode || unset],
        [
          "Contribution Rates",
          rates ? `${rates.employeeRate}% / ${rates.employerRate}%` : unset,
        ],
      ];
    }
    case "esic":
      return [
        ["Employer Code", records["esic:code"]?.companyCode || unset],
        [
          "Wage Ceiling",
          records["esic:contribution"]
            ? `₹${Number(records["esic:contribution"].limit).toLocaleString("en-IN")}`
            : unset,
        ],
      ];
    case "pt":
      return [
        ["State", records["pt:slabs"]?.stateLabel || unset],
        ["Tax Slabs", records["pt:slabs"] ? "Configured" : "Not configured"],
      ];
    case "lwf":
      return [
        ["State", records["lwf:slabs"]?.stateLabel || unset],
        ["Contribution Cycle", records["lwf:slabs"]?.contributionCycle || unset],
      ];
    default:
      return [
        ["Eligibility Rule", unset],
        ["Calculation Basis", unset],
      ];
  }
}

function readRecords(key) {
  try {
    const records = JSON.parse(localStorage.getItem(key) || "{}");
    return records && typeof records === "object" && !Array.isArray(records)
      ? records
      : {};
  } catch {
    return {};
  }
}

export default function Compliance({ data = DEMO, storageKey = STORAGE_KEY }) {
  const [saved, setSaved] = useState(() => readRecords(storageKey));
  const [groupId, setGroupId] = useState(data.groups[0]?.id || "");
  const [scheme, setScheme] = useState(null);
  const [tab, setTab] = useState("code");
  const [drafts, setDrafts] = useState({});
  const [toast, setToast] = useState(null);
  const dismissToast = useCallback(() => setToast(null), []);
  const [error, setError] = useState("");
  const formRef = useRef(null);
  const body = useRef(null);
  const opener = useRef(null);
  const tabId = useId();
  const records = saved[groupId] ?? {};
  const configured = SCHEMES.filter((item) =>
    item.tabs?.every(([key]) => records[`${item.id}:${key}`]),
  ).length;
  const next = SCHEMES.find((item) =>
    item.tabs?.some(([key]) => !records[`${item.id}:${key}`]),
  );
  const nextTab = next?.tabs.find(
    ([key]) => !records[`${next.id}:${key}`],
  )?.[0];
  const recordKey = scheme ? `${scheme.id}:${tab}` : "";
  const isPtSlabs = scheme?.id === "pt" && tab === "slabs";
  const ptSlabs = isPtSlabs ? drafts.slabs?.slabs ?? getPtSlabs(records[recordKey]) : [];
  const draft = isPtSlabs
    ? drafts.slabs?.entry ?? {}
    : drafts[tab] ?? records[recordKey] ?? {};
  const isCodeTab = ["code", "PTcode", "LWFcode"].includes(tab);
  const followingTab = scheme?.tabs[scheme.tabs.findIndex(([key]) => key === tab) + 1];

  function closeForm() {
    setScheme(null);
    const trigger = opener.current;
    requestAnimationFrame(() => trigger?.focus());
  }

  function openForm(item, event, selectedTab = item.tabs[0][0]) {
    opener.current = event.currentTarget;
    dismissToast();
    setError("");
    setDrafts({});
    setTab(selectedTab);
    setScheme(item);
  }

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

  function updatePtEntry(values) {
    setDrafts((previous) => ({
      ...previous,
      slabs: {
        ...previous.slabs,
        entry: { ...previous.slabs?.entry, ...values },
        pending: true,
      },
    }));
    setError("");
  }

  function addPtSlab() {
    const values = { ...draft };
    const slabError = normalizePtSlab(values, getComplianceStates(data));
    if (slabError) {
      setError(slabError);
      return;
    }

    setDrafts((previous) => ({
      ...previous,
      slabs: {
        slabs: [...ptSlabs, values],
        entry: {
          stateId: draft.stateId,
          remark: draft.remark,
          ptType: draft.ptType,
          months: values.months,
        },
        pending: false,
      },
    }));
    setError("");
  }

  function selectHeadsGroup(id) {
    const existing = saved[id]?.[recordKey];
    update({
      groupId: id,
      headIds: existing?.headIds ?? [],
      ...(tab === "exempted"
        ? { calculationId: existing?.calculationId ?? "" }
        : { formula: existing?.formula ?? "" }),
    });
  }

  function saveForm(event) {
    event.preventDefault();
    let values = { ...draft };

    if (isCodeTab) {
      const organization = data.organizations.find(
        ({ id }) => id === draft.organizationId,
      );
      if (
        !organization?.entities.some(({ id }) => id === draft.entityId) ||
        !draft.companyCode?.trim()
      ) {
        setError(
          "Select an organization and entity, and enter a company code.",
        );
        return;
      }
      values.companyCode = draft.companyCode.trim();
    }

    if (isPtSlabs) {
      if (drafts.slabs?.pending) {
        setError("Click Add to include the current slab before saving.");
        return;
      }
      if (!ptSlabs.length) {
        setError("Add at least one PT slab before saving.");
        return;
      }
      const stateLabel = [...new Set(ptSlabs.map((slab) => slab.stateLabel).filter(Boolean))].join(", ");
      values = { stateLabel, slabs: ptSlabs };
    }

    if (scheme.id === "lwf" && tab === "slabs") {
      const state = getComplianceStates(data).find(({ id }) => id === draft.stateId);
      const contributionCycle = draft.contributionCycle?.trim();
      if (!state || !contributionCycle) {
        setError("Select a state and enter a contribution cycle.");
        return;
      }
      values.stateLabel = state.label;
      values.contributionCycle = contributionCycle;
    }

    if (tab === "charges" || tab === "contribution") {
      values.toDate = END_DATE;
      const fields = tab === "charges" ? PF_CHARGES : ESIC_CONTRIBUTION;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.fromDate ?? "") || draft.fromDate > END_DATE) {
        setError("Enter a valid From Date on or before the To Date.");
        return;
      }
      for (const [name, label, max, step] of fields) {
        const raw = draft[name];
        const number = Number(raw);
        const isBlank = String(raw ?? "").trim() === "";
        if (isBlank && OPTIONAL_PF_CHARGES.has(name)) {
          delete values[name];
          continue;
        }
        if (isBlank || !Number.isFinite(number) || number < 0 ||
            (max !== undefined && number > max) || (step === "1" && !Number.isInteger(number))) {
          setError(`Enter a valid value for ${label}.`);
          return;
        }
        values[name] = number;
      }
    }

    let targetGroup = groupId;
    if (tab === "wages" || tab === "exempted") {
      const selectedGroup = data.groups.find(({ id }) => id === draft.groupId);
      values.headIds = (draft.headIds ?? []).filter((id) =>
        selectedGroup?.heads.some((head) => head.id === id),
      );
      if (!values.headIds.length) {
        setError("Select at least one pay head for the group.");
        return;
      }
      if (tab === "exempted") {
        delete values.organizationId;
        delete values.entityId;
        const calculation = data.calculations.find(
          ({ id }) => id === draft.calculationId,
        );
        if (!calculation) {
          setError("Select an ESIC calculation.");
          return;
        }
        values.formula = calculation.formula;
      } else {
        values.formula = draft.formula?.trim() ?? "";
      }
      targetGroup = draft.groupId;
    }

    const current = readRecords(storageKey);
    const updated = {
      ...current,
      [targetGroup]: { ...current[targetGroup], [recordKey]: values },
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
    } catch {
      setToast({
        type: "error",
        message: "Could not save to this browser. Check that local storage is available.",
      });
      return;
    }
    setSaved(updated);
    setGroupId(targetGroup);
    setToast({
      type: "success",
      message: `${scheme.tabs.find(([key]) => key === tab)[1]} saved in this browser.`,
    });
    if (followingTab) {
      changeTab(followingTab[0]);
    } else {
      closeForm();
    }
  }

  function handleTabKey(event, index) {
    const last = scheme.tabs.length - 1;
    const positions = {
      ArrowLeft: (index + last) % (last + 1),
      ArrowRight: (index + 1) % (last + 1),
      Home: 0,
      End: last,
    };
    const position = positions[event.key];
    if (position === undefined) return;
    event.preventDefault();
    changeTab(scheme.tabs[position][0]);
    event.currentTarget.parentElement.children[position].focus();
  }

  return (
    <section className="cc">
      <div className="cc-page">
        <section className="cc-card cc-overview">
          <span className="cc-flag" role="img" aria-label="India flag">
            <span aria-hidden="true" />
          </span>
          <div>
            <h2>India Compliance Overview</h2>
            <p>Review statutory payroll setup for the selected group.</p>
          </div>
          <dl>
            <div>
              <dt>Country</dt>
              <dd>India</dd>
            </div>
            <div>
              <dt>Payroll Group</dt>
              <dd>
                {data.groups.find(({ id }) => id === groupId)?.label ||
                  "Select group"}
              </dd>
            </div>
            <div>
              <dt>Configured Schemes</dt>
              <dd>{groupId ? `${configured} of ${SCHEMES.length}` : "—"}</dd>
            </div>
          </dl>
          <span className="cc-illustration" aria-hidden="true">
            <FiFileText className="cc-illustration-page" />
            <span className="cc-illustration-check">
              <FiCheck />
            </span>
          </span>
        </section>

        <section className="cc-actions">
          <h2>Quick Actions</h2>
          <div className="cc-grid">
            {SCHEMES.map((item) => (
              <article className="cc-card cc-scheme" key={item.id}>
                <div className="d-flex gap-2 align-items-center">
                <span className={`cc-icon cc-${item.color}`}>
                  <item.Icon aria-hidden="true" />
                </span>
                <h3 className="text-wrap">{item.title}</h3>
                </div>
                <dl>
                  {summary(item.id, records).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
                <button
                  type="button"
                  className="cc-button"
                  disabled={!item.tabs || !groupId}
                  title={!item.tabs ? "Form unavailable" : undefined}
                  onClick={(event) => openForm(item, event)}
                >
                  <>
                    Open Form <span aria-hidden="true">→</span>
                  </>
                </button>
              </article>
            ))}
          </div>
        </section>

        <div className="cc-bottom">
          <section className="cc-card cc-panel">
            <h2>Setup Progress</h2>
            <div className="cc-progress">
              <span
                className="cc-ring"
                style={{
                  "--cc-progress": `${(configured / SCHEMES.length) * 100}%`,
                }}
              >
                <span>
                  {groupId ? `${configured} of ${SCHEMES.length}` : "—"}
                </span>
              </span>
              <p>
                {groupId
                  ? `${SCHEMES.length - configured} pending setup`
                  : "Select a payroll group"}
              </p>
            </div>
          </section>
          <section className="cc-card cc-panel">
            <h2>Next Step</h2>
            <div className="cc-next">
              <span className="cc-icon cc-purple">
                <FiClipboard aria-hidden="true" />
              </span>
              <div>
                <h3>
                  {!groupId
                    ? "Select a payroll group"
                    : next
                      ? `Set up ${next.title}`
                      : "PF, ESIC, PT and LWF setup complete"}
                </h3>
                {groupId && next && (
                  <>
                    <p>
                      {next.id === "pf" && nextTab === "code"
                        ? "Add the establishment code and contribution settings for this payroll group."
                        : `${next.tabs.find(([key]) => key === nextTab)[1]} is pending for this payroll group.`}
                    </p>
                    <button
                      type="button"
                      className="cc-button"
                      onClick={(event) => openForm(next, event, nextTab)}
                    >
                      {{ pf: "Open PF Form →", esic: "Open ESIC Form →", pt: "Open PT Form →", lwf: "Open LWF Form →" }[next.id]}
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {scheme && (
        <FormOffcanvas
          show={Boolean(scheme)}
          onClose={closeForm}
          title={{
            pf: "Provident Fund (PF)",
            esic: "Employees’ State Insurance (ESIC)",
            pt: "Professional Tax (PT)",
            lwf: "Labour Welfare Fund (LWF)",
          }[scheme.id]}
          width="min(820px, 100vw)"
          footer={
            <div className="cc-shared-footer">
              <FormButton type="button" variant="secondary" onClick={closeForm}>Cancel</FormButton>
              <FormButton type="button" variant="primary" onClick={() => formRef.current?.requestSubmit()}>
                {followingTab ? "Save and Next" : "Save"}
              </FormButton>
            </div>
          }
        >
          <form ref={formRef} className={isPtSlabs ? "cc-shared-form cc-pt-form" : "cc-shared-form"} noValidate={isPtSlabs} onSubmit={saveForm}>
            <div
              className="cc-tabs"
              role="tablist"
              aria-label="Configuration forms"
            >
              {scheme.tabs.map(([key, label], index) => (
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
              {/* <h3>{scheme.tabs.find(([key]) => key === tab)[1]}</h3> */}
              {isCodeTab && (
                <CodeForm
                  scheme={scheme.id}
                  organizations={data.organizations}
                  draft={draft}
                  update={update}
                />
              )}
              {isPtSlabs && (
                <PtSlabForm
                  states={getComplianceStates(data)}
                  draft={draft}
                  update={updatePtEntry}
                  slabs={ptSlabs}
                  onAdd={addPtSlab}
                  error={error}
                />
              )}
              {scheme.id === "lwf" && tab === "slabs" && (
                <LwfSlabForm states={getComplianceStates(data)} draft={draft} update={update} />
              )}
              {tab === "charges" && (
                <ContributionForm
                  fields={PF_CHARGES}
                  rows={PF_CHARGE_ROWS}
                  draft={draft}
                  update={update}
                />
              )}
              {tab === "contribution" && (
                <ContributionForm
                  fields={ESIC_CONTRIBUTION}
                  draft={draft}
                  update={update}
                />
              )}
              {(tab === "wages" || tab === "exempted") && (
                <HeadsForm
                  exempted={tab === "exempted"}
                  data={data}
                  draft={draft}
                  update={update}
                  selectGroup={selectHeadsGroup}
                />
              )}
              {!isPtSlabs && error && (
                <p role="alert" className="cc-error">
                  {error}
                </p>
              )}
            </div>
          </form>
        </FormOffcanvas>
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={dismissToast} />
      )}
    </section>
  );
}


