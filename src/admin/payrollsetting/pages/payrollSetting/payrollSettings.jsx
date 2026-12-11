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
  FiZap,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";
import FormSelect from "../../../../common/components/Form/FormSelect";
import ConfirmPopup from "../../../../common/components/Popups/Alert.jsx";
import Toast from "../../../../common/components/Popups/Toast";
import PayrollGroupForm, { PayrollFormOffcanvas } from "./PayrollGroupForm.jsx";
import FinancialYearForm, { validateFinancialYear } from "./FinancialYearForm.jsx";
import PayrollCycleForm, { validatePayrollCycle } from "./PayrollCycleForm.jsx";
import ManagePayHeadsForm, {
  calculationType,
  ROW_SECTIONS,
  validatePayHeads,
} from "./ManagePayHeadsForm.jsx";
import DeductionBenefitForm from "./DeductionBenefitForm.jsx";
import VariableHeadsForm, { PayrollPreview } from "./VariableHeadsForm.jsx";
import TaxConfigurationForm, {
  taxKey,
  blankTaxTable,
  validateTaxConfiguration,
} from "./TaxConfigurationForm.jsx";
import PayrollRulesForm, { validatePayrollRules } from "./PayrollRulesForm.jsx";
import "./payrollSetting.css";

const GROUP_SETTING_KEYS = [
  "financial",
  "cycle",
  "rows",
  "tax",
  "taxTables",
  "rules",
];

const DEFAULT_PAYROLL_RULES = {
  paymentMode: "Bank Transfer",
  rounding: "2 Decimal Places",
  language: "English",
};

const PANELS = {
  configure: "Configure Payroll Groups",
  financial: "Edit Financial Year",
  cycle: "Edit Payroll Cycle",
  heads: "Dynamic Pay Head",
  allHeads: "Manage Pay Heads",
  deductions: "Deduction and Benefit",
  variables: "Variable Heads",
  tax: "Configure Tax",
  slabs: "Tax Slab Form",
  statutory: "Configure Rules",
  rules: "Edit Payroll Rules",
};

function groupSettingsFrom(settings) {
  return Object.fromEntries(
    GROUP_SETTING_KEYS.map((key) => [key, settings[key]]),
  );
}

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
    rules: { ...DEFAULT_PAYROLL_RULES },
  };
}

