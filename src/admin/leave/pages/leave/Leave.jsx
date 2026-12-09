import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  FiArrowRight,
  FiCalendar,
  FiChevronDown,
  FiChevronRight,
  FiGift,
  FiHome,
  FiPlus,
  FiEdit2,
  FiShield,
  FiUsers,
  FiX,
} from "react-icons/fi";
import LeaveYearForm from "./LeaveYearForm";
import LeaveGroupForm from "./LeaveGroupForm";
import LeaveTypeForm from "./LeaveTypeForm";
import PublicHolidayForm from "./PublicHolidayForm";
import LeavePolicyForm from "./LeavePolicyForm";
import { sameId, toOptions } from "./LeaveForm";
import "./Leave.css";

const sections = {
  years: { title: "Leave Year", Icon: FiCalendar, Form: LeaveYearForm },
  groups: { title: "Leave Group", Form: LeaveGroupForm },
  types: { title: "Leave Type", Icon: FiUsers, Form: LeaveTypeForm },
  holidays: { title: "Public Holiday", Icon: FiGift, Form: PublicHolidayForm },
  policies: { title: "Leave Policy", Icon: FiShield, Form: LeavePolicyForm },
};

const emptyRecords = {
  years: [],
  groups: [],
  types: [],
  holidays: [],
  policies: [],
};

const demoOrganizationId = "demo-org";
const demoEntityId = "demo-pune";
const demoOrganizations = [
  { value: demoOrganizationId, label: "RadiantHR Demo" },
];
const demoEntities = [
  {
    value: demoEntityId,
    label: "Pune Office",
    organizationId: demoOrganizationId,
  },
];

const demoRecords = {
  years: [
    {
      id: "demo-fy-2026",
      organizationId: demoOrganizationId,
      fromDate: "2026-04-01",
      toDate: "2027-03-31",
      active: true,
    },
  ],
  groups: [
    {
      id: "demo-full-time",
      organizationId: demoOrganizationId,
      groupName: "Full-Time Employees",
      description: "Standard leave group for full-time staff.",
    },
    {
      id: "demo-trainees",
      organizationId: demoOrganizationId,
      groupName: "Trainees",
      description: "Leave group for employees in training.",
    },
  ],
  types: [
    {
      id: "demo-el",
      leaveType: "Earned Leave",
      shortName: "EL",
      entitlement: 18,
      carryForwardLabel: "Up to 10 days",
      active: true,
    },
    {
      id: "demo-cl",
      leaveType: "Casual Leave",
      shortName: "CL",
      entitlement: 8,
      carryForwardLabel: "No",
      active: true,
    },
    {
      id: "demo-sl",
      leaveType: "Sick Leave",
      shortName: "SL",
      entitlement: 10,
      carryForwardLabel: "No",
      active: true,
    },
  ],
  holidays: [
    {
      id: "demo-independence",
      organizationId: demoOrganizationId,
      entityId: demoEntityId,
      holidayName: "Independence Day",
      holidayDate: "2026-08-15",
      active: true,
    },
    {
      id: "demo-gandhi",
      organizationId: demoOrganizationId,
      entityId: demoEntityId,
      holidayName: "Gandhi Jayanti",
      holidayDate: "2026-10-02",
      active: true,
    },
    {
      id: "demo-republic",
      organizationId: demoOrganizationId,
      entityId: demoEntityId,
      holidayName: "Republic Day",
      holidayDate: "2027-01-26",
      active: true,
    },
  ],
  policies: [
    {
      id: "demo-el-policy",
      organizationId: demoOrganizationId,
      entityId: demoEntityId,
      leaveYearId: "demo-fy-2026",
      leaveGroupId: "demo-full-time",
      leaveTypeId: "demo-el",
      policyName: "Earned Leave Policy",
      carryForwardLabel: "Up to 10 days",
      encashmentLabel: "No",
      active: true,
    },
    {
      id: "demo-cl-policy",
      organizationId: demoOrganizationId,
      entityId: demoEntityId,
      leaveYearId: "demo-fy-2026",
      leaveGroupId: "demo-trainees",
      leaveTypeId: "demo-cl",
      policyName: "Trainee Casual Leave Policy",
      carryForwardLabel: "No",
      encashmentLabel: "No",
      active: false,
    },
  ],
};

const displayDate = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const displayDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "long",
  timeZone: "UTC",
});

function dateText(value, format = displayDate) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "—";
  const label = format.format(date);
  return format === displayDate ? label.replaceAll(" ", "-") : label;
}

