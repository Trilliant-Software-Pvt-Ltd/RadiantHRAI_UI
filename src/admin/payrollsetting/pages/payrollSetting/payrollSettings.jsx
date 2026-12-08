import { useCallback, useRef, useState } from "react";
import {
  FiArrowRight,
  FiCalendar,
  FiCreditCard,
  FiFileText,
  FiLayers,
  FiRepeat,
  FiSave,
  FiSettings,
  FiShield,
  FiSliders,
  FiTrash2,
  FiZap,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormOffcanvas from "../../../../common/components/offcanvas/FormOffcanvas.jsx";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch";
import ConfirmPopup from "../../../../common/components/Popups/Alert.jsx";
import Toast from "../../../../common/components/Popups/Toast";
import "./payrollSetting.css";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const CALCULATION_TYPES = ["Fixed", "Formula"];
const DEFAULT_ORGANIZATIONS = [{ id: "Radiant Group", name: "Radiant Group" }];
const DEFAULT_ENTITIES = [
  {
    id: "Radiant India",
    name: "Radiant India",
    organizationId: "Radiant Group",
  },
];

const GROUP_SETTING_KEYS = [
  "financial",
  "cycle",
  "rows",
  "tax",
  "taxTables",
  "rules",
];

function groupSettingsFrom(settings) {
  return Object.fromEntries(
    GROUP_SETTING_KEYS.map((key) => [key, settings[key]]),
  );
}

function calculationType(row) {
  return row.calculation ?? (row.formula?.trim() ? "Formula" : "Fixed");
}

const PANELS = {
  configure: "Configure Payroll Groups",
  financial: "Edit Financial Year",
  cycle: "Edit Payroll Cycle",
  heads: "Dynamic Pay Head",
  allHeads: "Manage Pay Heads",
  deductions: "Deduction and Benefit",
  variables: "Variable Heads",
  mapping: "Variable Head Mapping",
  tax: "Configure Tax",
  slabs: "Tax Slab Form",
  statutory: "Configure Rules",
  rules: "Edit Payroll Rules",
};

const ROW_SECTIONS = {
  headsA: {
    title: "Part A · Earnings",
    prefix: "ErnPayRate_",
    limit: "T",
    fixed: [
      ["ErnPayRate_Basic", "Basic"],
      ["ErnPayRate_DA", "DA"],
      ["ErnPayRate_HRA", "HRA"],
    ],
  },
  headsB: {
    title: "Part B · Deductions & Benefits",
    prefix: "DedPayRate_",
    limit: "G",
    fixed: [
      ["Bonus", "Bonus"],
      ["Gratuity", "Gratuity"],
      ["Income Tax", "Income Tax"],
    ],
  },
  mappingA: {
    title: "Part A · Variable Earnings",
    prefix: "M_",
    limit: "J",
    fixed: ["Leave Encashment", "Incentive", "Arrears"].map((head) => [
      head,
      "",
    ]),
  },
  mappingB: {
    title: "Part B · Variable Deductions",
    prefix: "D_",
    limit: "J",
    fixed: ["Medical", "Fine Penalty", "Damages", "TDS", "Loan", "Canteen"].map(
      (head) => [head, ""],
    ),
  },
};

function newSettings() {
  return {
    financial: {
      basis: "Apr–Mar",
      from: "2026-04-01",
      to: "2027-03-31",
      taxYear: "2026–27",
      assessmentYear: "2027–28",
    },
    cycle: {
      frequency: "Twice Monthly",
      monthlyType: "Calendar Month",
      startDay: "26",
      endDay: "25",
      from: "",
      to: "",
      cutoff: "Friday",
      processing: "Monday",
      holidays: false,
      fixedDays: "15",
      adjustedDays: "5",
    },
    rows: Object.fromEntries(
      Object.entries(ROW_SECTIONS).map(([key, config]) => [
        key,
        config.fixed.map(([head, details]) => ({
          head,
          details,
          fixed: true,
          selected: head === "ErnPayRate_Basic",
          calculation: "Fixed",
          formula: "",
          ...(key === "headsA" ? { type: payHeadType({ head }) } : {}),
        })),
      ]),
    ),
    tax: { regime: "New Regime", assessmentYear: "2027–28" },
    taxTables: {},
    rules: {
      paymentMode: "Bank Transfer",
      rounding: "2 Decimal Places",
      language: "English",
    },
  };
}

function Select({ options, ...props }) {
  return (
    <FormSelect
      {...props}
      options={options.map((value) => ({ value, label: value }))}
    />
  );
}

function createFields({ section, change, errors = {} }) {
  const handleChange = ({ target }) => change(target.name, target.value);
  const field = (key, label) => ({
    label,
    name: key,
    value: section[key] ?? "",
    error: errors[key],
    onChange: handleChange,
  });

  return {
    select: (key, label, options) => (
      <Select {...field(key, label)} options={options} required />
    ),
    input: (key, label, type = "text") => (
      <FormInput {...field(key, label)} type={type} required />
    ),
    date: (key, label) => <FormDate {...field(key, label)} required />,
  };
}

function configureDraft() {
  return { organizationId: "", entityId: "", names: [""] };
}

function groupNameKey(name) {
  return name.trim().toLowerCase();
}

function PayrollGroupFields({
  value,
  change,
  organizations,
  entities,
  errors,
}) {
  const entityOptions = entities.filter(
    (entity) => String(entity.organizationId) === value.organizationId,
  );

  return (
    <>
      <div className="rps-grid">
        <FormSelect
          label="Organization"
          name="organizationId"
          required
          value={value.organizationId}
          error={errors.organizationId}
          options={organizations.map((item) => ({
            value: String(item.id),
            label: item.name,
          }))}
          onChange={(event) =>
            change({
              ...value,
              organizationId: event.target.value,
              entityId: "",
            })
          }
        />
        <FormSelect
          label="Entity"
          name="entityId"
          required
          disabled={!value.organizationId}
          value={value.entityId}
          error={errors.entityId}
          options={entityOptions.map((item) => ({
            value: String(item.id),
            label: item.name,
          }))}
          onChange={(event) =>
            change({ ...value, entityId: event.target.value })
          }
        />
      </div>
      {value.names.map((name, index) => (
        <div className="rps-group-row" key={index}>
          <FormInput
            label={
              value.names.length > 1 ? `Group Name ${index + 1}` : "Group Name"
            }
            name={`groupName-${index}`}
            value={name}
            required
            error={errors[`groupName-${index}`]}
            onChange={(event) =>
              change({
                ...value,
                names: value.names.map((entry, position) =>
                  position === index ? event.target.value : entry,
                ),
              })
            }
          />
          {value.names.length > 1 && (
            <button
              className="rps-group-remove"
              type="button"
              aria-label={`Remove Group Name ${index + 1}`}
              onClick={() =>
                change({
                  ...value,
                  names: value.names.filter(
                    (_, position) => position !== index,
                  ),
                })
              }
            >
              <FiTrash2 aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
      <FormButton
        type="button"
        variant="secondary"
        onClick={() => change({ ...value, names: [...value.names, ""] })}
      >
        + Add Group
      </FormButton>
    </>
  );
}

function CycleFields({ cycle, change, errors }) {
  const fields = createFields({ section: cycle, change, errors });
  const days = Array.from({ length: 31 }, (_, index) => String(index + 1));

  return (
    <>
      {fields.select("frequency", "Payroll Frequency", [
        "Monthly",
        "Weekly",
        "Fixed",
        "Twice Monthly",
      ])}
      {cycle.frequency === "Monthly" && (
        <>
          {fields.select("monthlyType", "Cycle Type", [
            "Calendar Month",
            "Fixed Period",
            "Custom Cycle",
          ])}
          {cycle.monthlyType === "Calendar Month" && (
            <p className="rps-note">1st through the last day of the month</p>
          )}
          {cycle.monthlyType === "Fixed Period" && (
            <div className="rps-grid">
              {fields.select("startDay", "Start Day", days)}
              {fields.select("endDay", "End Day", days)}
            </div>
          )}
          {cycle.monthlyType === "Custom Cycle" && (
            <div className="rps-grid">
              {fields.date("from", "From Date")}
              {fields.date("to", "To Date")}
            </div>
          )}
        </>
      )}
      {cycle.frequency === "Weekly" && (
        <>
          <div className="rps-grid">
            {fields.select("cutoff", "Cut-off Day", WEEKDAYS)}
            {fields.select("processing", "Processing Day", WEEKDAYS)}
          </div>
          <div className="rps-actions">
            <span>Include Holidays in Cycle</span>
            <FormToggleSwitch
              label="Include Holidays in Cycle"
              checked={cycle.holidays}
              onChange={(checked) => change("holidays", checked)}
            />
          </div>
        </>
      )}
      {cycle.frequency === "Fixed" && (
        <div className="rps-grid">
          {fields.input("fixedDays", "Fixed Days", "number")}
          {fields.input("adjustedDays", "Adjusted Days", "number")}
        </div>
      )}
      {cycle.frequency === "Twice Monthly" && (
        <div className="rps-grid">
          <p className="rps-note">
            <strong>First period</strong>
            <br />
            1st–15th
          </p>
          <p className="rps-note">
            <strong>Second period</strong>
            <br />
            16th–last day of the month
          </p>
        </div>
      )}
    </>
  );
}

function payHeadType(row) {
  return row.type ?? (row.head === "ErnPayRate_HRA" ? "Allowance" : "Earning");
}

function HeadTable({ section, rows, onChange, onAdd, onRemove, errors }) {
  const { title, limit } = ROW_SECTIONS[section];
  const mapping = section === "mappingA" || section === "mappingB";
  const addedRows = rows.filter((row) => !row.fixed);
  const lastAddedRow = addedRows.at(-1);
  const maximum = limit.charCodeAt(0) - 64;

  return (
    <section className="rps-table-card" aria-label={title}>
      <h3>{title}</h3>
      <div className="rps-table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Select</th>
              {mapping && <th scope="col">Head</th>}
              <th scope="col">Details</th>
              {!mapping && (
                <>
                  <th scope="col">Type</th>
                  <th scope="col">Formula</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const fieldName = `${section}-${row.head}`;
              return (
                <tr key={row.head}>
                  <td>
                    <FormCheckbox
                      label={
                        <span className="rps-sr">
                          Select {row.details || row.head}
                        </span>
                      }
                      name={`${fieldName}-selected`}
                      checked={Boolean(row.selected)}
                      onChange={(event) =>
                        onChange(row.head, "selected", event.target.checked)
                      }
                    />
                  </td>
                  {mapping && <th scope="row">{row.head}</th>}
                  <td>
                    {mapping || !row.fixed ? (
                      <FormInput
                        label={
                          <span className="rps-sr">Details for {row.head}</span>
                        }
                        name={`${fieldName}-details`}
                        value={row.details}
                        error={errors[`${fieldName}-details`]}
                        onChange={(event) =>
                          onChange(row.head, "details", event.target.value)
                        }
                      />
                    ) : (
                      row.details || row.head
                    )}
                  </td>
                  {!mapping && (
                    <>
                      <td>
                        <Select
                          label={
                            <span className="rps-sr">Type for {row.head}</span>
                          }
                          name={`${fieldName}-calculation`}
                          options={CALCULATION_TYPES}
                          value={calculationType(row)}
                          error={errors[`${fieldName}-calculation`]}
                          onChange={(event) =>
                            onChange(
                              row.head,
                              "calculation",
                              event.target.value,
                            )
                          }
                        />
                      </td>
                      <td>
                        <FormInput
                          label={
                            <span className="rps-sr">
                              Formula for {row.head}
                            </span>
                          }
                          name={`${fieldName}-formula`}
                          value={row.formula ?? ""}
                          error={errors[`${fieldName}-formula`]}
                          onChange={(event) =>
                            onChange(row.head, "formula", event.target.value)
                          }
                        />
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="rps-table-footer">
        <span>
          {addedRows.length} of {maximum} additional rows · A–{limit}
        </span>
        <div className="rps-actions">
          <FormButton
            type="button"
            variant="secondary"
            disabled={addedRows.length >= maximum}
            onClick={onAdd}
          >
            Add Row
          </FormButton>
          <FormButton
            type="button"
            variant="secondary"
            disabled={!lastAddedRow}
            onClick={() => onRemove(lastAddedRow)}
          >
            Remove Row
          </FormButton>
        </div>
      </div>
    </section>
  );
}

function OverviewIllustration() {
  return (
    <div className="rps-art" aria-hidden="true">
      <div className="rps-art-slip">
        <span>₹</span>
        <i />
        <i />
        <i />
      </div>
      <div className="rps-art-calendar">
        <FiCalendar />
      </div>
      <div className="rps-art-check">✓</div>
    </div>
  );
}

function IndiaFlag(props) {
  return (
    <svg
      {...props}
      className="rps-india-flag"
      viewBox="0 0 30 20"
      aria-hidden="true"
    >
      <rect width="30" height="20" fill="#fff" />
      <path fill="#ff9933" d="M0 0h30v6.67H0z" />
      <path fill="#138808" d="M0 13.33h30V20H0z" />
      <circle
        cx="15"
        cy="10"
        r="2.7"
        fill="none"
        stroke="#000080"
        strokeWidth=".45"
      />
      {Array.from({ length: 24 }, (_, index) => (
        <path
          key={index}
          d="M15 10v-2.5"
          stroke="#000080"
          strokeWidth=".12"
          transform={`rotate(${index * 15} 15 10)`}
        />
      ))}
    </svg>
  );
}

function SummaryFields({ items }) {
  return (
    <dl className="rps-summary-fields">
      {items.map(([label, value, Icon]) => (
        <div key={label}>
          <dt>
            {Icon && <Icon className="rps-metric-icon" aria-hidden="true" />}
            {label}
          </dt>
          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function PayrollPreview({ columns, records, emptyMessage }) {
  if (!records.length) return <p className="rps-note">{emptyMessage}</p>;

  return (
    <div className="rps-preview-scroll">
      <table className="rps-preview-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map(({ id, head, details, extra = [], formula }) => (
            <tr key={id ?? head}>
              <th scope="row">{head}</th>
              <td>{details || "—"}</td>
              {formula !== undefined && <td>{formula || "—"}</td>}
              {extra.map(({ key, value }) => (
                <td key={key}>{value || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function variableHeadRecords(rows) {
  return [
    ...rows.mappingA
      .filter((row) => row.selected)
      .map((row) => ({ row, category: "Earning" })),
    ...rows.mappingB
      .filter((row) => row.selected)
      .map((row) => ({ row, category: "Deduction" })),
  ].map(({ row, category }) => ({
    id: `${category}:${row.head}`,
    head: row.head,
    details: category,
    formula: row.details || row.formula || "",
  }));
}

function DashboardCard({ title, description, icon: Icon, children, action }) {
  return (
    <article className="rps-card">
      <header className="rps-card-heading">
        <Icon aria-hidden="true" />
        <div className="rps-card-heading-copy">
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        {action}
      </header>
      <div className="rps-card-body">{children}</div>
    </article>
  );
}

function dateLabel(date) {
  if (!date) return "—";
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
}

const taxKey = ({ regime, assessmentYear }) =>
  JSON.stringify([regime, assessmentYear]);
const blankTaxTable = { slabs: [], rules: [] };

function validatePanel(panel, draft) {
  const errors = {};
  function requireFields(values, labels) {
    for (const [key, label] of Object.entries(labels)) {
      if (!String(values[key] ?? "").trim())
        errors[key] = `${label} is required.`;
    }
  }

  function validateDates({ from, to }) {
    requireFields({ from, to }, { from: "From Date", to: "To Date" });
    if (from && to && from > to)
      errors.to = "To Date must be on or after From Date.";
  }

  if (panel === "financial") {
    requireFields(draft.financial, {
      basis: "Year Basis",
      taxYear: "Tax Year",
      assessmentYear: "Assessment Year",
    });
    validateDates(draft.financial);
  }

  if (panel === "cycle") {
    const cycle = draft.cycle;
    requireFields(cycle, { frequency: "Payroll Frequency" });
    if (cycle.frequency === "Monthly") {
      requireFields(cycle, { monthlyType: "Cycle Type" });
      if (cycle.monthlyType === "Custom Cycle") validateDates(cycle);
      if (cycle.monthlyType === "Fixed Period")
        requireFields(cycle, { startDay: "Start Day", endDay: "End Day" });
    }
    if (cycle.frequency === "Weekly")
      requireFields(cycle, {
        cutoff: "Cut-off Day",
        processing: "Processing Day",
      });
    if (cycle.frequency === "Fixed") {
      if (
        !/^\d+$/.test(cycle.fixedDays) ||
        !Number.isSafeInteger(Number(cycle.fixedDays)) ||
        Number(cycle.fixedDays) < 1
      ) {
        errors.fixedDays = "Enter a positive whole number.";
      }
      if (
        !/^\d+$/.test(cycle.adjustedDays) ||
        !Number.isSafeInteger(Number(cycle.adjustedDays))
      ) {
        errors.adjustedDays = "Enter zero or a positive whole number.";
      }
    }
  }

  const payHeadSections = {
    heads: ["headsA"],
    deductions: ["headsB"],
    allHeads: ["headsA", "headsB"],
  };
  for (const section of payHeadSections[panel] ?? []) {
    for (const row of draft.rows[section]) {
      if (!row.selected) continue;
      const field = `${section}-${row.head}`;
      if (!row.fixed && !row.details?.trim())
        errors[`${field}-details`] = "Enter pay head details.";
      if (!CALCULATION_TYPES.includes(calculationType(row))) {
        errors[`${field}-calculation`] = "Select Fixed or Formula.";
      }
      if (calculationType(row) === "Formula" && !row.formula?.trim()) {
        errors[`${field}-formula`] = "Enter the formula.";
      }
    }
  }
  if (panel === "rules") {
    requireFields(draft.rules, {
      paymentMode: "Payment Mode",
      rounding: "Rounding Rule",
      language: "Payslip Language",
    });
  }
  if (["tax", "slabs", "statutory"].includes(panel)) {
    requireFields(draft.tax, {
      regime: "Tax Regime",
      assessmentYear: "Assessment Year",
    });
  }

  const table = draft.taxTables[taxKey(draft.tax)] ?? blankTaxTable;
  if (panel === "slabs") {
    for (const { id, from, to, rate } of table.slabs) {
      if (
        !String(from).trim() ||
        !Number.isFinite(Number(from)) ||
        Number(from) < 0
      ) {
        errors[`slabs-${id}-from`] = "Enter an amount of zero or more.";
      }
      if (
        to !== "" &&
        (!Number.isFinite(Number(to)) || Number(to) < Number(from))
      ) {
        errors[`slabs-${id}-to`] = "Enter an amount at least as large as From.";
      }
      if (
        !String(rate).trim() ||
        !Number.isFinite(Number(rate)) ||
        Number(rate) < 0 ||
        Number(rate) > 100
      ) {
        errors[`slabs-${id}-rate`] = "Enter a rate from 0 to 100.";
      }
    }
  }
  if (panel === "statutory") {
    for (const rule of table.rules) {
      if (!rule.name.trim())
        errors[`rules-${rule.id}-name`] = "Enter a rule name.";
    }
  }

  return errors;
}

export default function PayrollSettings({
  initialSettings,
  onSave,
  organizations = DEFAULT_ORGANIZATIONS,
  entities = DEFAULT_ENTITIES,
}) {
  const [saved, setSaved] = useState(() => initialSettings ?? newSettings());
  const [settings, setSettings] = useState(saved);
  const [draft, setDraft] = useState(null);
  const [groupId, setGroupId] = useState("");
  const [configuration, setConfiguration] = useState(configureDraft);
  const [panel, setPanel] = useState("");
  const [headPart, setHeadPart] = useState("headsA");
  const [taxParent, setTaxParent] = useState(null);
  const [remove, setRemove] = useState(null);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const toastId = useRef(0);
  const closeToast = useCallback(() => setToast(null), []);

  function showToast(message, type = "info") {
    toastId.current += 1;
    setToast({ id: toastId.current, message, type });
  }

  const groups = settings.groups ?? [];
  const activeGroup = groups.find((group) => group.id === groupId);

  function selectGroup(id) {
    const group = groups.find((item) => item.id === id);
    setGroupId(group?.id ?? "");
    setDraft(group ? structuredClone(group.settings) : null);
    setHeadPart("headsA");
    setErrors({});
  }

  function open(nextPanel) {
    selectGroup("");
    setConfiguration(configureDraft());
    setTaxParent(null);
    setPanel(nextPanel);
  }

  function close() {
    if (remove) return;
    if (taxParent) {
      setDraft(taxParent);
      setTaxParent(null);
      setPanel("tax");
    } else if (panel === "mapping") {
      selectGroup(groupId);
      setPanel("variables");
    } else {
      setPanel("");
      selectGroup("");
    }
    setErrors({});
  }

  function applyConfiguration() {
    const { organizationId, entityId, names } = configuration;
    const organization = organizations.find(
      (item) => String(item.id) === organizationId,
    );
    const entity = entities.find(
      (item) =>
        String(item.id) === entityId &&
        String(item.organizationId) === organizationId,
    );
    const nextErrors = {};
    if (!organization) nextErrors.organizationId = "Select an organization.";
    if (!entity) nextErrors.entityId = "Select an entity.";

    const usedNames = new Set(
      groups
        .filter(
          (group) =>
            group.organizationId === organizationId &&
            group.entityId === entityId,
        )
        .map((group) => groupNameKey(group.name)),
    );

    names.forEach((name, index) => {
      const key = groupNameKey(name);
      if (!key) nextErrors[`groupName-${index}`] = "Enter a group name.";
      else if (usedNames.has(key))
        nextErrors[`groupName-${index}`] =
          "This group name is already used for the entity.";
      usedNames.add(key);
    });

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    const newGroups = names.map((name, index) => ({
      id: crypto.randomUUID(),
      name: name.trim(),
      organizationId,
      entityId,
      organizationName: organization.name,
      entityName: entity.name,
      settings:
        !groups.length && index === 0
          ? structuredClone(groupSettingsFrom(settings))
          : newSettings(),
    }));
    setSettings({ ...settings, groups: [...groups, ...newGroups] });
    close();
    showToast("Groups added. Select Save Changes to save them.", "info");
  }

  function apply(event) {
    event.preventDefault();
    if (remove || panel === "variables") return;
    if (panel === "configure") {
      applyConfiguration();
      return;
    }
    if (!activeGroup || !draft) return;

    const nextErrors = validatePanel(panel, draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      if (panel === "allHeads") {
        setHeadPart(
          Object.keys(nextErrors).some((key) => key.startsWith("headsA-"))
            ? "headsA"
            : "headsB",
        );
      }
      showToast("Correct the highlighted fields before applying.", "warning");
      return;
    }

    if (taxParent) {
      setTaxParent(null);
      setPanel("tax");
      showToast("Changes applied to the tax draft.", "info");
      return;
    }

    setSettings({
      ...settings,
      groups: groups.map((group) =>
        group.id === groupId ? { ...group, settings: draft } : group,
      ),
      overviewGroupId: groupId,
    });
    showToast("Changes applied. Select Save Changes to save them.", "info");
    if (panel === "mapping") {
      setPanel("variables");
    } else {
      close();
    }
  }

  function change(section, key, value) {
    setDraft((previous) => ({
      ...previous,
      [section]: { ...previous[section], [key]: value },
    }));
  }

  function changeRows(section, update) {
    setDraft((previous) => ({
      ...previous,
      rows: { ...previous.rows, [section]: update(previous.rows[section]) },
    }));
  }

  function addHead(section) {
    const { prefix, limit } = ROW_SECTIONS[section];
    changeRows(section, (rows) => {
      const heads = new Set(rows.map((row) => row.head));
      const letters = Array.from(
        { length: limit.charCodeAt(0) - 64 },
        (_, index) => String.fromCharCode(65 + index),
      );
      const letter = letters.find(
        (candidate) => !heads.has(prefix + candidate),
      );
      if (!letter) return rows;
      const head = prefix + letter;
      const nextRow = {
        head,
        details: "",
        calculation: "Fixed",
        formula: "",
        selected: false,
        fixed: false,
      };
      if (section === "headsA") nextRow.type = "Earning";
      const next = [...rows, nextRow];
      return next.sort(
        (a, b) =>
          Number(b.fixed) - Number(a.fixed) ||
          (a.fixed ? 0 : a.head.localeCompare(b.head)),
      );
    });
  }

  function changeTaxRows(kind, update) {
    setDraft((previous) => {
      const key = taxKey(previous.tax);
      const table = previous.taxTables[key] ?? blankTaxTable;
      return {
        ...previous,
        taxTables: {
          ...previous.taxTables,
          [key]: { ...table, [kind]: update(table[kind]) },
        },
      };
    });
  }

  function confirmRemove() {
    const { section, id } = remove;
    if (section in ROW_SECTIONS)
      changeRows(section, (rows) => rows.filter((row) => row.head !== id));
    else changeTaxRows(section, (rows) => rows.filter((row) => row.id !== id));
    setRemove(null);
    showToast("Row removed from the draft.", "info");
  }

  async function save(event) {
    event.preventDefault();
    if (typeof onSave !== "function" || saveLock.current || !dirty || panel)
      return;
    saveLock.current = true;
    setSaving(true);

    try {
      const snapshot = structuredClone(settings);
      // onSave maps snapshot.groups to the API contract.
      // Each group holds its own payroll settings and organization/entity IDs.
      await onSave(snapshot);
      setSaved(snapshot);
      showToast("Payroll settings saved.", "success");
    } catch (requestError) {
      showToast(
        requestError?.message || "Unable to save payroll settings.",
        "error",
      );
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  function showTaxChild(nextPanel) {
    setTaxParent(draft);
    setErrors({});
    setPanel(nextPanel);
  }

  const dirty = JSON.stringify(settings) !== JSON.stringify(saved);
  const actions = [
    ["Update Tax Slabs", "slabs", FiFileText],
    ["Configure Rules", "statutory", FiShield],
    ["Manage Pay Heads", "allHeads", FiLayers],
    ["Variable Heads", "variables", FiSliders],
  ];
  function renderHeadTable(section) {
    function updateHead(head, key, value) {
      changeRows(section, (rows) =>
        rows.map((row) => (row.head === head ? { ...row, [key]: value } : row)),
      );
    }

    return (
      <HeadTable
        errors={errors}
        section={section}
        rows={draft.rows[section]}
        onChange={updateHead}
        onAdd={() => addHead(section)}
        onRemove={(row) => setRemove({ section, id: row.head, name: row.head })}
      />
    );
  }

  function renderTaxEditor() {
    const fields = createFields({
      section: draft.tax,
      errors,
      change: (key, value) => change("tax", key, value),
    });
    const kind = panel === "slabs" ? "slabs" : "rules";
    const isSlab = kind === "slabs";
    const rows = (draft.taxTables[taxKey(draft.tax)] ?? blankTaxTable)[kind];
    const inputs = isSlab
      ? [
          ["from", "From (₹)", "number"],
          ["to", "To (₹), optional", "number"],
          ["rate", "Rate (%)", "number"],
        ]
      : [
          ["name", "Rule Name", "text"],
          ["description", "Description", "text"],
          ["effectiveFrom", "Effective From", "date"],
        ];
    return (
      <>
        <div className="rps-grid">
          {fields.select("regime", "Tax Regime", ["Old Regime", "New Regime"])}
          <FormInput
            label="Assessment Year"
            name="assessmentYear"
            required
            error={errors.assessmentYear}
            value={draft.tax.assessmentYear}
            onChange={(event) =>
              change("tax", "assessmentYear", event.target.value)
            }
          />
        </div>
        {panel === "tax" ? (
          <div className="rps-actions">
            <FormButton
              type="button"
              variant="secondary"
              onClick={() => showTaxChild("slabs")}
            >
              Tax Slab Form
            </FormButton>
            <FormButton
              type="button"
              variant="secondary"
              onClick={() => showTaxChild("statutory")}
            >
              Configure Rules
            </FormButton>
          </div>
        ) : (
          <>
            {rows.length === 0 && (
              <p className="rps-note">
                {isSlab ? "No tax slabs added yet." : "No rules added yet."}
              </p>
            )}
            {rows.map((row, index) => (
              <div className="rps-edit-row" key={row.id}>
                <div className="rps-grid">
                  {inputs.map(([key, label, type]) => {
                    const Input = type === "date" ? FormDate : FormInput;
                    return (
                      <Input
                        key={key}
                        label={label}
                        name={`${row.id}-${key}`}
                        type={type}
                        value={row[key]}
                        required={isSlab ? key !== "to" : key === "name"}
                        error={errors[`${kind}-${row.id}-${key}`]}
                        step={type === "number" ? "any" : undefined}
                        onChange={(event) =>
                          changeTaxRows(kind, (previous) =>
                            previous.map((entry) =>
                              entry.id === row.id
                                ? { ...entry, [key]: event.target.value }
                                : entry,
                            ),
                          )
                        }
                      />
                    );
                  })}
                </div>
                <button
                  className="rps-remove"
                  type="button"
                  onClick={() =>
                    setRemove({
                      section: kind,
                      id: row.id,
                      name: `${isSlab ? "Slab" : "Rule"} ${index + 1}`,
                    })
                  }
                >
                  Remove {isSlab ? "Slab" : "Rule"}
                </button>
              </div>
            ))}
            <FormButton
              type="button"
              variant="secondary"
              onClick={() => {
                const row = Object.fromEntries(
                  inputs.map(([key]) => [key, ""]),
                );
                changeTaxRows(kind, (previous) => {
                  const id =
                    previous.reduce(
                      (max, entry) => Math.max(max, entry.id),
                      0,
                    ) + 1;
                  return [...previous, { ...row, id }];
                });
              }}
            >
              + Add {isSlab ? "Slab" : "Rule"}
            </FormButton>
          </>
        )}
      </>
    );
  }

  function renderPanel() {
    switch (panel) {
      case "financial": {
        const fields = createFields({
          section: draft.financial,
          errors,
          change: (key, value) => change("financial", key, value),
        });
        return (
          <div className="rps-grid">
            {fields.select("basis", "Year Basis", ["Apr–Mar", "Jan–Dec"])}
            {fields.date("from", "From Date")}
            {fields.date("to", "To Date")}
            {fields.input("taxYear", "Tax Year")}
            {fields.input("assessmentYear", "Assessment Year")}
          </div>
        );
      }
      case "cycle":
        return (
          <CycleFields
            cycle={draft.cycle}
            errors={errors}
            change={(key, value) => change("cycle", key, value)}
          />
        );
      case "heads":
      case "deductions":
      case "allHeads":
        return (
          <>
            {panel === "allHeads" && (
              <div
                className="rps-segment"
                role="group"
                aria-label="Pay head parts"
              >
                <button
                  type="button"
                  aria-pressed={headPart === "headsA"}
                  onClick={() => setHeadPart("headsA")}
                >
                  Part A
                </button>
                <button
                  type="button"
                  aria-pressed={headPart === "headsB"}
                  onClick={() => setHeadPart("headsB")}
                >
                  Part B
                </button>
              </div>
            )}
            {renderHeadTable(
              panel === "allHeads"
                ? headPart
                : panel === "heads"
                  ? "headsA"
                  : "headsB",
            )}
          </>
        );
      case "variables":
        return (
          <>
            <div className="rps-actions">
              <FormButton
                type="button"
                onClick={() => {
                  setErrors({});
                  setPanel("mapping");
                }}
              >
                Add
              </FormButton>
            </div>
            <PayrollPreview
              columns={["Pay Head", "Category", "Formula"]}
              records={variableHeadRecords(draft.rows)}
              emptyMessage="No variable heads selected. Choose Add to configure them."
            />
          </>
        );
      case "mapping":
        return (
          <>
            <div className="rps-grid rps-mapping-grid">
              {renderHeadTable("mappingA")}
              {renderHeadTable("mappingB")}
            </div>
          </>
        );
      case "tax":
      case "slabs":
      case "statutory":
        return renderTaxEditor();
      case "rules": {
        const fields = createFields({
          section: draft.rules,
          errors,
          change: (key, value) => change("rules", key, value),
        });
        return (
          <div className="rps-grid">
            {fields.select("paymentMode", "Payment Mode", [
              "Bank Transfer",
              "Cheque",
              "Cash",
            ])}
            {fields.select("rounding", "Rounding Rule", [
              "2 Decimal Places",
              "Nearest Rupee",
            ])}
            {fields.select("language", "Payslip Language", [
              "English",
              "Hindi",
            ])}
          </div>
        );
      }
      default:
        return null;
    }
  }

  const overviewGroup =
    groups.find((group) => group.id === settings.overviewGroupId) ?? groups[0];
  const overview = overviewGroup?.settings ?? settings;
  const { financial, cycle, rows, tax, rules } = overview;
  const taxTable = overview.taxTables[taxKey(tax)] ?? blankTaxTable;
  const payHeadPreview = rows.headsA.slice(0, 4).map((row) => ({
    ...row,
    formula: row.formula ?? "",
    extra: [{ key: "type", value: calculationType(row) }],
  }));

  const dashboardAction = (label, target) => (
    <FormButton
      type="button"
      variant="secondary"
      disabled={saving}
      onClick={() => open(target)}
    >
      {label}
      <FiArrowRight aria-hidden="true" />
    </FormButton>
  );

  return (
    <div className="rps-page">
      <header className="rps-page-heading">
        <h1>Payroll Settings</h1>
        <p>Manage payroll cycles, pay heads, and tax rules for India.</p>
      </header>

      <section className="rps-dashboard" aria-label="Payroll configuration">
        <DashboardCard
          title="India Payroll Overview"
          description="Review the payroll frequency, tax regime, and currency."
          icon={IndiaFlag}
          action={dashboardAction("Configure", "configure")}
        >
          <div className="rps-overview">
            <SummaryFields
              items={[
                ["Payroll Frequency", cycle.frequency, FiRepeat],
                ["Tax Regime", tax.regime, FiShield],
                ["Currency", "INR (₹)", FiCreditCard],
              ]}
            />
            <OverviewIllustration />
          </div>
        </DashboardCard>

        <DashboardCard
          title="Quick Actions"
          description="Open frequently used payroll tools."
          icon={FiZap}
        >
          <div className="rps-quick-grid">
            {actions.map(([label, target, Icon]) => (
              <button
                key={target}
                type="button"
                disabled={saving}
                onClick={() => open(target)}
              >
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Financial Year"
          description="Set the financial year dates and tax periods."
          icon={FiCalendar}
          action={dashboardAction("Edit Financial Year", "financial")}
        >
          <SummaryFields
            items={[
              ["From Date", dateLabel(financial.from)],
              ["To Date", dateLabel(financial.to)],
              ["Tax Year", financial.taxYear],
              ["Assessment Year", financial.assessmentYear],
            ]}
          />
        </DashboardCard>

        <DashboardCard
          title="Payroll Cycle"
          description="Set the pay frequency and schedule for each payroll group."
          icon={FiRepeat}
          action={dashboardAction("Edit Cycle", "cycle")}
        >
          <SummaryFields
            items={[
              ["Payroll Frequency", cycle.frequency],
              ["Group Name", overviewGroup?.name ?? cycle.group],
              ...(cycle.frequency === "Monthly"
                ? [["Cycle Type", cycle.monthlyType]]
                : []),
              ...(cycle.frequency === "Twice Monthly"
                ? [["Periods", "1st–15th and 16th–month end"]]
                : []),
            ]}
          />
        </DashboardCard>

        <DashboardCard
          title="Dynamic Pay Head"
          description="Configure Part A earnings, allowances, and formulas."
          icon={FiLayers}
          action={dashboardAction("Manage Pay Heads", "heads")}
        >
          {overviewGroup && (
            <p className="rps-card-caption">{overviewGroup.name}</p>
          )}
          <PayrollPreview
            columns={["Head", "Details", "Formula", "Type"]}
            records={payHeadPreview}
          />
        </DashboardCard>

        <DashboardCard
          title="Deduction and Benefit"
          description="Manage Part B deductions and benefits."
          icon={FiSliders}
          action={dashboardAction("Manage Deductions", "deductions")}
        >
          <PayrollPreview
            columns={["Head", "Details"]}
            records={rows.headsB.map(({ head, details }) => ({
              head,
              details,
            }))}
          />
        </DashboardCard>

        <DashboardCard
          title="Tax & Compliance Rules"
          description="Set the tax regime and assessment year, and manage slabs and rules."
          icon={FiShield}
          action={dashboardAction("Configure Tax", "tax")}
        >
          <SummaryFields
            items={[
              ["Tax Regime", tax.regime],
              ["Assessment Year", tax.assessmentYear],
            ]}
          />
          <div className="rps-tax-preview">
            <FiFileText aria-hidden="true" />
            <div>
              <strong>Tax Slabs & Rules</strong>
              <p>
                {taxTable.slabs.length} slabs · {taxTable.rules.length} rules
              </p>
            </div>
            {dashboardAction("View Slabs", "slabs")}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Payroll Rules & Settings"
          description="Choose how employees are paid and how payslips are formatted."
          icon={FiSettings}
          action={dashboardAction("Edit Rules", "rules")}
        >
          <SummaryFields
            items={[
              ["Payment Mode", rules.paymentMode],
              ["Rounding Rule", rules.rounding],
              ["Payslip Language", rules.language],
            ]}
          />
        </DashboardCard>
      </section>

      <form className="rps-savebar" onSubmit={save}>
        <FormButton
          type="submit"
          disabled={
            typeof onSave !== "function" || !dirty || saving || Boolean(panel)
          }
        >
          <FiSave aria-hidden="true" /> {saving ? "Saving…" : "Save Changes"}
        </FormButton>
      </form>

      {panel && (
        <FormOffcanvas
          show
          title={PANELS[panel]}
          onClose={close}
          width="min(100vw, 620px)"
        >
          <form className="rps-panel" onSubmit={apply} noValidate>
            {panel === "configure" ? (
              <PayrollGroupFields
                value={configuration}
                errors={errors}
                organizations={organizations}
                entities={entities}
                change={(value) => {
                  setConfiguration(value);
                  setErrors({});
                }}
              />
            ) : (
              <>
                <FormSelect
                  label="Group"
                  name="payrollGroupId"
                  required
                  value={groupId}
                  disabled={Boolean(taxParent) || panel === "mapping"}
                  options={groups.map((group) => ({
                    value: group.id,
                    label: `${group.name} · ${group.organizationName} / ${group.entityName}`,
                  }))}
                  onChange={(event) => selectGroup(event.target.value)}
                />
                {draft && renderPanel()}
              </>
            )}
            {Object.keys(errors).length > 0 && (
              <p className="rps-error">
                Correct the highlighted fields before applying.
              </p>
            )}
            {(panel === "configure" || draft) && (
              <footer className="rps-panel-footer">
                <FormButton type="button" variant="secondary" onClick={close}>
                  {panel === "variables"
                    ? "Close"
                    : taxParent || panel === "mapping"
                      ? "Back"
                      : "Cancel"}
                </FormButton>
                {panel !== "variables" && (
                  <FormButton type="submit">Apply</FormButton>
                )}
              </footer>
            )}
          </form>
        </FormOffcanvas>
      )}

      <ConfirmPopup
        isOpen={Boolean(remove)}
        title="Remove row?"
        message="Remove this row from your draft?"
        itemName={remove?.name}
        confirmText="Remove"
        onConfirm={confirmRemove}
        onCancel={() => setRemove(null)}
      />
      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={closeToast}
        />
      )}
    </div>
  );
}
