
import React from "react";
import {
  FiBriefcase,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiUsers,
  FiArrowLeft,
  FiInfo,
} from "react-icons/fi";

import FormButton from "../../../../common/components/Form/FormButton";

import "./ReportingDetails.css";

/* =========================================================
   SAMPLE MANAGER DATA
========================================================= */

const managerDetails = {
  name: "Dominic Rodrigues",
  employeeId: "2",
  designation: "Technical Lead",
  department: "Information Technology",
  email: "dominic.rodrigues@company.com",
  phone: "+91 98765 43210",
  location: "Pune, Maharashtra",
};

/* =========================================================
   MODULE-WISE APPROVAL DATA
========================================================= */

const approvalManagers = [
  {
    id: 1,
    module: "Attendance",
    level1: {
      name: "Aaliya Bagwan",
      employeeId: "104",
    },
    level2: {
      name: "Dominic Rodrigues",
      employeeId: "2",
    },
  },
  {
    id: 2,
    module: "Leave",
    level1: {
      name: "Aaliya Bagwan",
      employeeId: "104",
    },
    level2: {
      name: "Dominic Rodrigues",
      employeeId: "2",
    },
  },
  {
    id: 3,
    module: "Loan",
    level1: {
      name: "Aaliya Bagwan",
      employeeId: "104",
    },
    level2: {
      name: "Dominic Rodrigues",
      employeeId: "2",
    },
  },
  {
    id: 4,
    module: "Reimbursement",
    level1: {
      name: "Aaliya Bagwan",
      employeeId: "104",
    },
    level2: {
      name: "Dominic Rodrigues",
      employeeId: "2",
    },
  },
  {
    id: 5,
    module: "Talent Acquisition ATS",
    level1: {
      name: "Aaliya Bagwan",
      employeeId: "104",
    },
    level2: {
      name: "Dominic Rodrigues",
      employeeId: "2",
    },
  },
];

/* =========================================================
   HELPER
========================================================= */