function yearTitle(year) {
  if (year.label) return year.label;
  const from = String(year.fromDate ?? "").slice(0, 4);
  const to = String(year.toDate ?? "").slice(0, 4);
  if (!from || !to) return "Leave Year";
  return from === to ? from : `FY ${from}–${to.slice(-2)}`;
}

function status(active) {
  if (active == null) return "—";
  return (
    <span className={`ld-status${active ? " ld-active" : ""}`}>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function CardHeading({
  icon: Icon,
  title,
  description,
  addLabel,
  onAdd,
  children,
}) {
  return (
    <header className="ld-card-heading">
      {Icon && <Icon className="ld-section-icon" aria-hidden="true" />}
      <div className="ld-heading-copy">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children}
      <button type="button" className="ld-add" onClick={onAdd}>
        <FiPlus aria-hidden="true" />
        {addLabel}
      </button>
    </header>
  );
}

function DashboardTable({
  title,
  description,
  icon,
  rows,
  columns,
  addLabel,
  onAdd,
  onEdit,
  empty,
  pageSize = 5,
  numbered = true,
}) {
  const [requestedPage, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(requestedPage, pages - 1);
  const first = page * pageSize;

  return (
    <>
      <CardHeading
        icon={icon}
        title={title}
        description={description}
        addLabel={addLabel}
        onAdd={onAdd}
      />
      <div className="ld-table-scroll">
        <table className="ld-table" aria-label={title}>
          <thead>
            <tr>
              {numbered && <th scope="col">#</th>}
              {columns.map(([label]) => (
                <th key={label} scope="col">
                  {label}
                </th>
              ))}
              {onEdit && <th scope="col">Action</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(first, first + pageSize).map((row, index) => (
              <tr key={row.id}>
                {numbered && <td>{first + index + 1}</td>}
                {columns.map(([label, render]) => (
                  <td key={label}>{render(row) ?? "—"}</td>
                ))}
                {onEdit && (
                  <td>
                    <button
                      className="ld-icon-button"
                      type="button"
                      aria-label={`Edit ${title} row ${first + index + 1}`}
                      onClick={() => onEdit(row)}
                    >
                      <FiEdit2 />
                    </button>
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  className="ld-empty"
                  colSpan={
                    columns.length + Number(numbered) + Number(Boolean(onEdit))
                  }
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="ld-pagination" aria-label={`${title} pages`}>
          {Array.from({ length: pages }, (_, index) => (
            <button
              key={index}
              type="button"
              aria-current={page === index ? "page" : undefined}
              aria-label={`Page ${index + 1}`}
              onClick={() => setPage(index)}
            >
              {index + 1}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pages - 1}
            onClick={() => setPage(page + 1)}
          >
            <FiChevronRight />
          </button>
        </nav>
      )}
    </>
  );
}

export default function Leave({
  components,
  saveRecord,
  initialRecords,
  organizations = initialRecords === undefined && !saveRecord
    ? demoOrganizations
    : [],
  entities = organizations === demoOrganizations ? demoEntities : [],
}) {
  const Toast = components?.Toast;
  const [records, setRecords] = useState(() => ({
    ...emptyRecords,
    ...(initialRecords ??
      (organizations === demoOrganizations ? demoRecords : emptyRecords)),
  }));
  const [organizationId, setOrganizationId] = useState(
    organizations.length === 1 ? organizations[0].value : "",
  );
  const [panel, setPanel] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const pending = useRef(false);
  const drawer = useRef(null);
  const drawerTitleId = useId();
  const notify = (message, type) => setToast({ message, type });
  const closeToast = useCallback(() => setToast(null), []);

  const forOrganization = (rows) =>
    rows.filter((row) => sameId(row.organizationId, organizationId));
  const types = records.types;
  const groups = forOrganization(records.groups);
  const years = forOrganization(records.years);
  const holidays = forOrganization(records.holidays);
  const policies = forOrganization(records.policies);
  const currentYear = years.find((row) => row.active) ?? years[0];
  const findLabel = (rows, id, key) =>
    rows.find((row) => sameId(row.id, id))?.[key] ?? "—";

  function open(kind, record = null) {
    if (kind !== "types" && organizationId === "" && !record) {
      notify("Select an organization first.", "warning");
      return;
    }
    if (!components) {
      notify(
        "Connect the shared form components to open this form.",
        "warning",
      );
      return;
    }
    setToast(null);
    setPanel({ kind, record });
  }

  function close() {
    if (!pending.current) setPanel(null);
  }

  async function handleSave(formData) {
    if (!panel || pending.current) return;
    const { kind, record } = panel;
    const data =
      kind === "groups"
        ? {
            ...formData,
            organizationId: record?.organizationId ?? organizationId,
          }
        : formData;
    pending.current = true;
    setSaving(true);
    try {
      const saved = saveRecord
        ? await saveRecord({ kind, id: record?.id, data })
        : { ...data, id: record?.id ?? globalThis.crypto.randomUUID() };
      if (saved?.id == null || saved.id === "")
        throw new Error("The save response did not include a record ID.");
      const row = { ...record, ...data, ...saved };
      setRecords((previous) => ({
        ...previous,
        [kind]: record
          ? previous[kind].map((item) =>
              sameId(item.id, record.id) ? row : item,
            )
          : [...previous[kind], row],
      }));
      if (row.organizationId != null) setOrganizationId(row.organizationId);
      notify(
        saveRecord
          ? `${sections[kind].title} saved.`
          : `${sections[kind].title} saved for this session.`,
        "success",
      );
      setPanel(null);
    } catch (error) {
      notify(error?.message || "Unable to save. Please try again.", "error");
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!panel) return;
    const dialog = drawer.current;
    dialog.showModal();
    return () => dialog.close();
  }, [panel]);

  const selected = panel && sections[panel.kind];
  const ActiveForm = selected?.Form;
  const typeOptions = toOptions(
    types,
    (row) => `${row.leaveType} (${row.shortName})`,
  );

  const dashboardId = useId();
  const sectionId = (kind) => `${dashboardId}-${kind}`;
  const empty =
    organizationId === ""
      ? "Select an organization to view records."
      : "No records yet.";
  const yearRange = (year) =>
    `${dateText(year.fromDate)} to ${dateText(year.toDate)}`;
  const holidaysThisYear = currentYear
    ? holidays.filter((row) => {
        if (!row.holidayDate || !currentYear.fromDate || !currentYear.toDate)
          return false;
        const date = String(row.holidayDate).slice(0, 10);
        return (
          date >= String(currentYear.fromDate).slice(0, 10) &&
          date <= String(currentYear.toDate).slice(0, 10)
        );
      })
    : holidays;
  const summary = [
    [
      "years",
      "Leave Year",
      currentYear ? yearTitle(currentYear) : "—",
      currentYear ? yearRange(currentYear) : "No leave year configured",
    ],
    ["types", "Leave Types", types.length, "Configured"],
    [
      "holidays",
      "Public Holidays",
      holidaysThisYear.length,
      currentYear ? "This Leave Year" : "Configured",
    ],
    [
      "policies",
      "Leave Policies",
      policies.filter((row) => row.active).length,
      "Active Policies",
    ],
  ];

  return (
    <main className="ld-page">
      <header className="ld-header">
        <span className="ld-header-icon">
          <FiCalendar aria-hidden="true" />
        </span>
        <div className="ld-heading-copy">
          <h1>Leave Configuration</h1>
          <p>
            Manage leave years, groups, types, public holidays and policies for
            your organization.
          </p>
        </div>
        <label className="ld-organization">
          <FiHome aria-hidden="true" />
          <span>
            <span className="ld-select-label">Organization</span>
            <select
              value={organizationId}
              onChange={(event) => setOrganizationId(event.target.value)}
            >
              <option value="">Select organization</option>
              {organizations.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </span>
          <FiChevronDown aria-hidden="true" className="ld-select-chevron" />
        </label>
      </header>

      <div className="ld-summary">
        {summary.map(([kind, title, value, detail]) => {
          const { Icon } = sections[kind];
          return (
            <section className={`ld-summary-card ld-${kind}`} key={kind}>
              <Icon aria-hidden="true" />
              <div className="ld-heading-copy">
                <h2>{title}</h2>
                <strong>{value}</strong>
                <p>{detail}</p>
              </div>
              {kind === "years" ? (
                currentYear?.active != null && status(currentYear.active)
              ) : (
                <a
                  href={`#${sectionId(kind)}`}
                  className="ld-icon-button"
                  aria-label={`View ${title}`}
                >
                  <FiArrowRight />
                </a>
              )}
            </section>
          );
        })}
      </div>

      <div className="ld-grid">
        <div className="ld-stack">
          <section className="ld-card ld-years" id={sectionId("years")}>
            <CardHeading
              icon={FiCalendar}
              title="Leave Year"
              description="Define the leave year for your organization."
              addLabel="Add Leave Year"
              onAdd={() => open("years")}
            >
              {currentYear?.active != null && status(currentYear.active)}
            </CardHeading>
            {years.length ? (
              <ul className="ld-periods">
                {years.map((year) => (
                  <li key={year.id}>
                    <FiCalendar aria-hidden="true" />
                    <span>
                      <b>Leave Year: {yearTitle(year)}</b>
                      <span className="ld-period-date">
                        Period: {yearRange(year)}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="ld-icon-button"
                      aria-label={`Edit ${yearTitle(year)}`}
                      onClick={() => open("years", year)}
                    >
                      <FiEdit2 />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ld-empty">{empty}</p>
            )}
          </section>

          <section className="ld-card ld-groups">
            <DashboardTable
              key={organizationId}
              title="Leave Group"
              rows={groups}
              empty={empty}
              numbered={false}
              addLabel="Add Leave Group"
              onAdd={() => open("groups")}
              onEdit={(row) => open("groups", row)}
              columns={[
                ["Group Name", (row) => row.groupName],
                ["Description", (row) => row.description],
              ]}
            />
          </section>
        </div>

        <section className="ld-card ld-types" id={sectionId("types")}>
          <DashboardTable
            title="Leave Types"
            icon={FiUsers}
            description="Configure available leave types."
            rows={types}
            empty="No leave types yet."
            pageSize={6}
            addLabel="Add Leave Type"
            onAdd={() => open("types")}
            onEdit={(row) => open("types", row)}
            columns={[
              ["Leave Type", (row) => row.leaveType],
              ["Code", (row) => row.shortName],
              ["Entitlement (Days)", (row) => row.entitlement],
              ["Carry Forward", (row) => row.carryForwardLabel],
              ["Status", (row) => status(row.active)],
            ]}
          />
        </section>

        <section className="ld-card ld-holidays" id={sectionId("holidays")}>
          <DashboardTable
            key={organizationId}
            title="Public Holidays"
            icon={FiGift}
            description="Manage organization public holidays."
            rows={holidays}
            empty={empty}
            addLabel="Add Holiday"
            onAdd={() => open("holidays")}
            onEdit={(row) => open("holidays", row)}
            columns={[
              ["Holiday Name", (row) => row.holidayName],
              ["Date", (row) => dateText(row.holidayDate)],
              ["Day", (row) => dateText(row.holidayDate, displayDay)],
              ["Status", (row) => status(row.active)],
            ]}
          />
        </section>

        <section className="ld-card ld-policies" id={sectionId("policies")}>
          <DashboardTable
            key={organizationId}
            title="Leave Policies"
            icon={FiShield}
            description="Define and manage leave policies."
            rows={policies}
            empty={empty}
            addLabel="Add Policy"
            onAdd={() => open("policies")}
            onEdit={(row) => open("policies", row)}
            columns={[
              [
                "Policy Name",
                (row) =>
                  row.policyName ||
                  findLabel(types, row.leaveTypeId, "leaveType"),
              ],
              [
                "Applicable For",
                (row) =>
                  row.applicableFor ||
                  findLabel(groups, row.leaveGroupId, "groupName"),
              ],
              ["Carry Forward", (row) => row.carryForwardLabel],
              ["Encashment", (row) => row.encashmentLabel],
              ["Status", (row) => status(row.active)],
            ]}
          />
        </section>
      </div>

      {selected && (
        <dialog
          ref={drawer}
          className={`ld-drawer${panel.kind === "policies" ? " ld-drawer-wide" : ""}`}
          aria-labelledby={drawerTitleId}
          onCancel={(event) => {
            event.preventDefault();
            close();
          }}
        >
          <header className="ld-drawer-header">
            <h2 id={drawerTitleId}>
              {panel.record ? "Edit" : "Add"} {selected.title}
            </h2>
            <button
              className="ld-icon-button"
              type="button"
              aria-label="Close form"
              onClick={close}
              disabled={saving}
            >
              <FiX />
            </button>
          </header>
          <div className="ld-drawer-body">
            <ActiveForm
              key={`${panel.kind}-${panel.record?.id ?? "new"}`}
              components={components}
              organizationId={organizationId}
              organizations={organizations}
              entities={entities}
              years={records.years}
              groups={records.groups}
              types={typeOptions}
              initialValues={panel.record}
              saving={saving}
              onSave={handleSave}
              onCancel={close}
              onValidationError={(message) => notify(message, "warning")}
            />
          </div>
          {toast && Toast && (
            <Toast
              message={toast.message}
              type={toast.type}
              onClose={closeToast}
            />
          )}
        </dialog>
      )}
      {toast &&
        !selected &&
        (Toast ? (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={closeToast}
          />
        ) : (
          <p className="ld-notice" role="status">
            {toast.message}
          </p>
        ))}
    </main>
  );
}
