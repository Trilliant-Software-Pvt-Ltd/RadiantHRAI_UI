
import { useCallback, useEffect, useRef, useState } from "react";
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
import ConfirmPopup from "../../../../common/components/Popups/Alert.jsx";
import Toast from "../../../../common/components/Popups/Toast";
import PayrollGroupForm from "./PayrollGroupForm.jsx";
import FormOffcanvas from "../../../../common/components/offcanvas/FormOffcanvas.jsx";
import FormSelect from "../../../../common/components/Form/FormSelect";

import FinancialYearForm from "./FinancialYearForm.jsx";
import PayrollCycleForm, {
  validatePayrollCycle,
} from "./PayrollCycleForm.jsx";

import { getPayrollGroupDropdowns } from "../../services/PayrollSettingApi.js";
import { mapPayrollGroupDropdown } from "../../mappers/PayrollCycleMappers.js";
import useAuthStore from "../../../../auth/store/authStore";
import ManagePayHeadsForm, {
  calculationType,
  ROW_SECTIONS,
  validatePayHeads,
} from "./ManagePayHeadsForm.jsx";

import DeductionBenefitForm from "./DeductionBenefitForm.jsx";
import VariableHeadsForm, {
  PayrollPreview,
} from "./VariableHeadsForm.jsx";

import TaxConfigurationForm, {
  taxKey,
  blankTaxTable,
  validateTaxConfiguration,
} from "./TaxConfigurationForm.jsx";

import PayrollRulesForm, {
  validatePayrollRules,
} from "./PayrollRulesForm.jsx";

import "./payrollSetting.css";

// ============================================================
// 1. PAYROLL OFFCANVAS
// ============================================================

function PayrollFormOffcanvas({
  title,
  onClose,
  onApply,
  errors = {},
  group,
  standalone = false,
  children,
}) {
  const content = (
    <>
      {group && (
        <FormSelect
          label="Group"
          name="payrollGroupId"
          required
          {...group}
        />
      )}

      {children}

      {!standalone && Object.keys(errors).length > 0 && (
        <p className="rps-error">
          Correct the highlighted fields before applying.
        </p>
      )}
    </>
  );

  return (
    <FormOffcanvas
      show
      title={title}
      onClose={onClose}
      width="min(100vw, 620px)"
    >
      {standalone ? (
        <div className="rps-panel">{content}</div>
      ) : (
        <form
          className="rps-panel"
          onSubmit={onApply}
          noValidate
        >
          {content}
        </form>
      )}
    </FormOffcanvas>
  );
}

// ============================================================
// 2. GROUP SETTINGS HELPERS
// ============================================================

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

// ============================================================
// 3. DEFAULT SETTINGS
// ============================================================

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
          ...(key === "headsA"
            ? { type: payHeadType({ head }) }
            : {}),
        })),
      ]),
    ),

    tax: {
      regime: "New Regime",
      assessmentYear: "2027–28",
    },

    taxTables: {},

    rules: {
      paymentMode: "Bank Transfer",
      rounding: "2 Decimal Places",
      language: "English",
    },
  };
}

function payHeadType(row) {
  return (
    row.type ??
    (row.head === "ErnPayRate_HRA" ? "Allowance" : "Earning")
  );
}