function payHeadType(row) {
  return row.type ?? (row.head === "ErnPayRate_HRA" ? "Allowance" : "Earning");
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

function validatePanel(panel, draft) {
  switch (panel) {
    case "financial":
      return validateFinancialYear(draft.financial);
    case "cycle":
      return validatePayrollCycle(draft.cycle);
    case "heads":
      return validatePayHeads(["headsA"], draft.rows);
    case "deductions":
      return validatePayHeads(["headsB"], draft.rows);
    case "allHeads":
      return validatePayHeads(["headsA", "headsB"], draft.rows);
    case "rules":
      return validatePayrollRules(draft.rules);
    case "tax":
    case "slabs":
    case "statutory":
      return validateTaxConfiguration(panel, draft);
    default:
      return {};
  }
}

export default function PayrollSettings({
  initialSettings,
  onSave,
  lookupBankByIfsc,
}) {
  const [saved, setSaved] = useState(() => initialSettings ?? newSettings());
  const [settings, setSettings] = useState(saved);
  const [draft, setDraft] = useState(null);
  const [groupId, setGroupId] = useState("");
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

  const groups = settings.groups ?? [];
  const activeGroup = groups.find((group) => group.id === groupId);
  const overviewGroup =
    groups.find((group) => group.id === settings.overviewGroupId) ?? groups[0];
  const rules = settings.rules ?? DEFAULT_PAYROLL_RULES;

  function showToast(message, type = "info") {
    toastId.current += 1;
    setToast({ id: toastId.current, message, type });
  }

  function selectGroup(id) {
    const group = groups.find((item) => String(item.id) === String(id));
    setGroupId(group?.id ?? "");
    setDraft(group ? structuredClone(group.settings) : null);
    setHeadPart("headsA");
    setErrors({});
  }

  function open(nextPanel) {
    if (nextPanel === "financial") {
      selectGroup(overviewGroup?.id ?? "");
      if (!overviewGroup) {
        setDraft({ financial: structuredClone(settings.financial) });
      }
    } else if (nextPanel === "rules") {
      selectGroup("");
      setDraft({ rules: structuredClone(rules) });
    } else {
      selectGroup("");
    }

    setTaxParent(null);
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
      selectGroup("");
    }

    setErrors({});
  }

  function apply(event) {
    event.preventDefault();
    if (remove || panel === "configure") return;

    const canApplyWithoutGroup = panel === "financial" || panel === "rules";
    if (!draft || (!activeGroup && !canApplyWithoutGroup)) return;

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

    if (panel === "rules") {
      setSettings((previous) => ({ ...previous, rules: draft.rules }));
    } else if (panel === "financial" && !activeGroup) {
      setSettings({ ...settings, financial: draft.financial });
    } else {
      setSettings({
        ...settings,
        groups: groups.map((group) =>
          group.id === groupId ? { ...group, settings: draft } : group,
        ),
        overviewGroupId: groupId,
      });
    }

    showToast("Changes applied. Select Save Changes to save them.", "info");
    close();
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

      const nextRow = {
        head: prefix + letter,
        details: "",
        calculation: "Fixed",
        formula: "",
        selected: false,
        fixed: false,
      };

      if (section === "headsA") nextRow.type = "Earning";

      return [...rows, nextRow].sort(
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

    if (section in ROW_SECTIONS) {
      changeRows(section, (rows) => rows.filter((row) => row.head !== id));
    } else {
      changeTaxRows(section, (rows) => rows.filter((row) => row.id !== id));
    }

    setRemove(null);
    showToast("Row removed from the draft.", "info");
  }

  async function save(event) {
    event.preventDefault();
    if (typeof onSave !== "function" || saveLock.current || !dirty || panel) {
      return;
    }

    saveLock.current = true;
    setSaving(true);

    try {
      const snapshot = structuredClone(settings);
      // The existing API adapter receives snapshot.groups and snapshot.rules.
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

  function renderPanel() {
    const headEditor = {
      rows: draft.rows,
      errors,
      changeRows,
      addHead,
      setRemove,
    };

    switch (panel) {
      case "financial":
        return (
          <FinancialYearForm
            financial={draft.financial}
            errors={errors}
            change={(key, value) => change("financial", key, value)}
          />
        );

      case "cycle":
        return (
          <PayrollCycleForm
            cycle={draft.cycle}
            errors={errors}
            change={(key, value) => change("cycle", key, value)}
          />
        );

      case "deductions":

        return (
          <DeductionBenefitForm
            editor={headEditor}
  groupId={activeGroup?.id}
  // onSaved={handleSaved}
  // onCancel={handleCancel}
          />
        );


      case "heads":
      case "allHeads":
        return (
          <ManagePayHeadsForm
            earningsOnly={panel === "heads"}
            headPart={headPart}
            setHeadPart={setHeadPart}
            editor={headEditor}
          />
        );

      case "variables":
        return <VariableHeadsForm key={groupId} editor={headEditor} />;

      case "tax":
      case "slabs":
      case "statutory":
        return (
          <TaxConfigurationForm
            panel={panel}
            draft={draft}
            errors={errors}
            change={(key, value) => change("tax", key, value)}
            showTaxChild={showTaxChild}
            changeTaxRows={changeTaxRows}
            setRemove={setRemove}
          />
        );

      case "rules":
        return (
          <PayrollRulesForm
            rules={draft.rules}
            errors={errors}
            change={(key, value) => change("rules", key, value)}
            lookupBankByIfsc={lookupBankByIfsc}
          />
        );

      default:
        return null;
    }
  }

  const overview = overviewGroup?.settings ?? settings;
  const { financial, cycle, rows, tax } = overview;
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
      <header className="rps-page-heading rps-page-heading-with-group">
        <div>
          <h1>Payroll Settings</h1>
          <p>Manage payroll cycles, pay heads, and tax rules for India.</p>
        </div>

        <div className="rps-dashboard-group">
          <FormSelect
            name="overviewGroupId"
            value={overviewGroup?.id == null ? "" : String(overviewGroup.id)}
            options={groups.map((group) => ({
              value: String(group.id),
              label: group.name,
            }))}
            placeholder={
              groups.length ? "Select payroll group" : "No groups available"
            }
            disabled={saving || Boolean(panel) || groups.length === 0}
            onChange={({ target }) => {
              const selectedGroup = groups.find(
                (group) => String(group.id) === String(target.value),
              );

              if (!selectedGroup) return;

              setSettings((previous) => ({
                ...previous,
                overviewGroupId: selectedGroup.id,
              }));
            }}
          />
        </div>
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
              ["Payment Day", cycle.paymentDay || "—"],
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
        <PayrollFormOffcanvas
          title={PANELS[panel]}
          onClose={close}
          onApply={apply}
          errors={errors}
          group={
            panel === "configure" || panel === "financial" || panel === "rules"
              ? undefined
              : {
                  value: groupId,
                  disabled: Boolean(taxParent),
                  options: groups.map((group) => ({
                    value: group.id,
                    label: `${group.name} · ${group.organizationName} / ${group.entityName}`,
                  })),
                  onChange: (event) => selectGroup(event.target.value),
                }
          }
          canApply={panel !== "configure" && Boolean(draft)}
          cancelLabel={taxParent ? "Back" : "Cancel"}
        >
          {panel === "configure" ? (
            <PayrollGroupForm
              groups={groups}
              initialGroupSettings={groupSettingsFrom(settings)}
              createGroupSettings={newSettings}
              onSaved={(newGroups) => {
                setSettings((previous) => ({
                  ...previous,
                  groups: [...(previous.groups ?? []), ...newGroups],
                }));
                close();
                showToast("Payroll groups saved successfully.", "success");
              }}
            />
          ) : (
            draft && renderPanel()
          )}
        </PayrollFormOffcanvas>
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