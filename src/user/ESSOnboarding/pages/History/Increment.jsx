
import { useMemo, useState } from "react";
import {
  FiDownload,
  FiTrendingUp,
  FiCalendar,
  FiAward,
  FiArrowLeft,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";
import FormToggleBtn from "../../../../common/components/FormToggleBtn/FormToggleBtn";
import useSectionAnimation from "../../../../common/hooks/useSectionAnimation";

import "./Increment.css";

/* =========================================================
   INCREMENT HISTORY DATA
========================================================= */

const initialRevisions = [
  {
    id: 1,
    title: "Annual appraisal · 2026",
    badge: "Current",
    kind: "current",
    effective: "01 Nov 2026",
    oldCTC: 1600000,
    newCTC: 1800000,
    reason: "Performance rating 4.5/5 · Band: SDE-2 → SDE-2 (merit)",
    approved:
      "Approved by: Priya Sharma (Engg. Head) · PID-4421 · 28 Oct 2026",
    status: "Approved",
  },
  {
    id: 2,
    title: "Promotion · SDE-1 to SDE-2",
    badge: "Promotion",
    kind: "promotion",
    effective: "01 Apr 2025",
    oldCTC: 1200000,
    newCTC: 1600000,
    reason: "Role progression and performance-based revision",
    approved:
      "Approved by: Rohan Mehta (VP Engg.) · Reason: Promotion + merit · 25 Mar 2025",
    status: "Approved",
  },
  {
    id: 3,
    title: "Annual appraisal · 2024",
    badge: "Annual",
    kind: "annual",
    effective: "01 Apr 2024",
    oldCTC: 1080000,
    newCTC: 1200000,
    reason: "Annual performance appraisal",
    approved: "Approved by: Rohan Mehta · Rating 4.0/5 · 20 Mar 2024",
    status: "Approved",
  },
  {
    id: 4,
    title: "Confirmation after probation",
    badge: "Correction",
    kind: "correction",
    effective: "01 Oct 2023",
    oldCTC: 960000,
    newCTC: 1080000,
    reason: "Salary revision after successful completion of probation",
    approved:
      "Approved by: HR Policy · Reason: Probation complete · 28 Sep 2023",
    status: "Approved",
  },
];

/* =========================================================
   HELPERS
========================================================= */

const money = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const percentage = (oldCTC, newCTC) => {
  if (!oldCTC) return 0;
  return ((newCTC - oldCTC) / oldCTC) * 100;
};

/* =========================================================
   EXPANDABLE REVISION DETAILS
========================================================= */

function RevisionDetails({ isOpen, revision, change, hikePercent }) {
  const detailsRef = useSectionAnimation(isOpen);

  return (
    <div
      ref={detailsRef}
      className={`hrms-form-section-collapse ${
        isOpen ? "is-open" : ""
      }`}
    >
      <div className="hrms-form-section-collapse-inner">
        <div className="ih-employee-revision-details">

          <div className="ih-detail-item">
            <span className="ih-detail-label">
              Previous annual CTC
            </span>
            <strong>{money(revision.oldCTC)}</strong>
          </div>

          <div className="ih-detail-item">
            <span className="ih-detail-label">
              Revised annual CTC
            </span>
            <strong>{money(revision.newCTC)}</strong>
          </div>

          <div className="ih-detail-item">
            <span className="ih-detail-label">
              Annual increase
            </span>
            <strong className="ih-detail-positive">
              +{money(change)}
            </strong>
          </div>

          <div className="ih-detail-item">
            <span className="ih-detail-label">
              Percentage increase
            </span>
            <strong className="ih-detail-positive">
              {hikePercent.toFixed(1)}%
            </strong>
          </div>

          {revision.reason && (
            <div className="ih-detail-note">
              <span className="ih-detail-label">
                Revision details
              </span>
              <p>{revision.reason}</p>
            </div>
          )}

          <div className="ih-detail-approval">
            <span className="ih-approval-icon">
              <FiAward size={15} />
            </span>

            <div>
              <strong>Approval information</strong>
              <p>{revision.approved}</p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

/* =========================================================
   EMPLOYEE INCREMENT HISTORY
========================================================= */

function Increment({ employee = {}, onBackToList }) {
  const [revisions] = useState(initialRevisions);

  // Initially all revision details remain closed.
  // Only one revision can be opened at a time.
  const [expandedRevision, setExpandedRevision] = useState(null);

  /* =========================================================
     EMPLOYEE INFORMATION
  ========================================================= */

  const employeeName = employee.name || "Mr. Krishna";
  const employeeId = employee.empId || "TS012";

  const designation =
    employee.designation || "Software Developer – UI/UX";

  const initials = employeeName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  /* =========================================================
     CTC SUMMARY
  ========================================================= */

  const currentRevision = revisions[0];

  const currentCTC = currentRevision?.newCTC || 0;
  const originalCTC = revisions[revisions.length - 1]?.oldCTC || 0;

  const lifetimeGrowth = currentCTC - originalCTC;

  const lifetimeGrowthPercentage = originalCTC
    ? (lifetimeGrowth / originalCTC) * 100
    : 0;

  const averageHike = useMemo(() => {
    const validRevisions = revisions.filter(
      (item) => item.oldCTC > 0
    );

    if (!validRevisions.length) return 0;

    const total = validRevisions.reduce(
      (sum, item) =>
        sum + percentage(item.oldCTC, item.newCTC),
      0
    );

    return total / validRevisions.length;
  }, [revisions]);

  const totalRevisions = revisions.length;

  /* =========================================================
     SINGLE REVISION EXPANSION
  ========================================================= */

  const toggleRevision = (revisionId) => {
    setExpandedRevision((previous) =>
      previous === revisionId ? null : revisionId
    );
  };

  /* =========================================================
     EXPORT HISTORY
  ========================================================= */

  const handleExport = () => {
    const rows = [
      [
        "Revision",
        "Effective date",
        "Previous CTC",
        "Revised CTC",
        "Increase",
        "Increase percentage",
        "Status",
      ],

      ...revisions.map((item) => {
        const change = item.newCTC - item.oldCTC;
        const hikePercent = percentage(
          item.oldCTC,
          item.newCTC
        );

        return [
          item.title,
          item.effective,
          item.oldCTC,
          item.newCTC,
          change,
          `${hikePercent.toFixed(1)}%`,
          item.status,
        ];
      }),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "my-increment-history.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="hrms-form-container increment-history-page">
      <div className="ih-page-content">

        {/* EMPLOYEE HEADER */}

        <div className="ih-employee-header">

          <div className="ih-employee-avatar">
            {initials}
          </div>

          <div className="ih-employee-details">
            <div className="ih-employee-name">
              {employeeName}
              <span className="ih-employee-id">
                {employeeId}
              </span>
            </div>

            <div className="ih-employee-meta">
              {designation}
            </div>
          </div>

          <div className="ih-employee-actions">

            {/* BACK BUTTON */}

            <FormButton
              type="button"
              variant="secondary"
              onClick={onBackToList}
            >
              <FiArrowLeft />
              Back
            </FormButton>

            {/* DOWNLOAD HISTORY */}

            <FormButton
              type="button"
              variant="primary"
              onClick={handleExport}
            >
              <FiDownload size={15} />
              Export history
            </FormButton>

          </div>
        </div>

        {/* SUMMARY CARDS */}

        <div className="ih-summary-grid">

          {/* CURRENT ANNUAL CTC */}

          <div className="ih-summary-card ih-current-ctc-card">
            <div className="ih-summary-top">
              <span className="ih-summary-label">
                Current annual CTC
              </span>

              <span className="ih-summary-icon blue">
                <FiAward size={17} />
              </span>
            </div>

            <div className="ih-summary-value">
              {money(currentCTC)}
            </div>

            <div className="ih-summary-foot">
              Effective {currentRevision?.effective || "—"}
            </div>
          </div>

          {/* TOTAL SALARY GROWTH */}

          <div className="ih-summary-card">
            <div className="ih-summary-top">
              <span className="ih-summary-label">
                Total salary growth
              </span>

              <span className="ih-summary-icon green">
                <FiTrendingUp size={17} />
              </span>
            </div>

            <div className="ih-summary-value">
              +{money(lifetimeGrowth)}
            </div>

            <div className="ih-summary-foot">
              {lifetimeGrowthPercentage.toFixed(1)}% since joining
            </div>
          </div>

          {/* AVERAGE HIKE */}

          <div className="ih-summary-card">
            <div className="ih-summary-top">
              <span className="ih-summary-label">
                Average hike
              </span>

              <span className="ih-summary-icon purple">
                <FiTrendingUp size={17} />
              </span>
            </div>

            <div className="ih-summary-value">
              {averageHike.toFixed(1)}%
            </div>

            <div className="ih-summary-foot">
              Across {totalRevisions} salary revisions
            </div>
          </div>

          {/* SALARY REVISIONS */}

          <div className="ih-summary-card">
            <div className="ih-summary-top">
              <span className="ih-summary-label">
                Salary revisions
              </span>

              <span className="ih-summary-icon orange">
                <FiCalendar size={17} />
              </span>
            </div>

            <div className="ih-summary-value">
              {totalRevisions}
            </div>

            <div className="ih-summary-foot">
              Since joining on 01 Apr 2023
            </div>
          </div>

        </div>

        {/* REVISION HISTORY */}

        <section className="ih-panel ih-timeline-panel">

          <div className="ih-panel-header">
            <div>
              <h2>Salary revision history</h2>
              <p>
                A record of your salary changes during your employment.
              </p>
            </div>

            <span className="ih-history-count">
              {totalRevisions} revisions
            </span>
          </div>

          <div className="ih-timeline">

            {revisions.map((item) => {
              const change = item.newCTC - item.oldCTC;

              const hikePercent = percentage(
                item.oldCTC,
                item.newCTC
              );

              // Only the selected revision can remain expanded.
              const isExpanded = expandedRevision === item.id;

              return (
                <article
                  key={item.id}
                  className={`ih-timeline-entry ${
                    item.kind === "current" ? "current" : ""
                  }`}
                >

                  <div className="ih-timeline-marker">
                    <span />
                  </div>

                  <div className="ih-revision-card">

                    <div className="ih-revision-top">

                      <div className="ih-revision-title-group">
                        <h3>{item.title}</h3>

                        <span
                          className={`ih-revision-badge ${item.kind}`}
                        >
                          {item.badge}
                        </span>
                      </div>

                      <div className="ih-revision-actions">

                        <span className="ih-effective-date">
                          {item.effective}
                        </span>

                        <FormToggleBtn
                          isOpen={isExpanded}
                          onClick={() =>
                            toggleRevision(item.id)
                          }
                        />

                      </div>
                    </div>

                    {/* REVISION AMOUNTS */}

                    <div className="ih-revision-amounts">

                      <div className="ih-revision-ctc">
                        <span>Revised CTC</span>
                        <strong>{money(item.newCTC)}</strong>
                      </div>

                      <div className="ih-revision-increase">
                        <span>Salary increase</span>

                        <strong>
                          +{money(change)}
                          <small>
                            ({hikePercent.toFixed(1)}%)
                          </small>
                        </strong>
                      </div>

                      <span className="ih-approved-status">
                        <span />
                        {item.status}
                      </span>

                    </div>

                    {/* REVISION REASON */}

                    {item.reason && (
                      <p className="ih-revision-reason">
                        {item.reason}
                      </p>
                    )}

                    {/* EXPANDABLE DETAILS */}

                    <RevisionDetails
                      isOpen={isExpanded}
                      revision={item}
                      change={change}
                      hikePercent={hikePercent}
                    />

                  </div>
                </article>
              );
            })}

            {/* JOINING INFORMATION */}

            <div className="ih-timeline-start">
              <span className="ih-start-marker" />

              <div>
                <strong>01 Apr 2023</strong>
                <span>Joined the organization</span>
                <small>
                  Initial CTC: {money(originalCTC)}
                </small>
              </div>
            </div>

          </div>
        </section>

        {/* EMPLOYEE INFORMATION NOTE */}

        <div className="ih-information-note">
          <span className="ih-information-icon">i</span>

          <p>
            This page displays your recorded salary revision history.
            For questions about your compensation details, please contact
            your HR team.
          </p>
        </div>

      </div>
    </div>
  );
}

export default Increment;