// ============================================================
// 4. UI COMPONENTS
// ============================================================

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
            {Icon && (
              <Icon
                className="rps-metric-icon"
                aria-hidden="true"
              />
            )}
            {label}
          </dt>

          <dd>{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

function DashboardCard({
  title,
  description,
  icon: Icon,
  children,
  action,
}) {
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

// ============================================================
// 5. PANEL VALIDATION
// Financial Year is validated inside FinancialYearForm.
// ============================================================

function validatePanel(panel, draft) {
  switch (panel) {
    case "cycle":
      return validatePayrollCycle(draft.cycle);

    case "heads":
      return validatePayHeads(["headsA"], draft.rows);

    case "deductions":
      return validatePayHeads(["headsB"], draft.rows);

    case "allHeads":
      return validatePayHeads(
        ["headsA", "headsB"],
        draft.rows,
      );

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

// ============================================================
// 6. MAIN PAYROLL SETTINGS COMPONENT
// ============================================================

export default function PayrollSettings({
  initialSettings,
  onSave,
}) {
  const [saved, setSaved] = useState(
    () => initialSettings ?? newSettings(),
  );

  const [settings, setSettings] = useState(saved);
  const [draft, setDraft] = useState(null);

  const [groupId, setGroupId] = useState("");
  const [payrollGroupOptions, setPayrollGroupOptions] = useState([]);
  const [loadingPayrollGroups, setLoadingPayrollGroups] = useState(false);
  const [panel, setPanel] = useState("");
  const [headPart, setHeadPart] = useState("headsA");

  const [taxParent, setTaxParent] = useState(null);
  const [remove, setRemove] = useState(null);

  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);

  const saveLock = useRef(false);
  const toastId = useRef(0);
  const employeeId = useAuthStore((state) => state.employeeId);
  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  function showToast(message, type = "info") {
    toastId.current += 1;

    setToast({
      id: toastId.current,
      message,
      type,
    });
  }

  // Load Payroll Group options once in the parent. Child forms reuse these values.
  useEffect(() => {
    let isMounted = true;

    async function loadPayrollGroups() {
      try {
        setLoadingPayrollGroups(true);
        const response = await getPayrollGroupDropdowns();
        const options = mapPayrollGroupDropdown(response);

        if (isMounted) {
          setPayrollGroupOptions(options);
          setGroupId((current) => current || String(options[0]?.value ?? ""));
        }
      } catch (error) {
        console.error("Payroll Group Dropdown API Error:", error);
        if (isMounted) showToast("Unable to load Payroll Groups.", "error");
      } finally {
        if (isMounted) setLoadingPayrollGroups(false);
      }
    }

    loadPayrollGroups();
    return () => { isMounted = false; };
  }, []);

  const configuredGroups = settings.groups ?? [];
  const groups = payrollGroupOptions.length
    ? payrollGroupOptions.map((option) => {
        const existing = configuredGroups.find(
          (item) => String(item.id) === String(option.value),
        );
        return existing ?? {
          id: String(option.value),
          name: option.label,
          organizationName: "",
          entityName: "",
          settings: groupSettingsFrom(settings),
        };
      })
    : configuredGroups;

  const activeGroup = groups.find(
    (group) => String(group.id) === String(groupId),
  );

  const dirty =
    JSON.stringify(settings) !== JSON.stringify(saved);

  // ==========================================================
  // 6.1 UPDATE FINANCIAL YEAR AFTER CHILD FORM API SUCCESS
  // ==========================================================

  function handleFinancialYearSaved(result) {
    const financial = result?.financial;

    if (!financial) return;

    // Update dashboard state.
    setSettings((previous) => {
      const next = {
        ...previous,
        financial,
      };

      if (groupId) {
        next.groups = (previous.groups ?? []).map((group) =>
          group.id === groupId
            ? {
                ...group,
                settings: {
                  ...group.settings,
                  financial,
                },
              }
            : group,
        );
      }

      return next;
    });

    // Update saved baseline for this independently saved section.
    // Other unsaved settings remain dirty.
    setSaved((previous) => {
      const next = {
        ...previous,
        financial,
      };

      if (groupId) {
        next.groups = (previous.groups ?? []).map((group) =>
          group.id === groupId
            ? {
                ...group,
                settings: {
                  ...group.settings,
                  financial,
                },
              }
            : group,
        );
      }

      return next;
    });
  }

  // ==========================================================
  // 6.2 UPDATE DASHBOARD AFTER PAYROLL GROUP API SUCCESS
  // ==========================================================

  function handlePayrollGroupsSaved(newGroups) {
    if (!Array.isArray(newGroups) || newGroups.length === 0) {
      return;
    }

    setSettings((previous) => ({
      ...previous,
      groups: [
        ...(previous.groups ?? []),
        ...newGroups,
      ],
    }));

    setSaved((previous) => ({
      ...previous,
      groups: [
        ...(previous.groups ?? []),
        ...newGroups,
      ],
    }));
  }

  // ==========================================================
  // 6.3 SELECT PAYROLL GROUP
  // ==========================================================

  function selectGroup(id) {
    const group = groups.find((item) => String(item.id) === String(id));

    setGroupId(group?.id ?? "");

    setDraft(
      group
        ? structuredClone(group.settings)
        : null,
    );

    setHeadPart("headsA");
    setErrors({});
  }

  // ==========================================================
  // 6.4 OPEN PANEL
  // ==========================================================

  function open(nextPanel) {
    if (
      nextPanel === "financial" ||
      nextPanel === "cycle"
    ) {
      const group =
        groups.find(
          ({ id }) => id === settings.overviewGroupId,
        ) ?? groups[0];

      selectGroup(group?.id ?? "");

      // Use top-level defaults when no payroll group exists.
      if (!group) {
        setDraft({
          [nextPanel]: structuredClone(
            settings[nextPanel],
          ),
        });
      }
    } else {
      selectGroup("");
    }

    setTaxParent(null);
    setPanel(nextPanel);
  }

  // ==========================================================
  // 6.5 CLOSE PANEL
  // ==========================================================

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

  // ==========================================================
  // 6.6 APPLY NORMAL SETTINGS PANELS
  // Financial Year and Payroll Group are handled independently.
  // ==========================================================

  async function apply(event) {
    event.preventDefault();

    if (
      remove ||
      panel === "variables" ||
      panel === "configure" ||
      panel === "financial"
    ) {
      return;
    }

    if (
      !draft ||
      (!activeGroup && panel !== "cycle")
    ) {
      return;
    }

    const nextErrors = validatePanel(panel, draft);

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      if (panel === "allHeads") {
        setHeadPart(
          Object.keys(nextErrors).some((key) =>
            key.startsWith("headsA-"),
          )
            ? "headsA"
            : "headsB",
        );
      }

      showToast(
        "Correct the highlighted fields before applying.",
        "warning",
      );

      return;
    }

    if (taxParent) {
      setTaxParent(null);
      setPanel("tax");

      showToast(
        "Changes applied to the tax draft.",
        "info",
      );

      return;
    }

    if (!activeGroup && panel === "cycle") {
      setSettings((previous) => ({
        ...previous,
        cycle: draft.cycle,
      }));
    } else {
      setSettings((previous) => ({
        ...previous,
        groups: (previous.groups ?? []).map((group) =>
          group.id === groupId
            ? {
                ...group,
                settings: draft,
              }
            : group,
        ),
        overviewGroupId: groupId,
      }));
    }

    showToast(
      "Changes applied. Select Save Changes to save them.",
      "info",
    );

    if (panel === "mapping") {
      setPanel("variables");
    } else {
      close();
    }
  }

  // ==========================================================
  // 6.7 FORM FIELD CHANGE HANDLERS
  // ==========================================================

  function change(section, key, value) {
    setDraft((previous) => ({
      ...previous,
      [section]: {
        ...previous[section],
        [key]: value,
      },
    }));
  }

  function changeRows(section, update) {
    setDraft((previous) => ({
      ...previous,
      rows: {
        ...previous.rows,
        [section]: update(previous.rows[section]),
      },
    }));
  }

  // ==========================================================
  // 6.8 ADD PAY HEAD
  // ==========================================================

  function addHead(section) {
    const { prefix, limit } = ROW_SECTIONS[section];

    changeRows(section, (rows) => {
      const heads = new Set(
        rows.map((row) => row.head),
      );

      const letters = Array.from(
        {
          length: limit.charCodeAt(0) - 64,
        },
        (_, index) =>
          String.fromCharCode(65 + index),
      );

      const letter = letters.find(
        (candidate) =>
          !heads.has(prefix + candidate),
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

      if (section === "headsA") {
        nextRow.type = "Earning";
      }

      const next = [...rows, nextRow];

      return next.sort(
        (a, b) =>
          Number(b.fixed) - Number(a.fixed) ||
          (a.fixed
            ? 0
            : a.head.localeCompare(b.head)),
      );
    });
  }

  // ==========================================================
  // 6.9 TAX ROW CHANGE
  // ==========================================================

  function changeTaxRows(kind, update) {
    setDraft((previous) => {
      const key = taxKey(previous.tax);

      const table =
        previous.taxTables[key] ?? blankTaxTable;

      return {
        ...previous,

        taxTables: {
          ...previous.taxTables,

          [key]: {
            ...table,
            [kind]: update(table[kind]),
          },
        },
      };
    });
  }

  // ==========================================================
  // 6.10 REMOVE ROW
  // ==========================================================

  function confirmRemove() {
    const { section, id } = remove;

    if (section in ROW_SECTIONS) {
      changeRows(section, (rows) =>
        rows.filter((row) => row.head !== id),
      );
    } else {
      changeTaxRows(section, (rows) =>
        rows.filter((row) => row.id !== id),
      );
    }

    setRemove(null);

    showToast(
      "Row removed from the draft.",
      "info",
    );
  }

  // ==========================================================
  // 6.11 SAVE NORMAL PAYROLL SETTINGS
  // ==========================================================

  async function save(event) {
    event.preventDefault();

    if (
      typeof onSave !== "function" ||
      saveLock.current ||
      !dirty ||
      panel
    ) {
      return;
    }

    saveLock.current = true;
    setSaving(true);

    try {
      const snapshot = structuredClone(settings);

      // Parent-level API integration for remaining settings.
      await onSave(snapshot);

      setSaved(snapshot);

      showToast(
        "Payroll settings saved.",
        "success",
      );
    } catch (requestError) {
      showToast(
        requestError?.message ||
          "Unable to save payroll settings.",
        "error",
      );
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  // ==========================================================
  // 6.12 OPEN TAX CHILD PANEL
  // ==========================================================

  function showTaxChild(nextPanel) {
    setTaxParent(draft);
    setErrors({});
    setPanel(nextPanel);
  }

  // ==========================================================
  // 6.13 RENDER NORMAL SETTINGS PANEL
  // ==========================================================

  function renderPanel() {
    if (!draft) return null;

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
            financial={
              draft.financial ?? settings.financial
            }
            onCancel={close}
            onSaved={handleFinancialYearSaved}
          />
        );
      case "cycle":
        return (
          <PayrollCycleForm
            initialValues={draft?.cycle}
            groupId={groupId}
            activeGroup={activeGroup}
            organizationId={activeGroup?.organizationId ?? activeGroup?.RDHR0000IID}
            entityId={activeGroup?.entityId ?? activeGroup?.RDHR0000IIID}
            onCancel={close}
            onSaved={(data) => {
              console.log("Payroll Cycle Data:", data);
            }}
          />
        );

      case "deductions":
        return (
          <DeductionBenefitForm
            editor={headEditor}
              groupId={activeGroup?.id}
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
  groupId={activeGroup?.id}
  groupName={activeGroup?.name}
  employeeId={employeeId}
/>
        );

      case "mapping":
      case "variables":
        return (
          <VariableHeadsForm
            mapping={panel === "mapping"}
            editor={headEditor}
            rows={draft.rows}
            onAdd={() => {
              setErrors({});
              setPanel("mapping");
            }}
          />
        );

      case "tax":
      case "slabs":
      case "statutory":
        return (
          <TaxConfigurationForm
            panel={panel}
            draft={draft}
            errors={errors}
            change={(key, value) =>
              change("tax", key, value)
            }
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
            change={(key, value) =>
              change("rules", key, value)
            }
          />
        );

      default:
        return null;
    }
  }

  // ==========================================================
  // 6.14 DASHBOARD DATA
  // ==========================================================

  const overviewGroup =
    groups.find(
      (group) =>
        group.id === settings.overviewGroupId,
    ) ?? groups[0];

  const overview =
    overviewGroup?.settings ?? settings;

  const {
    financial,
    cycle,
    rows,
    tax,
    rules,
  } = overview;

  const taxTable =
    overview.taxTables?.[taxKey(tax)] ??
    blankTaxTable;

  const payHeadPreview = rows.headsA
    .slice(0, 4)
    .map((row) => ({
      ...row,
      formula: row.formula ?? "",
      extra: [
        {
          key: "type",
          value: calculationType(row),
        },
      ],
    }));

  // ==========================================================
  // 6.15 DASHBOARD ACTION BUTTON
  // ==========================================================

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

  // ==========================================================
  // 7. JSX
  // ==========================================================

  return (
    <div className="rps-page">
      <header className="rps-page-heading">
        <h1>Payroll Settings</h1>

        <p>
          Manage payroll cycles, pay heads, and tax rules
          for India.
        </p>
      </header>

      {/* ================================================== */}
      {/* DASHBOARD */}
      {/* ================================================== */}

      <section
        className="rps-dashboard"
        aria-label="Payroll configuration"
      >
        <DashboardCard
          title="India Payroll Overview"
          description="Review the payroll frequency, tax regime, and currency."
          icon={IndiaFlag}
          action={dashboardAction(
            "Configure",
            "configure",
          )}
        >
          <div className="rps-overview">
            <SummaryFields
              items={[
                [
                  "Payroll Frequency",
                  cycle.frequency,
                  FiRepeat,
                ],
                [
                  "Tax Regime",
                  tax.regime,
                  FiShield,
                ],
                [
                  "Currency",
                  "INR (₹)",
                  FiCreditCard,
                ],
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
            {[
              [
                "Update Tax Slabs",
                "slabs",
                FiFileText,
              ],
              [
                "Configure Rules",
                "statutory",
                FiShield,
              ],
              [
                "Manage Pay Heads",
                "allHeads",
                FiLayers,
              ],
              [
                "Variable Heads",
                "variables",
                FiSliders,
              ],
            ].map(([label, target, Icon]) => (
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
          action={dashboardAction(
            "Edit Financial Year",
            "financial",
          )}
        >
          <SummaryFields
            items={[
              [
                "From Date",
                dateLabel(financial.from),
              ],
              [
                "To Date",
                dateLabel(financial.to),
              ],
              ["Tax Year", financial.taxYear],
              [
                "Assessment Year",
                financial.assessmentYear,
              ],
            ]}
          />
        </DashboardCard>

        <DashboardCard
          title="Payroll Cycle"
          description="Set the pay frequency and schedule for each payroll group."
          icon={FiRepeat}
          action={dashboardAction(
            "Edit Cycle",
            "cycle",
          )}
        >
          <SummaryFields
            items={[
              [
                "Payment Day",
                cycle.paymentDay || "—",
              ],
              [
                "Payroll Frequency",
                cycle.frequency,
              ],
              [
                "Group Name",
                overviewGroup?.name ?? cycle.group,
              ],

              ...(cycle.frequency === "Monthly"
                ? [
                    [
                      "Cycle Type",
                      cycle.monthlyType,
                    ],
                  ]
                : []),

              ...(cycle.frequency === "Twice Monthly"
                ? [
                    [
                      "Periods",
                      "1st–15th and 16th–month end",
                    ],
                  ]
                : []),
            ]}
          />
        </DashboardCard>

        <DashboardCard
          title="Dynamic Pay Head"
          description="Configure Part A earnings, allowances, and formulas."
          icon={FiLayers}
          action={dashboardAction(
            "Manage Pay Heads",
            "heads",
          )}
        >
          {overviewGroup && (
            <p className="rps-card-caption">
              {overviewGroup.name}
            </p>
          )}

          <PayrollPreview
            columns={[
              "Head",
              "Details",
              "Formula",
              "Type",
            ]}
            records={payHeadPreview}
          />
        </DashboardCard>

        <DashboardCard
          title="Deduction and Benefit"
          description="Manage Part B deductions and benefits."
          icon={FiSliders}
          action={dashboardAction(
            "Manage Deductions",
            "deductions",
          )}
        >
          <PayrollPreview
            columns={["Head", "Details"]}
            records={rows.headsB.map(
              ({ head, details }) => ({
                head,
                details,
              }),
            )}
          />
        </DashboardCard>

        <DashboardCard
          title="Tax & Compliance Rules"
          description="Set the tax regime and assessment year, and manage slabs and rules."
          icon={FiShield}
          action={dashboardAction(
            "Configure Tax",
            "tax",
          )}
        >
          <SummaryFields
            items={[
              ["Tax Regime", tax.regime],
              [
                "Assessment Year",
                tax.assessmentYear,
              ],
            ]}
          />

          <div className="rps-tax-preview">
            <FiFileText aria-hidden="true" />

            <div>
              <strong>Tax Slabs & Rules</strong>

              <p>
                {taxTable.slabs.length} slabs ·{" "}
                {taxTable.rules.length} rules
              </p>
            </div>

            {dashboardAction(
              "View Slabs",
              "slabs",
            )}
          </div>
        </DashboardCard>

        <DashboardCard
          title="Payroll Rules & Settings"
          description="Choose how employees are paid and how payslips are formatted."
          icon={FiSettings}
          action={dashboardAction(
            "Edit Rules",
            "rules",
          )}
        >
          <SummaryFields
            items={[
              [
                "Payment Mode",
                rules.paymentMode,
              ],
              [
                "Rounding Rule",
                rules.rounding,
              ],
              [
                "Payslip Language",
                rules.language,
              ],
            ]}
          />
        </DashboardCard>
      </section>

      {/* ================================================== */}
      {/* MAIN SAVE BUTTON */}
      {/* ================================================== */}

      <form
        className="rps-savebar"
        onSubmit={save}
      >
        <FormButton
          type="submit"
          disabled={
            typeof onSave !== "function" ||
            !dirty ||
            saving ||
            Boolean(panel)
          }
        >
          <FiSave aria-hidden="true" />

          {saving ? "Saving…" : "Save Changes"}
        </FormButton>
      </form>

      {/* ================================================== */}
      {/* OFFCANVAS */}
      {/* ================================================== */}

      {panel && (
        
<PayrollFormOffcanvas
  title={PANELS[panel]}
  onClose={close}
  onApply={
    panel === "configure" ||
    panel === "financial" ||
    panel === "cycle"
      ? undefined
      : apply
  }
  errors={errors}
  standalone={
    panel === "configure" ||
    panel === "financial" ||
    panel === "cycle"
  }
  group={
    panel === "configure" || panel === "financial"
      ? undefined
      : {
          value: groupId,
          disabled:
            loadingPayrollGroups ||
            Boolean(taxParent) ||
            panel === "mapping",
          options: payrollGroupOptions.map((option) => ({
            value: option.value,
            label: option.label,
          })),
          onChange: (event) => selectGroup(event.target.value),
        }
  }
>
  {panel === "configure" ? (
    <PayrollGroupForm
      groups={groups}
      initialGroupSettings={groupSettingsFrom(settings)}
      createGroupSettings={newSettings}
      onCancel={close}
      onSaved={handlePayrollGroupsSaved}
    />
  ) : (
    draft && renderPanel()
  )}
</PayrollFormOffcanvas>

      )}

      {/* ================================================== */}
      {/* REMOVE CONFIRMATION */}
      {/* ================================================== */}

      <ConfirmPopup
        isOpen={Boolean(remove)}
        title="Remove row?"
        message="Remove this row from your draft?"
        itemName={remove?.name}
        confirmText="Remove"
        onConfirm={confirmRemove}
        onCancel={() => setRemove(null)}
      />

      {/* ================================================== */}
      {/* PARENT TOAST: NORMAL SETTINGS ONLY */}
      {/* ================================================== */}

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