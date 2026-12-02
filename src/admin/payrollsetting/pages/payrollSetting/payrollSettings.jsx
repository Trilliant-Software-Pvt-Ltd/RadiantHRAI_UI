import { useCallback, useRef, useState } from "react";
import {
  FiArrowRight, FiCalendar, FiFileText, FiLayers,
  FiRepeat, FiSave, FiSettings, FiShield, FiSliders, FiZap,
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

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const PANELS = {
  financial: "Edit Financial Year",
  cycle: "Edit Payroll Cycle",
  heads: "Manage Pay Heads",
  mapping: "Variable Head Mapping",
  tax: "Configure Tax",
  slabs: "Tax Slab Form",
  statutory: "Configure Rules",
  rules: "Edit Payroll Rules",
  report: "View Compliance Report",
};

const ROW_SECTIONS = {
  headsA: { title: "Part A · Earnings", prefix: "ErnPayRate_", limit: "T",
    fixed: [["ErnPayRate_Basic", "Basic"], ["ErnPayRate_DA", "DA"], ["ErnPayRate_HRA", "HRA"]] },
  headsB: { title: "Part B · Deductions & Benefits", prefix: "DedPayRate_", limit: "G",
    fixed: [["Bonus", "Bonus"], ["Gratuity", "Gratuity"], ["Income Tax", "Income Tax"]] },
  mappingA: { title: "Part A · Variable Earnings", prefix: "M_", limit: "J",
    fixed: ["Leave Encashment", "Incentive", "Arrears"].map(head => [head, ""]) },
  mappingB: { title: "Part B · Variable Deductions", prefix: "D_", limit: "J",
    fixed: ["Medical", "Fine Penalty", "Damages", "TDS", "Loan", "Canteen"].map(head => [head, ""]) },
};

function newSettings() {
  return {
    financial: {
      basis: "Apr–Mar", from: "2026-04-01", to: "2027-03-31",
      taxYear: "2026–27", assessmentYear: "2027–28",
    },
    cycle: {
      organization: "Radiant Group", entity: "Radiant India", group: "All Employees",
      frequency: "Twice Monthly", monthlyType: "Calendar Month", startDay: "26",
      endDay: "25", from: "", to: "", cutoff: "Friday", processing: "Monday",
      holidays: false, fixedDays: "15", adjustedDays: "5",
    },
    headScope: { organization: "Radiant Group", entity: "Radiant India", group: "All Employees" },
    mappingScope: { organization: "Radiant Group" },
    rows: Object.fromEntries(Object.entries(ROW_SECTIONS).map(([key, config]) => [
      key, config.fixed.map(([head, details]) => ({
        head, details, fixed: true, selected: head === "ErnPayRate_Basic", calculation: "Fixed", formula: "",
      })),
    ])),
    tax: { regime: "New Regime", assessmentYear: "2027–28" },
    taxTables: {},
    rules: { paymentMode: "Bank Transfer", rounding: "2 Decimal Places", language: "English" },
  };
}

function Select({ options, ...props }) {
  return <FormSelect {...props} options={options.map(value => ({ value, label: value }))} />;
}

function createFields({ section, change, errors = {} }) {
  const handleChange = ({ target }) => change(target.name, target.value);
  const field = (key, label) => ({
    label, name: key, value: section[key] ?? "", error: errors[key], onChange: handleChange,
  });

  return {
    select: (key, label, options) => <Select {...field(key, label)} options={options} required />,
    input: (key, label, type = "text") => <FormInput {...field(key, label)} type={type} required />,
    date: (key, label) => <FormDate {...field(key, label)} required />,
  };
}

function ScopeFields({ value, onChange, organizationOnly = false, errors }) {
  const fields = createFields({ section: value, change: onChange, errors });
  return (
    <div className="rps-grid">
      {fields.select("organization", "Organization", ["Radiant Group"])}
      {!organizationOnly && <>
        {fields.select("entity", "Entity", ["Radiant India"])}
        {fields.select("group", "Group Name", ["All Employees", "Corporate Payroll"])}
      </>}
    </div>
  );
}

function CycleFields({ cycle, change, errors }) {
  const fields = createFields({ section: cycle, change, errors });
  const days = Array.from({ length: 31 }, (_, index) => String(index + 1));

  return (
    <>
      <ScopeFields value={cycle} onChange={change} errors={errors} />
      {fields.select("frequency", "Payroll Frequency", ["Monthly", "Weekly", "Fixed", "Twice Monthly"])}
      {cycle.frequency === "Monthly" && <>
        {fields.select("monthlyType", "Cycle Type", ["Calendar Month", "Fixed Period", "Custom Cycle"])}
        {cycle.monthlyType === "Calendar Month" && <p className="rps-note">1st through the last day of the month</p>}
        {cycle.monthlyType === "Fixed Period" && <div className="rps-grid">
          {fields.select("startDay", "Start Day", days)}
          {fields.select("endDay", "End Day", days)}
        </div>}
        {cycle.monthlyType === "Custom Cycle" && <div className="rps-grid">
          {fields.date("from", "From Date")}
          {fields.date("to", "To Date")}
        </div>}
      </>}
      {cycle.frequency === "Weekly" && <>
        <div className="rps-grid">
          {fields.select("cutoff", "Cut-off Day", WEEKDAYS)}
          {fields.select("processing", "Processing Day", WEEKDAYS)}
        </div>
        <div className="rps-actions">
          <span>Include Holidays in Cycle</span>
          <FormToggleSwitch label="Include Holidays in Cycle" checked={cycle.holidays}
            onChange={checked => change("holidays", checked)} />
        </div>
      </>}
      {cycle.frequency === "Fixed" && <div className="rps-grid">
        {fields.input("fixedDays", "Fixed Days", "number")}
        {fields.input("adjustedDays", "Adjusted Days", "number")}
      </div>}
      {cycle.frequency === "Twice Monthly" && <div className="rps-grid">
        <p className="rps-note"><strong>First period</strong><br />1st–15th</p>
        <p className="rps-note"><strong>Second period</strong><br />16th–last day of the month</p>
      </div>}
    </>
  );
}

function HeadTable({ section, rows, onChange, onAdd, onRemove, errors }) {
  const config = ROW_SECTIONS[section];
  const hasFormula = section === "headsA";
  const count = rows.filter(row => !row.fixed).length;
  const maximum = config.limit.charCodeAt(0) - 64;

  return (
    <section className="rps-table-card" aria-label={config.title}>
      <h3>{config.title}</h3>
      <div className="rps-table-scroll">
        <table>
          <thead><tr>
            <th scope="col">Select</th><th scope="col">Head</th><th scope="col">Details</th>
            {hasFormula && <><th scope="col">Calculation Type</th><th scope="col">Formula</th></>}
            <th scope="col">Action</th>
          </tr></thead>
          <tbody>{rows.map(row => (
            <tr key={row.head}>
              <td><FormCheckbox label={<span className="rps-sr">Select {row.head}</span>}
                name={`${section}-${row.head}-selected`} checked={row.selected}
                disabled={row.head === "ErnPayRate_Basic"}
                onChange={event => onChange(row.head, "selected", event.target.checked)} /></td>
              <th scope="row">{row.head}</th>
              <td><FormInput name={`${section}-${row.head}-details`} aria-label={`Details for ${row.head}`}
                label={<span className="rps-sr">Details for {row.head}</span>} value={row.details} onChange={event => onChange(row.head, "details", event.target.value)} /></td>
              {hasFormula && <>
                <td><Select label={<span className="rps-sr">Calculation type for {row.head}</span>}
                  name={`${section}-${row.head}-calculation`} options={["Fixed", "Formula"]} value={row.calculation}
                  onChange={event => onChange(row.head, "calculation", event.target.value)} /></td>
                <td><FormInput name={`${section}-${row.head}-formula`} aria-label={`Formula for ${row.head}`}
                  label={<span className="rps-sr">Formula for {row.head}</span>} value={row.formula} error={errors[`${section}-${row.head}-formula`]}
                  required={row.selected && row.calculation === "Formula"} disabled={row.calculation !== "Formula"}
                  onChange={event => onChange(row.head, "formula", event.target.value)} /></td>
              </>}
              <td>{!row.fixed && <button className="rps-remove" type="button" onClick={() => onRemove(row)}>
                Remove<span className="rps-sr"> {row.head}</span>
              </button>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className="rps-table-footer">
        <span>{count} of {maximum} additional rows · A–{config.limit}</span>
        <FormButton type="button" variant="secondary" disabled={count >= maximum} onClick={onAdd}>+ Add Row</FormButton>
      </div>
    </section>
  );
}

function OverviewIllustration() {
  return (
    <div className="rps-art" aria-hidden="true">
      <div className="rps-art-slip">
        <span>₹</span><i /><i /><i />
      </div>
      <div className="rps-art-calendar"><FiCalendar /></div>
      <div className="rps-art-check">✓</div>
    </div>
  );
}

function SummaryFields({ items }) {
  return (
    <dl className="rps-summary-fields">
      {items.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>
      ))}
    </dl>
  );
}

function HeadPreview({ rows, categoryLabel }) {
  return (
    <div className="rps-preview-scroll">
      <table className="rps-preview-table">
        <thead><tr><th scope="col">Head</th><th scope="col">Part</th><th scope="col">{categoryLabel}</th></tr></thead>
        <tbody>
          {rows.map(([row, part, detail]) => (
            <tr key={part + row.head}>
              <th scope="row">{row.details?.trim() || row.head}</th>
              <td><span className="rps-part-chip" data-part={part}>Part {part}</span></td>
              <td>{detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DashboardCard({ title, icon: Icon, children, action }) {
  return (
    <article className="rps-card">
      <header className="rps-card-heading">
        <Icon aria-hidden="true" />
        <h2>{title}</h2>
        {action}
      </header>
      <div className="rps-card-body">{children}</div>
    </article>
  );
}

function dateLabel(date) {
  if (!date) return "—";
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

const taxKey = ({ regime, assessmentYear }) => JSON.stringify([regime, assessmentYear]);
const blankTaxTable = { slabs: [], rules: [] };

function validatePanel(panel, draft) {
  const errors = {};
  function requireFields(values, labels) {
    for (const [key, label] of Object.entries(labels)) {
      if (!String(values[key] ?? "").trim()) errors[key] = `${label} is required.`;
    }
  }

  function validateDates({ from, to }) {
    requireFields({ from, to }, { from: "From Date", to: "To Date" });
    if (from && to && from > to) errors.to = "To Date must be on or after From Date.";
  }

  const scopeLabels = { organization: "Organization", entity: "Entity", group: "Group Name" };

  if (panel === "financial") {
    requireFields(draft.financial, { basis: "Year Basis", taxYear: "Tax Year", assessmentYear: "Assessment Year" });
    validateDates(draft.financial);
  }

  if (panel === "cycle") {
    const cycle = draft.cycle;
    requireFields(cycle, { ...scopeLabels, frequency: "Payroll Frequency" });
    if (cycle.frequency === "Monthly") {
      requireFields(cycle, { monthlyType: "Cycle Type" });
      if (cycle.monthlyType === "Custom Cycle") validateDates(cycle);
      if (cycle.monthlyType === "Fixed Period") requireFields(cycle, { startDay: "Start Day", endDay: "End Day" });
    }
    if (cycle.frequency === "Weekly") requireFields(cycle, { cutoff: "Cut-off Day", processing: "Processing Day" });
    if (cycle.frequency === "Fixed") {
      if (!/^\d+$/.test(cycle.fixedDays) || !Number.isSafeInteger(Number(cycle.fixedDays)) || Number(cycle.fixedDays) < 1) {
        errors.fixedDays = "Enter a positive whole number.";
      }
      if (!/^\d+$/.test(cycle.adjustedDays) || !Number.isSafeInteger(Number(cycle.adjustedDays))) {
        errors.adjustedDays = "Enter zero or a positive whole number.";
      }
    }
  }

  if (panel === "heads") {
    requireFields(draft.headScope, scopeLabels);
    for (const row of draft.rows.headsA) {
      if (row.selected && row.calculation === "Formula" && !row.formula.trim()) {
        errors[`headsA-${row.head}-formula`] = "Enter a formula.";
      }
    }
  }
  if (panel === "mapping") requireFields(draft.mappingScope, { organization: "Organization" });
  if (panel === "rules") {
    requireFields(draft.rules, { paymentMode: "Payment Mode", rounding: "Rounding Rule", language: "Payslip Language" });
  }
  if (["tax", "slabs", "statutory"].includes(panel)) {
    requireFields(draft.tax, { regime: "Tax Regime", assessmentYear: "Assessment Year" });
  }

  const table = draft.taxTables[taxKey(draft.tax)] ?? blankTaxTable;
  if (panel === "slabs") {
    for (const { id, from, to, rate } of table.slabs) {
      if (!String(from).trim() || !Number.isFinite(Number(from)) || Number(from) < 0) {
        errors[`slabs-${id}-from`] = "Enter an amount of zero or more.";
      }
      if (to !== "" && (!Number.isFinite(Number(to)) || Number(to) < Number(from))) {
        errors[`slabs-${id}-to`] = "Enter an amount at least as large as From.";
      }
      if (!String(rate).trim() || !Number.isFinite(Number(rate)) || Number(rate) < 0 || Number(rate) > 100) {
        errors[`slabs-${id}-rate`] = "Enter a rate from 0 to 100.";
      }
    }
  }
  if (panel === "statutory") {
    for (const rule of table.rules) {
      if (!rule.name.trim()) errors[`rules-${rule.id}-name`] = "Enter a rule name.";
    }
  }

  return errors;
}

export default function PayrollSettings({ initialSettings, onSave, renderComplianceReport }) {
  const [saved, setSaved] = useState(() => initialSettings ?? newSettings());
  const [settings, setSettings] = useState(saved);
  const [draft, setDraft] = useState(null);
  const [panel, setPanel] = useState("");
  const [part, setPart] = useState("A");
  const [taxParent, setTaxParent] = useState(null);
  const [remove, setRemove] = useState(null);
  const [period, setPeriod] = useState("");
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

  function open(nextPanel) {
    setDraft(structuredClone(settings));
    setErrors({});
    setTaxParent(null);
    setPart("A");
    setPeriod("");
    setPanel(nextPanel);
  }

  function close() {
    if (remove) return;
    if (taxParent) {
      setDraft(taxParent);
      setTaxParent(null);
      setPanel("tax");
    } else {
      setPanel("");
      setDraft(null);
    }
    setErrors({});
  }

  function apply(event) {
    event.preventDefault();
    if (remove || panel === "report") return;
    const nextErrors = validatePanel(panel, draft);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      showToast("Correct the highlighted fields before applying.", "warning");
      if (panel === "heads" && Object.keys(nextErrors).some(key => key.startsWith("headsA-"))) setPart("A");
      return;
    }

    if (taxParent) {
      setTaxParent(null);
      setPanel("tax");
      showToast("Changes applied to the tax draft.", "info");
      return;
    }

    setSettings(draft);
    showToast("Changes applied. Select Save Changes to save them.", "info");
    setPanel("");
    setDraft(null);
  }

  function change(section, key, value) {
    setDraft(previous => ({ ...previous, [section]: { ...previous[section], [key]: value } }));
  }

  function changeRows(section, update) {
    setDraft(previous => ({
      ...previous, rows: { ...previous.rows, [section]: update(previous.rows[section]) },
    }));
  }

  function addHead(section) {
    const { prefix, limit } = ROW_SECTIONS[section];
    changeRows(section, rows => {
      const heads = new Set(rows.map(row => row.head));
      const letters = Array.from({ length: limit.charCodeAt(0) - 64 }, (_, index) => String.fromCharCode(65 + index));
      const letter = letters.find(candidate => !heads.has(prefix + candidate));
      if (!letter) return rows;
      const head = prefix + letter;
      const next = [...rows, { head, details: "", calculation: "Fixed", formula: "", selected: false, fixed: false }];
      return next.sort((a, b) => Number(b.fixed) - Number(a.fixed) || (a.fixed ? 0 : a.head.localeCompare(b.head)));
    });
  }

  function changeTaxRows(kind, update) {
    setDraft(previous => {
      const key = taxKey(previous.tax);
      const table = previous.taxTables[key] ?? blankTaxTable;
      return { ...previous, taxTables: { ...previous.taxTables, [key]: { ...table, [kind]: update(table[kind]) } } };
    });
  }

  function confirmRemove() {
    const { section, id } = remove;
    if (section in ROW_SECTIONS) changeRows(section, rows => rows.filter(row => row.head !== id));
    else changeTaxRows(section, rows => rows.filter(row => row.id !== id));
    setRemove(null);
    showToast("Row removed from the draft.", "info");
  }

  async function save(event) {
    event.preventDefault();
    if (typeof onSave !== "function" || saveLock.current || !dirty || panel) return;
    saveLock.current = true;
    setSaving(true);

    try {
      const snapshot = structuredClone(settings);
      // onSave maps this form snapshot to the API contract. Inactive cycle fields
      // remain in the draft so users can switch frequency without losing input.
      await onSave(snapshot);
      setSaved(snapshot);
      showToast("Payroll settings saved.", "success");
    } catch (requestError) {
      showToast(requestError?.message || "Unable to save payroll settings.", "error");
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
    ["Update Tax Slabs", "slabs", FiFileText], ["Configure Rules", "statutory", FiShield],
    ["Manage Pay Heads", "heads", FiLayers], ["View Compliance Report", "report", FiFileText],
  ];
  const section = (panel === "mapping" ? "mapping" : "heads") + part;

  function renderTaxEditor() {
    const fields = createFields({ section: draft.tax, errors, change: (key, value) => change("tax", key, value) });
    const kind = panel === "slabs" ? "slabs" : "rules";
    const isSlab = kind === "slabs";
    const rows = (draft.taxTables[taxKey(draft.tax)] ?? blankTaxTable)[kind];
    const inputs = isSlab
      ? [["from", "From (₹)", "number"], ["to", "To (₹), optional", "number"], ["rate", "Rate (%)", "number"]]
      : [["name", "Rule Name", "text"], ["description", "Description", "text"], ["effectiveFrom", "Effective From", "date"]];
    return (
      <>
        <div className="rps-grid">
          {fields.select("regime", "Tax Regime", ["Old Regime", "New Regime"])}
          <FormInput label="Assessment Year" name="assessmentYear" required error={errors.assessmentYear} value={draft.tax.assessmentYear}
            onChange={event => change("tax", "assessmentYear", event.target.value)} />
        </div>
        {panel === "tax" ? <div className="rps-actions">
          <FormButton type="button" variant="secondary" onClick={() => showTaxChild("slabs")}>Tax Slab Form</FormButton>
          <FormButton type="button" variant="secondary" onClick={() => showTaxChild("statutory")}>Configure Rules</FormButton>
        </div> : <>
          {rows.length === 0 && <p className="rps-note">{isSlab ? "No tax slabs added yet." : "No rules added yet."}</p>}
          {rows.map((row, index) => <div className="rps-edit-row" key={row.id}>
            <div className="rps-grid">
              {inputs.map(([key, label, type]) => {
                const Input = type === "date" ? FormDate : FormInput;
                return <Input key={key} label={label} name={`${row.id}-${key}`} type={type}
                  value={row[key]} required={isSlab ? key !== "to" : key === "name"}
                  error={errors[`${kind}-${row.id}-${key}`]} step={type === "number" ? "any" : undefined}
                  onChange={event => changeTaxRows(kind, previous => previous.map(entry =>
                    entry.id === row.id ? { ...entry, [key]: event.target.value } : entry))} />;
              })}
            </div>
            <button className="rps-remove" type="button"
              onClick={() => setRemove({ section: kind, id: row.id, name: `${isSlab ? "Slab" : "Rule"} ${index + 1}` })}>
              Remove {isSlab ? "Slab" : "Rule"}
            </button>
          </div>)}
          <FormButton type="button" variant="secondary" onClick={() => {
            const row = Object.fromEntries(inputs.map(([key]) => [key, ""]));
            changeTaxRows(kind, previous => {
              const id = previous.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
              return [...previous, { ...row, id }];
            });
          }}>+ Add {isSlab ? "Slab" : "Rule"}</FormButton>
        </>}
      </>
    );
  }

  function renderPanel() {
    switch (panel) {
      case "financial": {
        const fields = createFields({ section: draft.financial, errors, change: (key, value) => change("financial", key, value) });
        return <div className="rps-grid">
          {fields.select("basis", "Year Basis", ["Apr–Mar", "Jan–Dec"])}
          {fields.date("from", "From Date")}{fields.date("to", "To Date")}
          {fields.input("taxYear", "Tax Year")}{fields.input("assessmentYear", "Assessment Year")}
        </div>;
      }
      case "cycle":
        return <CycleFields cycle={draft.cycle} errors={errors} change={(key, value) => change("cycle", key, value)} />;
      case "heads":
      case "mapping": {
        const scope = panel === "heads" ? "headScope" : "mappingScope";
        return <>
          <ScopeFields value={draft[scope]} errors={errors} organizationOnly={panel === "mapping"}
            onChange={(key, value) => change(scope, key, value)} />
          <div className="rps-segment" aria-label="Pay head parts">
            {["A", "B"].map(value => <button key={value} type="button" aria-pressed={part === value}
              onClick={() => setPart(value)}>Part {value}</button>)}
          </div>
          <HeadTable errors={errors} section={section} rows={draft.rows[section]}
            onChange={(head, key, value) => changeRows(section, rows => rows.map(row =>
              row.head === head ? { ...row, [key]: value } : row))}
            onAdd={() => addHead(section)}
            onRemove={row => setRemove({ section, id: row.head, name: row.head })} />
        </>;
      }
      case "tax":
      case "slabs":
      case "statutory":
        return renderTaxEditor();
      case "rules": {
        const fields = createFields({ section: draft.rules, errors, change: (key, value) => change("rules", key, value) });
        return <div className="rps-grid">
          {fields.select("paymentMode", "Payment Mode", ["Bank Transfer", "Cheque", "Cash"])}
          {fields.select("rounding", "Rounding Rule", ["2 Decimal Places", "Nearest Rupee"])}
          {fields.select("language", "Payslip Language", ["English", "Hindi"])}
        </div>;
      }
      case "report":
        return <>
          <FormInput type="month" label="Report Period" name="period" value={period}
            onChange={event => setPeriod(event.target.value)} />
          {!period && <p className="rps-note">Select a period to view the report.</p>}
          {period && (renderComplianceReport
            ? renderComplianceReport(period)
            : <p className="rps-note">The compliance report data source is unavailable in this preview.</p>)}
        </>;
      default:
        return null;
    }
  }

  const { financial, cycle, headScope, rows, tax, rules } = settings;
  const taxTable = settings.taxTables[taxKey(tax)] ?? blankTaxTable;
  const payHeadPreview = [
    ...rows.headsA.slice(0, 2).map(row => [row, "A", row.calculation]),
    ...rows.headsB.slice(0, 2).map(row => [row, "B", "Deduction / Benefit"]),
  ];
  const mappingPreview = [
    ...rows.mappingA.slice(0, 2).map(row => [row, "A", row.selected ? "Selected" : "Unselected"]),
    ...rows.mappingB.slice(0, 2).map(row => [row, "B", row.selected ? "Selected" : "Unselected"]),
  ];

  const dashboardAction = (label, target) => (
    <FormButton type="button" variant="secondary" disabled={saving} onClick={() => open(target)}>
      {label}<FiArrowRight aria-hidden="true" />
    </FormButton>
  );

  return (
    <div className="rps-page">
      <header className="rps-page-heading">
        <h1>Payroll Settings</h1>
        <p>Manage payroll cycles, pay heads, and tax rules for India.</p>
      </header>

      <section className="rps-dashboard" aria-label="Payroll configuration">
        <DashboardCard title="India Payroll Overview" icon={FiCalendar}>
          <div className="rps-overview">
            <SummaryFields items={[
              ["Payroll Frequency", cycle.frequency], ["Tax Regime", tax.regime], ["Currency", "INR (₹)"],
            ]} />
            <OverviewIllustration />
          </div>
        </DashboardCard>

        <DashboardCard title="Quick Actions" icon={FiZap}>
          <div className="rps-quick-grid">
            {actions.map(([label, target, Icon]) => (
              <button key={target} type="button" disabled={saving} onClick={() => open(target)}>
                <Icon aria-hidden="true" /><span>{label}</span>
              </button>
            ))}
          </div>
        </DashboardCard>

        <DashboardCard title="Pay Head" icon={FiLayers} action={dashboardAction("Manage Pay Heads", "heads")}>
          <p className="rps-card-caption">{headScope.organization} / {headScope.entity} / {headScope.group}</p>
          <HeadPreview rows={payHeadPreview} categoryLabel="Calculation / Category" />
        </DashboardCard>

        <DashboardCard title="Tax & Compliance Rules" icon={FiShield} action={dashboardAction("Configure Tax", "tax")}>
          <SummaryFields items={[["Tax Regime", tax.regime], ["Assessment Year", tax.assessmentYear]]} />
          <div className="rps-tax-preview">
            <FiFileText aria-hidden="true" />
            <div>
              <strong>Tax Slabs & Rules</strong>
              <p>{taxTable.slabs.length} slabs · {taxTable.rules.length} rules</p>
            </div>
            {dashboardAction("View Slabs", "slabs")}
          </div>
        </DashboardCard>

        <DashboardCard title="Dynamic Pay Head" icon={FiSliders} action={dashboardAction("Variable Head Mapping", "mapping")}>
          <HeadPreview rows={mappingPreview} categoryLabel="Selection" />
        </DashboardCard>

        <DashboardCard title="Payroll Rules & Settings" icon={FiSettings} action={dashboardAction("Edit Rules", "rules")}>
          <SummaryFields items={[
            ["Payment Mode", rules.paymentMode], ["Rounding Rule", rules.rounding], ["Payslip Language", rules.language],
          ]} />
        </DashboardCard>

        <DashboardCard title="Financial Year" icon={FiCalendar} action={dashboardAction("Edit Financial Year", "financial")}>
          <SummaryFields items={[
            ["From Date", dateLabel(financial.from)], ["To Date", dateLabel(financial.to)],
            ["Tax Year", financial.taxYear], ["Assessment Year", financial.assessmentYear],
          ]} />
        </DashboardCard>

        <DashboardCard title="Payroll Cycle" icon={FiRepeat} action={dashboardAction("Edit Cycle", "cycle")}>
          <SummaryFields items={[
            ["Payroll Frequency", cycle.frequency], ["Group Name", cycle.group],
            ...(cycle.frequency === "Monthly" ? [["Cycle Type", cycle.monthlyType]] : []),
            ...(cycle.frequency === "Twice Monthly" ? [["Periods", "1st–15th and 16th–month end"]] : []),
          ]} />
        </DashboardCard>
      </section>

      <form className="rps-savebar" onSubmit={save}>
        {typeof onSave !== "function" && <span>Payroll API connection required to save.</span>}
        {dirty && <span role="status">Unsaved changes</span>}
        <FormButton type="submit" disabled={typeof onSave !== "function" || !dirty || saving || Boolean(panel)}>
          <FiSave aria-hidden="true" /> {saving ? "Saving…" : "Save Changes"}
        </FormButton>
      </form>

      {panel && draft && <FormOffcanvas show title={PANELS[panel]} onClose={close}
        width={["heads", "mapping"].includes(panel) ? "min(100vw, 950px)" : "min(100vw, 620px)"}>
        <form className="rps-panel" onSubmit={apply} noValidate>
          {renderPanel()}
          {Object.keys(errors).length > 0 && <p className="rps-error">Correct the highlighted fields before applying.</p>}
          <footer className="rps-panel-footer">
            <FormButton type="button" variant="secondary" onClick={close}>
              {panel === "report" ? "Close" : taxParent ? "Back" : "Cancel"}
            </FormButton>
            {panel !== "report" && <FormButton type="submit">Apply</FormButton>}
          </footer>
        </form>
      </FormOffcanvas>}

      <ConfirmPopup isOpen={Boolean(remove)} title="Remove row?"
        message="Remove this row from your draft?" itemName={remove?.name}
        confirmText="Remove" onConfirm={confirmRemove} onCancel={() => setRemove(null)} />
      {toast && <Toast key={toast.id} message={toast.message} type={toast.type} onClose={closeToast} />}
    </div>
  );
}
