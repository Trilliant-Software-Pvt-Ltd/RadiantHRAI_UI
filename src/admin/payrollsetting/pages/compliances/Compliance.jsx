import { useEffect, useRef, useState } from "react";
import {
  FiCheck,
  FiClipboard,
  FiDatabase,
  FiFileText,
  FiGift,
  FiLayers,
  FiShield,
} from "react-icons/fi";
import FormOffcanvas from "../../../../common/components/offcanvas/FormOffcanvas.jsx";
import ProvidentFundForm, { PF_TABS } from "./PFForm.jsx";
import EsicForm, { ESIC_TABS } from "./ESICForm.jsx";
import ProfessionalTaxForm, { PT_TABS } from "./PTForm.jsx";
import LabourWelfareFundForm, { LWF_TABS } from "./LWFForm.jsx";
import GratuityForm from "./GratuityForm.jsx";
import { RECORD_EVENT } from "./complianceStorage.js";
import "./Compliance.css";

const STORAGE_KEY = "radianthr.compliance.preview.v1";

const DEMO = {
  countries: [{ id: "India", label: "India" }],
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
    Form: ProvidentFundForm,
    title: "Provident Fund",
    Icon: FiDatabase,
    color: "blue",
    tabs: PF_TABS,
  },
  {
    id: "esic",
    Form: EsicForm,
    title: "ESIC",
    Icon: FiShield,
    color: "purple",
    tabs: ESIC_TABS,
  },
  {
    id: "pt",
    Form: ProfessionalTaxForm,
    title: "Professional Tax",
    Icon: FiFileText,
    color: "peach",
    tabs: PT_TABS,
  },
  {
    id: "lwf",
    Form: LabourWelfareFundForm,
    title: "Labour Welfare Fund",
    Icon: FiLayers,
    color: "cyan",
    tabs: LWF_TABS,
  },
  {
    id: "gratuity",
    Form: GratuityForm,
    title: "Gratuity",
    Icon: FiGift,
    color: "gold",
    tabs: [["rule", "Gratuity Rule"]],
  },
];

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
        [
          "Contribution Cycle",
          records["lwf:slabs"]?.contributionMonth ||
            records["lwf:slabs"]?.contributionCycle ||
            unset,
        ],
      ];

    case "gratuity": {
      const rule = records["gratuity:rule"];
      return [
        ["Eligibility Rule", rule?.eligibility || unset],
        [
          "Years of Service",
          rule?.yearsOfService != null
            ? `${rule.yearsOfService} Years`
            : unset,
        ],
      ];
    }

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
  const [initialTab, setInitialTab] = useState("");
  const opener = useRef(null);

  useEffect(() => {
    function handleComplianceSaved(event) {
      if (event.detail?.storageKey !== storageKey) return;

      setSaved(readRecords(storageKey));

      if (event.detail?.groupId != null) {
        setGroupId(event.detail.groupId);
      }
    }

    window.addEventListener(RECORD_EVENT, handleComplianceSaved);
    return () => {
      window.removeEventListener(RECORD_EVENT, handleComplianceSaved);
    };
  }, [storageKey]);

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

  function closeForm() {
    setScheme(null);
    const trigger = opener.current;
    requestAnimationFrame(() => trigger?.focus());
  }

  function openForm(item, event, selectedTab = item.tabs[0][0]) {
    opener.current = event.currentTarget;
    setInitialTab(selectedTab);
    setScheme(item);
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
                  Open Form <span aria-hidden="true">→</span>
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
                      : "All compliance schemes configured"}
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
                      {{
                        pf: "Open PF Form →",
                        esic: "Open ESIC Form →",
                        pt: "Open PT Form →",
                        lwf: "Open LWF Form →",
                        gratuity: "Open Gratuity Form →",
                      }[next.id]}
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
            gratuity: "Gratuity",
          }[scheme.id]}
          width="min(820px, 100vw)"
        >
          <scheme.Form
            data={{ ...data, countries: data.countries ?? DEMO.countries }}
            groupId={groupId}
            storageKey={storageKey}
            initialTab={initialTab}
            onCancel={closeForm}
          />
        </FormOffcanvas>
      )}
    </section>
  );
}