const getInitials = (name) => {
  if (!name) return "NA";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

/* =========================================================
   MANAGER INFORMATION ITEM
========================================================= */

const ManagerInfoItem = ({ icon: Icon, label, value, href }) => {
  const content = (
    <>
      <span className="rm-info-icon">
        <Icon size={14} />
      </span>

      <span className="rm-info-content">
        <small>{label}</small>
        <strong>{value || "-"}</strong>
      </span>
    </>
  );

  return href ? (
    <a className="rm-info-item" href={href}>
      {content}
    </a>
  ) : (
    <div className="rm-info-item">{content}</div>
  );
};

/* =========================================================
   APPROVAL PERSON
========================================================= */

const ApprovalPerson = ({ person }) => (
  <div className="rm-approval-person">
    <span className="rm-approval-avatar">
      {getInitials(person.name)}
    </span>

    <div className="rm-approval-person-details">
      <strong>{person.name}</strong>
      <small>Employee ID: {person.employeeId}</small>
    </div>
  </div>
);

/* =========================================================
   MAIN COMPONENT
========================================================= */

const ReportingDetails = ({
  employee = {},
  onBackToList,
}) => {
  /* -------------------------------------------------------
     EMPLOYEE INFORMATION
  ------------------------------------------------------- */

  const employeeName =
    employee?.fullName ||
    employee?.name ||
    "Mr. Krishna";

  const employeeId =
    employee?.employeeCode ||
    employee?.empCode ||
    employee?.employeeId ||
    "TS012";

  const employeeDesignation =
    employee?.designation ||
    "Software Developer - UI/UX";

  /* -------------------------------------------------------
     BACK HANDLER
  ------------------------------------------------------- */

  const handleBack = () => {
    if (typeof onBackToList === "function") {
      onBackToList();
      return;
    }

    window.history.back();
  };

  /* -------------------------------------------------------
     RENDER
  ------------------------------------------------------- */

  return (
    <div className="reporting-manager-page">
      <div className="rm-page-content">

        {/* =================================================
            EMPLOYEE HEADER
        ================================================= */}

        <div className="rm-employee-header">
          <div className="rm-employee-avatar">
            {getInitials(employeeName)}
          </div>

          <div className="rm-employee-details">
            <div className="rm-employee-name">
              <span>{employeeName}</span>

              <span className="rm-employee-id">
                {employeeId}
              </span>
            </div>

            <div className="rm-employee-meta">
              {employeeDesignation}
            </div>
          </div>

          <div className="rm-employee-actions">
            <FormButton
              type="button"
              variant="secondary"
              onClick={handleBack}
            >
              <FiArrowLeft size={14} />
              Back
            </FormButton>
          </div>
        </div>

        {/* =================================================
            MANAGER DETAILS
        ================================================= */}

        <section className="rm-panel">

          <div className="rm-panel-heading">
            <div>
              <h3>My Reporting Manager</h3>
              <p>
                Details of the manager you currently report to.
              </p>
            </div>

            <span className="rm-manager-status">
              <span className="rm-status-dot" />
              Primary Manager
            </span>
          </div>

          {/* MANAGER PROFILE */}

          <div className="rm-manager-profile">

            <div className="rm-manager-identity">
              <div className="rm-manager-avatar">
                {getInitials(managerDetails.name)}
              </div>

              <div className="rm-manager-name-details">
                <h3>{managerDetails.name}</h3>

                <div className="rm-manager-designation">
                  <FiBriefcase size={13} />
                  <span>{managerDetails.designation}</span>
                </div>

                <span className="rm-manager-employee-id">
                  Employee ID: {managerDetails.employeeId}
                </span>
              </div>
            </div>

            <div className="rm-manager-divider" />

            {/* MANAGER CONTACT DETAILS */}

            <div className="rm-manager-information">

              <ManagerInfoItem
                icon={FiMail}
                label="Email Address"
                value={managerDetails.email}
                href={`mailto:${managerDetails.email}`}
              />

              <ManagerInfoItem
                icon={FiPhone}
                label="Contact Number"
                value={managerDetails.phone}
                href={`tel:${managerDetails.phone.replace(/\s/g, "")}`}
              />

              <ManagerInfoItem
                icon={FiUsers}
                label="Department"
                value={managerDetails.department}
              />

              <ManagerInfoItem
                icon={FiMapPin}
                label="Work Location"
                value={managerDetails.location}
              />

            </div>
          </div>
        </section>

        {/* =================================================
            MODULE-WISE APPROVAL MANAGERS
        ================================================= */}

        <section className="rm-panel rm-approval-panel">

          <div className="rm-panel-heading">
            <div>
              <h3>Module-wise Reporting Managers</h3>
              <p>
                Approval managers assigned to different HR modules.
              </p>
            </div>

            <span className="rm-approval-count">
              {approvalManagers.length} Modules
            </span>
          </div>

          {/* APPROVAL TABLE */}

          <div className="rm-table-wrapper">
            <table className="rm-approval-table">
              <thead>
                <tr>
                  <th>HR Module</th>
                  <th>Level 1 Approval</th>
                  <th>Level 2 Approval</th>
                </tr>
              </thead>

              <tbody>
                {approvalManagers.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="rm-module-name">
                        {item.module}
                      </div>
                    </td>

                    <td>
                      <ApprovalPerson person={item.level1} />
                    </td>

                    <td>
                      <ApprovalPerson person={item.level2} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* INFORMATION NOTE */}

          <div className="rm-information-note">
            <span className="rm-information-icon">
              <FiInfo size={12} />
            </span>

            <p>
              Approval managers are assigned based on the organization's
              configured approval workflow for each HR module.
            </p>
          </div>

        </section>
      </div>
    </div>
  );
};

export default ReportingDetails;
