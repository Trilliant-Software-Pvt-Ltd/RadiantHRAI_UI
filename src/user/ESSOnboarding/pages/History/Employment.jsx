import { useMemo, useState } from "react";
import {
  FiBriefcase,
  FiUser,
  FiCalendar,
  FiMapPin,
  FiUsers,
  FiAward,
  FiClock,
  FiPhone,
  FiMail,
  FiHome,
  FiArrowLeft,
  FiChevronDown,
  FiChevronUp,
  FiInfo,
  FiSearch,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";
import FormSelect from "../../../../common/components/Form/FormSelect";
import DynamicCalendar from "../../../../common/components/calendar/DynamicCalendar";

import "./Employment.css";

/* =========================================================
   EMPLOYMENT HISTORY DATA
========================================================= */

const employmentData = [
  {
    id: 1,
    title: "Current Employment - Pune",
    kind: "current",
    badge: "Active",
    joiningDate: "01 Apr 2023",
    relievingDate: "Present",
    designation: "Software Developer - UI/UX",
    department: "Information Technology",
    company: "RadiantHR",
    location: "Pune",
    employeeType: "Full Time",
    grade: "G2",
    reportingManager: "Rahul Sharma",
    managerTitle: "Technical Lead",
    managerMobile: "+91 98765 43210",
    managerEmail: "rahul.sharma@company.com",
    description: "Currently working with the organization.",
  },
  {
    id: 2,
    title: "Previous Employment",
    kind: "previous",
    badge: "Completed",
    joiningDate: "01 Jun 2021",
    relievingDate: "31 Mar 2023",
    designation: "Junior UI Developer",
    department: "Development",
    company: "ABC Technologies",
    location: "Mumbai",
    employeeType: "Full Time",
    grade: "G1",
    reportingManager: "Amit Patel",
    managerTitle: "Project Manager",
    managerMobile: "+91 98765 12345",
    managerEmail: "amit.patel@example.com",
    description: "Previous employment record.",
  },
];

/* =========================================================
   HELPERS
========================================================= */

const parseEmploymentDate = (dateValue) => {
  if (!dateValue || dateValue === "Present") return null;

  if (dateValue instanceof Date) {
    return Number.isNaN(dateValue.getTime()) ? null : dateValue;
  }

  const value = String(dateValue).trim();

  // Supports yyyy-mm-dd
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Supports dd-mm-yyyy
  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [day, month, year] = value.split("-");
    const parsed = new Date(`${year}-${month}-${day}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  // Supports formats such as 01 Apr 2023
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getEmployeeInitials = (name) => {
  if (!name) return "MK";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

/* =========================================================
   EMPLOYMENT DETAIL ITEM
========================================================= */

const EmploymentDetail = ({ icon: Icon, label, value }) => (
  <div className="emp-detail-item">
    <div className="emp-detail-label">
      <Icon size={13} />
      <span>{label}</span>
    </div>

    <strong>{value || "-"}</strong>
  </div>
);

/* =========================================================
   EMPLOYMENT DETAILS
========================================================= */

const EmploymentDetails = ({ item }) => {
  return (
    <div className="emp-details-collapse">
      <div className="emp-details-container">
        <div className="emp-details-grid">
          <EmploymentDetail
            icon={FiHome}
            label="Company Name"
            value={item.company}
          />

          <EmploymentDetail
            icon={FiUser}
            label="Designation"
            value={item.designation}
          />

          <EmploymentDetail
            icon={FiUsers}
            label="Department"
            value={item.department}
          />

          <EmploymentDetail
            icon={FiCalendar}
            label="Tenure / Period"
            value={`${item.joiningDate || "-"} to ${
              item.relievingDate || "-"
            }`}
          />

          <EmploymentDetail
            icon={FiMapPin}
            label="Work Location"
            value={item.location}
          />

          <EmploymentDetail
            icon={FiClock}
            label="Employment Type"
            value={item.employeeType}
          />

          <EmploymentDetail
            icon={FiAward}
            label="Grade"
            value={item.grade}
          />

          <EmploymentDetail
            icon={FiUser}
            label="Reporting Manager"
            value={item.reportingManager}
          />

          <EmploymentDetail
            icon={FiBriefcase}
            label="Manager Title"
            value={item.managerTitle}
          />

          <EmploymentDetail
            icon={FiPhone}
            label="Manager Mobile"
            value={item.managerMobile}
          />

          <EmploymentDetail
            icon={FiMail}
            label="Contact / Email"
            value={item.managerEmail}
          />
        </div>

        {item.description && (
          <div className="emp-detail-description">
            <span className="emp-detail-label">
              Employment Description
            </span>

            <p>{item.description}</p>
          </div>
        )}
      </div>
    </div>
  );
};

/* =========================================================
   EMPLOYMENT CARD
========================================================= */

const EmploymentCard = ({ item, isExpanded, onToggle }) => {
  const detailsId = `employment-details-${item.id}`;

  return (
    <div className={`emp-timeline-entry ${item.kind}`}>
      <div className="emp-timeline-marker">
        <span />
      </div>

      <div className="emp-card">
        <div className="emp-card-top">
          <div className="emp-card-title-group">
            <h3>{item.title}</h3>

            <span className={`emp-status-badge ${item.kind}`}>
              {item.badge}
            </span>
          </div>
        </div>

        <div className="emp-card-meta">
          <span>{item.designation}</span>

          <span className="emp-meta-separator">•</span>

          <span>{item.department}</span>

          <span className="emp-meta-separator">•</span>

          <span>{item.location}</span>
        </div>

        <div className="emp-card-tenure">
          <FiCalendar size={12} />

          <span>
            {item.joiningDate} - {item.relievingDate}
          </span>

          <span className="emp-meta-separator">•</span>

          <span>{item.company}</span>
        </div>

        <button
          type="button"
          className="emp-card-toggle"
          onClick={onToggle}
          aria-expanded={isExpanded}
          aria-controls={detailsId}
        >
          <span>
            {isExpanded ? "Click to hide details" : "Click to view details"}
          </span>

          {isExpanded ? (
            <FiChevronUp className="emp-toggle-icon" />
          ) : (
            <FiChevronDown className="emp-toggle-icon" />
          )}
        </button>

        {isExpanded && (
          <div id={detailsId}>
            <EmploymentDetails item={item} />
          </div>
        )}
      </div>
    </div>
  );
};

/* =========================================================
   MAIN EMPLOYMENT COMPONENT
========================================================= */

const Employment = ({ employee = {}, onBackToList }) => {
  const [expandedEmployment, setExpandedEmployment] = useState(null);

  const [historyFilters, setHistoryFilters] = useState({
    fromDate: "",
    toDate: "",
    eventType: "all",
  });

  /* -------------------------------------------------------
     EMPLOYEE INFORMATION
  ------------------------------------------------------- */

  const employeeName = employee?.fullName || employee?.name || "Mr. Krishna";

  const employeeId =
    employee?.employeeCode ||
    employee?.empCode ||
    employee?.employeeId ||
    "TS012";

  const employeeDesignation =
    employee?.designation || "Software Developer - UI/UX";

  /* -------------------------------------------------------
     EMPLOYMENT RECORDS
  ------------------------------------------------------- */

  const records = useMemo(() => {
    return employmentData.map((item) => {
      if (item.kind !== "current") {
        return item;
      }

      return {
        ...item,
        designation: employee?.designation || item.designation,
        department: employee?.department || item.department,
        company: employee?.company || item.company,
        location: employee?.location || item.location,
        employeeType: employee?.employeeType || item.employeeType,
        grade: employee?.grade || item.grade,
        joiningDate: employee?.joiningDate || item.joiningDate,
        reportingManager:
          employee?.reportingManager || item.reportingManager,
      };
    });
  }, [employee]);

  /* -------------------------------------------------------
     FILTER HANDLER
  ------------------------------------------------------- */

  const updateHistoryFilter = (name, value) => {
    let updatedValue = value;

    if (value?.target) {
      updatedValue = value.target.value;
    } else if (value && typeof value === "object") {
      updatedValue = value.value ?? value.date ?? "";
    }

    setHistoryFilters((previous) => ({
      ...previous,
      [name]: updatedValue,
    }));
  };

  /* -------------------------------------------------------
     FILTERED EMPLOYMENT RECORDS
  ------------------------------------------------------- */

  const filteredEmploymentData = useMemo(() => {
    const fromDate = parseEmploymentDate(historyFilters.fromDate);
    const toDate = parseEmploymentDate(historyFilters.toDate);

    return records.filter((item) => {
      // Filter by employment type
      if (
        historyFilters.eventType !== "all" &&
        item.kind !== historyFilters.eventType
      ) {
        return false;
      }

      const joiningDate = parseEmploymentDate(item.joiningDate);
      const relievingDate =
        item.relievingDate === "Present"
          ? new Date()
          : parseEmploymentDate(item.relievingDate);

      // Date range filtering
      if (fromDate && relievingDate && relievingDate < fromDate) {
        return false;
      }

      if (toDate && joiningDate && joiningDate > toDate) {
        return false;
      }

      return true;
    });
  }, [records, historyFilters]);

  /* -------------------------------------------------------
     EXPAND / COLLAPSE
  ------------------------------------------------------- */

  const toggleEmployment = (id) => {
    setExpandedEmployment((previous) => (previous === id ? null : id));
  };

  /* -------------------------------------------------------
     FILTER OPTIONS
  ------------------------------------------------------- */

  const eventTypeOptions = [
    { label: "All Employment", value: "all" },
    { label: "Current Employment", value: "current" },
    { label: "Previous Employment", value: "previous" },
    { label: "Transfer", value: "transfer" },
  ];

  /* -------------------------------------------------------
     CLEAR FILTERS
  ------------------------------------------------------- */

  const clearFilters = () => {
    setHistoryFilters({
      fromDate: "",
      toDate: "",
      eventType: "all",
    });
  };

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="employment-history-page">
      <div className="emp-page-content">
        {/* EMPLOYEE HEADER */}

        <div className="emp-employee-header">
          <div className="emp-employee-avatar">
            {getEmployeeInitials(employeeName)}
          </div>

          <div className="emp-employee-details">
            <div className="emp-employee-name">
              <span>{employeeName}</span>

              <span className="emp-employee-id">{employeeId}</span>
            </div>

            <div className="emp-employee-meta">
              {employeeDesignation}
            </div>
          </div>

          <div className="emp-employee-actions">
            {onBackToList && (
              <FormButton
                type="button"
                variant="secondary"
                onClick={onBackToList}
              >
                <FiArrowLeft size={14} />
                Back
              </FormButton>
            )}
          </div>
        </div>
        {/* EMPLOYMENT PANEL */}

        <div className="emp-panel">
          <div className="emp-history-heading">
            <div>
              <h2>Employee History Timeline</h2>

              <p>
                Review your employment journey and previous work details.
              </p>
            </div>

            <span className="emp-history-count">
              {filteredEmploymentData.length} Records
            </span>
          </div>

          {/* FILTERS */}

          <div className="emp-history-filters">
            <div className="emp-history-filter-date">
              <DynamicCalendar
                label="From Date"
                placeholder="Select From Date"
                value={historyFilters.fromDate}
                onChange={(value) =>
                  updateHistoryFilter("fromDate", value)
                }
              />
            </div>

            <div className="emp-history-filter-date">
              <DynamicCalendar
                label="To Date"
                placeholder="Select To Date"
                value={historyFilters.toDate}
                onChange={(value) =>
                  updateHistoryFilter("toDate", value)
                }
              />
            </div>

            <div className="emp-history-filter-type">
              <FormSelect
                label="Event Type"
                name="eventType"
                value={historyFilters.eventType}
                options={eventTypeOptions}
                onChange={(value) =>
                  updateHistoryFilter("eventType", value)
                }
              />
            </div>
          </div>

          {/* TIMELINE */}

          {filteredEmploymentData.length > 0 ? (
            <div className="emp-timeline">
              {filteredEmploymentData.map((item) => (
                <EmploymentCard
                  key={item.id}
                  item={item}
                  isExpanded={expandedEmployment === item.id}
                  onToggle={() => toggleEmployment(item.id)}
                />
              ))}
            </div>
          ) : (
            <div className="emp-history-empty">
              <FiSearch />

              <p>No employment records found for the selected filters.</p>

              <FormButton
                type="button"
                variant="outline"
                onClick={clearFilters}
              >
                Clear Filters
              </FormButton>
            </div>
          )}
        </div>

        {/* INFORMATION NOTE */}

        <div className="emp-information-note">
          <span className="emp-information-icon">
            <FiInfo size={12} />
          </span>

          <p>
            The employment details displayed above are maintained as part
            of your employee record. Please contact HR if any information
            needs to be corrected.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Employment;