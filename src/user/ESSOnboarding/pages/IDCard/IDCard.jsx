
import React from "react";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiCreditCard,
  FiShield,
  FiUserCheck,
  FiSmartphone,
  FiAward,
} from "react-icons/fi";

import "./IDCard.css";
import FormButton from "../../../../common/components/Form/FormButton";

// =====================================================
// DEFAULT EMPLOYEE DATA
// =====================================================

const defaultEmployeeData = {
  name: "Jordan Domsky",
  designation: "Director",
  employeeId: "TS001",
  emergencyNumber: "987654321",
  bloodGroup: "A +ve",
  logo: "/images/id-card/Trilliant Software Logo.png",
  employeePhoto: "/images/id-card/Employee.jpg",
  background: "/images/id-card/Trilliant_ID_BG.jpg",
  joiningDate: "01 November 2024",
  department: "Management",
  cardStatus: "Active",
};

// =====================================================
// EMPLOYEE ID CARD COMPONENT
// =====================================================

const IDCard = ({
  employeeData: employeeDetails,
  onBackToList,
  onBack,
}) => {
  const employeeData = {
    ...defaultEmployeeData,
    ...(employeeDetails || {}),
  };

  // EMPLOYEE HEADER DATA
  const employeeName = employeeData.name || "Employee";
  const employeeId = employeeData.employeeId || "";
  const employeeDesignation = employeeData.designation || "";

  // GET EMPLOYEE INITIALS
  const getEmployeeInitials = (name = "") => {
    return name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("");
  };

  // PRINT ID CARD
  const handlePrint = () => {
    window.print();
  };

  // DOWNLOAD ID CARD
  const handleDownload = () => {
    window.print();
  };

  // BACK NAVIGATION
  const handleBack = () => {
    if (onBackToList) {
      onBackToList();
    } else if (onBack) {
      onBack();
    } else {
      window.history.back();
    }
  };

  return (
    <div className="employee-id-page">
      {/* MAIN CONTENT */}
      <div className="id-page-content">

        {/* =================================================
            EMPLOYEE HEADER
        ================================================= */}

        <div className="emp-employee-header">

          {/* EMPLOYEE INITIALS */}
          <div className="emp-employee-avatar">
            {getEmployeeInitials(employeeName)}
          </div>

          {/* EMPLOYEE DETAILS */}
          <div className="emp-employee-details">

            <div className="emp-employee-name">
              <span>{employeeName}</span>

              {employeeId && (
                <span className="emp-employee-id">
                  {employeeId}
                </span>
              )}
            </div>

            <div className="emp-employee-meta">
              {employeeDesignation}
            </div>

          </div>

          {/* HEADER ACTIONS */}
          <div className="emp-employee-actions">
            {(onBackToList || onBack) && (
              <FormButton
                type="button"
                variant="secondary"
                onClick={handleBack}
              >
                <FiArrowLeft size={14} />
                Back
              </FormButton>
            )}
          </div>

        </div>

        {/* =================================================
            HERO SECTION - LEFT CONTENT + ACTUAL ID CARD
        ================================================= */}

        <section className="id-hero-section">

          {/* LEFT: HERO CONTENT */}
          <div className="id-hero-content">

            <span className="id-hero-eyebrow">
              <FiShield />
              YOUR DIGITAL IDENTITY
            </span>

            <h2>
              Your identity.
              <span>Always with you.</span>
            </h2>

            <p className="id-hero-description">
              Your employee ID card is your official identity
              within the organization. Access your identification
              details whenever you need them.
            </p>

            <div className="id-hero-features">

              <div className="id-hero-feature">
                <div className="id-feature-icon blue">
                  <FiUserCheck />
                </div>

                <div>
                  <strong>Verified Identity</strong>
                  <span>
                    Your official employee identification
                  </span>
                </div>
              </div>

              <div className="id-hero-feature">
                <div className="id-feature-icon purple">
                  <FiSmartphone />
                </div>

                <div>
                  <strong>Digital Access</strong>
                  <span>
                    Keep your ID available whenever required
                  </span>
                </div>
              </div>

              <div className="id-hero-feature">
                <div className="id-feature-icon green">
                  <FiAward />
                </div>

                <div>
                  <strong>Company Identity</strong>
                  <span>
                    Your connection with the organization
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT: ACTUAL EMPLOYEE ID CARD */}
          <div className="id-hero-visual">

            <div className="id-visual-decoration id-decoration-one" />
            <div className="id-visual-decoration id-decoration-two" />

            <div className="id-preview-card-column">

              <div className="id-preview-card-topline">
                <span>
                  <FiCreditCard />
                  Your official ID
                </span>

                <span className="id-mini-status">
                  <FiCheckCircle />
                  Active
                </span>
              </div>

              <div className="id-card-stage">

                <div className="id-card-glow" />

                <div
                  className="trilliantID"
                  style={{
                    backgroundImage: `url("${employeeData.background}")`,
                  }}
                >

                  {/* COMPANY HEADER */}
                  <div className="trilliantTop">
                    <div className="logoBox">
                      <img
                        src={employeeData.logo}
                        alt="Company Logo"
                      />
                    </div>
                  </div>

                  {/* EMPLOYEE PHOTO */}
                  <div className="employeeCircle">
                    <img
                      src={employeeData.employeePhoto}
                      alt={employeeName}
                    />
                  </div>

                  {/* EMPLOYEE NAME */}
                  <div className="empName">
                    {employeeName}
                  </div>

                  {/* DESIGNATION */}
                  <div className="empDesignation">
                    {employeeDesignation}
                  </div>

                  {/* EMPLOYEE DETAILS */}
                  <div className="empDetails">

                    <div className="detailRow">
                      <div className="detailLabel">
                        Employee ID
                      </div>
                      <div className="colon">:</div>
                      <div className="detailValue">
                        {employeeData.employeeId}
                      </div>
                    </div>

                    <div className="detailRow">
                      <div className="detailLabel">
                        Emergency No.
                      </div>
                      <div className="colon">:</div>
                      <div className="detailValue">
                        {employeeData.emergencyNumber}
                      </div>
                    </div>

                    <div className="detailRow">
                      <div className="detailLabel">
                        Blood Group
                      </div>
                      <div className="colon">:</div>
                      <div className="detailValue">
                        {employeeData.bloodGroup}
                      </div>
                    </div>

                  </div>
                </div>
              </div>

              <div className="id-card-caption">
                <FiCheckCircle />
                <span>
                  This is your official digital employee ID card.
                </span>
              </div>

            </div>
          </div>
        </section>

        {/* =================================================
            ACTION SECTION
        ================================================= */}

        <div className="id-action-section">

          <div className="id-action-info">
            <h6>Need a copy of your ID card?</h6>

            <p>
              Print your card or save it as a PDF for future reference.
            </p>
          </div>

          <div className="id-action-buttons">

            <FormButton
              type="button"
              variant="primary"
              onClick={handleDownload}
            >
              Download PDF
            </FormButton>

            <FormButton
              type="button"
              variant="secondary"
              onClick={handlePrint}
            >
              Print ID Card
            </FormButton>

          </div>
        </div>

      </div>
    </div>
  );
};

export default IDCard;
