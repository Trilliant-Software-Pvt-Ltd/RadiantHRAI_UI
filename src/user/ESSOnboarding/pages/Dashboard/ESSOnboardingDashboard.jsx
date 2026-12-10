import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  FiUser,
  FiBriefcase,
  FiUsers,
  FiMonitor,
  FiDollarSign,
  FiCheckCircle,
  FiChevronRight,
  FiCalendar,
  FiSmile,
  FiZap,
  FiArrowRight,
  FiEdit2,
  FiFileText,
  FiAward,
} from "react-icons/fi";

import AttendanceDashboard from "../../../me/pages/Attendance/AttendanceDashboard";
import "./ESSOnboardingDashboard.css";

import ESSDocument from "../Document/ESSDocument";
import Address from "../Address/Address";
import Bank from "../Bank/Bank";
import Nominee from "../Nominee/Nominee";
import Personal from "../Personal/Personal";
import ServiceDetails from "../ServiceDetails/ServiceDetails";
import ITProvisioning from "../ITProvisioning/ITProvisioning";
import Increment from "../History/Increment";
import Employment from "../History/Employment";
import ReportingDetails from "../ReportingDetails/ReportingDetails";
import Payslip from "../Payslip/Payslip";
import IDCard from "../IDCard/IDCard";

// =====================================================
// GET LOGGED-IN EMPLOYEE
// =====================================================

const getLoggedInEmployee = () => {
  let storedUser = {};
  let authData = {};

  try {
    storedUser = JSON.parse(sessionStorage.getItem("user") || "{}");
    authData = JSON.parse(sessionStorage.getItem("auth") || "{}");
  } catch (error) {
    console.error("Unable to read logged-in employee details:", error);
  }

  const user = Object.keys(storedUser).length
    ? storedUser
    : authData?.user || {};

  const employeeId =
    user?.EmployeeID ||
    user?.employeeId ||
    user?.empId ||
    sessionStorage.getItem("employeeId") ||
    "";

  const employeeName =
    user?.EmployeeName ||
    user?.employeeName ||
    user?.name ||
    user?.Name ||
    "Employee";

  return {
    ...user,

    id: user?.id || employeeId,
    empId: employeeId,
    employeeId,
    EmployeeID: employeeId,

    name: employeeName,
    EmployeeName: employeeName,

    sourceID:
      user?.sourceID ||
      user?.SourceID ||
      sessionStorage.getItem("sourceID") ||
      "",

    designation:
      user?.designation ||
      user?.Designation ||
      user?.designationName ||
      "",
  };
};

// =====================================================
// ONBOARDING STEPS
// =====================================================

const onboardingSteps = [
  {
    id: 1,
    label: <>Personal</>,
    icon: <FiUser />,
  },
  {
    id: 2,
    label: <>Family</>,
    icon: <FiBriefcase />,
  },
  {
    id: 3,
    label: <>ID Card</>,
    icon: <FiUsers />,
  },
  {
    id: 4,
    label: <>Service Details</>,
    icon: <FiMonitor />,
  },
  {
    id: 5,
    label: <>History</>,
    icon: <FiDollarSign />,
  },
  {
    id: 6,
    label: <>You're All Set!</>,
    icon: <FiCheckCircle />,
  },
];

// =====================================================
// ONBOARDING JOURNEY TASKS
// =====================================================

const journeyTasksByStep = {
  1: [
    {
      id: 1,
      title: "Update Your Personal Information",
      description: "Keep your profile up to date",
      action: "View",
      completed: true,
      route: "/ess-onboarding/personal",
    },
    {
      id: 2,
      title: "Complete HR Documents",
      description: "Share required documents",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/documents",
    },
    {
      id: 3,
      title: "Set Your Preferences",
      description: "Choose language, timezone & more",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/preferences",
    },
  ],

  2: [
    {
      id: 1,
      title: "Nominee",
      description: "Add or update your nominee details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/nominee",
    },
    {
      id: 2,
      title: "Address",
      description: "Add or update your address details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/address",
    },
    {
      id: 3,
      title: "Bank Details",
      description: "Add or update your bank account details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/bank",
    },
  ],

  3: [],

  4: [
    {
      id: 1,
      title: "Service Details",
      description: "View your service details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/service-details",
    },
    {
      id: 2,
      title: "IT Provisioning",
      description: "View your IT provisioning details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/it-provisioning",
    },
  ],

  5: [
    {
      id: 1,
      title: "Increment",
      description: "View your increment details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/increment",
    },
    {
      id: 2,
      title: "Employment",
      description: "View your employment details",
      action: "Start",
      completed: false,
      route: "/ess-onboarding/employment",
    },
  ],

  6: [],
};

// =====================================================
// TIMELINE
// =====================================================

const timelineItems = [
  {
    id: 1,
    title: "Today",
    description: "Complete your profile and HR formalities",
    status: "current",
  },
  {
    id: 2,
    title: "Tomorrow",
    description: "Manager alignment & team introduction",
    status: "upcoming",
  },
  {
    id: 3,
    title: "Next Week",
    description: "IT setup & system access",
    status: "upcoming",
  },
  {
    id: 4,
    title: "Final Step",
    description: "Payroll setup & welcome kit",
    status: "upcoming",
  },
];

// =====================================================
// QUICK ACCESS
// =====================================================

const quickAccessItems = [
  {
    id: 1,
    title: "Reporting Manager",
    description: "Team Setup, Goals, Approval",
    icon: <FiUsers />,
    color: "purple",
    formId: "reporting-details",
  },
  {
    id: 2,
    title: "History",
    description: "Increment & Employment history",
    icon: <FiUser />,
    color: "blue",
    formId: "increment",
  },
  {
    id: 3,
    title: "IT",
    description: "Access, Tools, Device Setup",
    icon: <FiMonitor />,
    color: "green",
    formId: "it-provisioning",
  },
  {
    id: 4,
    title: "Payslip",
    description: "Salary, Benefits, Tax Info",
    icon: <FiDollarSign />,
    color: "orange",
    formId: "payslip",
  },
  {
    id: 5,
    title: "Attendance",
    description: "Attendance, Leave, Self Service",
    icon: <FiBriefcase />,
    color: "teal",
    route: "/me",
  },
];

// =====================================================
// COMPONENT
// =====================================================

function ESSOnboardingDashboard() {
  const [isProfileImageLoaded, setIsProfileImageLoaded] = useState(true);
  const [profileImage, setProfileImage] = useState("/images/user.jpg");
  const profileImageInputRef = useRef(null);

  const [activeStep, setActiveStep] = useState(1);
  const [activeForm, setActiveForm] = useState(null);

  const [loggedInEmployee] = useState(getLoggedInEmployee);

  const navigate = useNavigate();
  const location = useLocation();

  const employeeName = loggedInEmployee?.name || "Employee";

  // Progress is 100% on the final step.
  const overallProgress = activeStep === 6 ? 100 : 20;

  // ===================================================
  // PROFILE PHOTO HANDLERS
  // ===================================================

  const handleProfileImageClick = () => {
    profileImageInputRef.current?.click();
  };

  const handleProfileImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      return;
    }

    const imageUrl = URL.createObjectURL(file);

    setProfileImage((previousImage) => {
      if (previousImage.startsWith("blob:")) {
        URL.revokeObjectURL(previousImage);
      }

      return imageUrl;
    });

    setIsProfileImageLoaded(true);
    event.target.value = "";
  };

  // ===================================================
  // CLEANUP PROFILE IMAGE URL
  // ===================================================

  useEffect(() => {
    return () => {
      if (profileImage.startsWith("blob:")) {
        URL.revokeObjectURL(profileImage);
      }
    };
  }, [profileImage]);

  // ===================================================
  // HANDLE NAVIGATION STATE
  // ===================================================

  useEffect(() => {
    const requestedForm = location.state?.activeForm;

    if (requestedForm) {
      setActiveForm(requestedForm);

      navigate(
        {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
        {
          replace: true,
          state: null,
        }
      );
    }
  }, [location, navigate]);

  // ===================================================
  // JOURNEY TASK CLICK
  // ===================================================

  const handleTaskClick = (task) => {
    if (task.route === "/ess-onboarding/personal") {
      setActiveForm("personal");
    } else if (task.route === "/ess-onboarding/documents") {
      setActiveForm("documents");
    } else if (task.route === "/ess-onboarding/nominee") {
      setActiveForm("nominee");
    } else if (task.route === "/ess-onboarding/address") {
      setActiveForm("address");
    } else if (task.route === "/ess-onboarding/bank") {
      setActiveForm("bank");
    } else if (task.route === "/ess-onboarding/service-details") {
      setActiveForm("service-details");
    } else if (task.route === "/ess-onboarding/it-provisioning") {
      setActiveForm("it-provisioning");
    } else if (task.route === "/ess-onboarding/increment") {
      setActiveForm("increment");
    } else if (task.route === "/ess-onboarding/employment") {
      setActiveForm("employment");
    } else {
      console.info(
        "Onboarding section will be available soon:",
        task.section || task.route
      );
    }
  };

  const activeJourneyTasks = journeyTasksByStep[activeStep] || [];

  // ===================================================
  // OPEN QUICK ACCESS FORM
  // ===================================================

  const handleQuickAccessClick = (item) => {
    if (item.route) {
      navigate(item.route);
      return;
    }

    if (item.formId) {
      setActiveForm(item.formId);
    }
  };

  // ===================================================
  // BACK TO ESS DASHBOARD
  // ===================================================

  const handleBackToDashboard = () => {
    setActiveForm(null);
  };

  // ===================================================
  // RENDER SELECTED EXISTING FORM
  // ===================================================

  const renderActiveForm = () => {
    const commonProps = {
      employee: loggedInEmployee,
      onBackToList: handleBackToDashboard,
    };

    switch (activeForm) {
      case "documents":
        return <ESSDocument {...commonProps} />;

      case "personal":
        return <Personal {...commonProps} />;

      case "nominee":
        return <Nominee {...commonProps} />;

      case "bank":
        return <Bank {...commonProps} />;

      case "address":
        return <Address {...commonProps} />;

      case "id-card":
        return <IDCard {...commonProps} />;

      case "service-details":
        return <ServiceDetails {...commonProps} />;

      case "it-provisioning":
        return <ITProvisioning {...commonProps} />;

      case "increment":
        return <Increment {...commonProps} />;

      case "employment":
        return <Employment {...commonProps} />;

      case "reporting-details":
        return <ReportingDetails {...commonProps} />;

      case "payslip":
        return <Payslip {...commonProps} />;

      case "attendance-dashboard":
        return <AttendanceDashboard {...commonProps} />;

      default:
        return null;
    }
  };

  // ===================================================
  // SHOW SELECTED FORM
  // ===================================================

  if (activeForm) {
    return (
      <div className="ess-onboarding-page">
        {renderActiveForm()}
      </div>
    );
  }

  // ===================================================
  // ESS ONBOARDING DASHBOARD
  // ===================================================

  return (
    <div className="ess-onboarding-page">
      {/* WELCOME BANNER */}

      <section className="ess-welcome-banner">
        <div className="ess-welcome-profile">
          <div className="ess-profile-image-wrap">
            {isProfileImageLoaded ? (
              <img
                src={profileImage}
                alt="Employee profile"
                onError={() => setIsProfileImageLoaded(false)}
              />
            ) : (
              <div className="ess-profile-fallback">
                <FiUser />
              </div>
            )}

            <input
              type="file"
              ref={profileImageInputRef}
              accept="image/*"
              hidden
              onChange={handleProfileImageChange}
            />

            <button
              type="button"
              className="ess-profile-edit"
              aria-label="Edit profile photo"
              title="Change profile photo"
              onClick={handleProfileImageClick}
            >
              <FiEdit2 />
            </button>
          </div>
        </div>

        <div className="ess-welcome-content">
          <h1>
            Hello {employeeName}! <span>👋</span>
          </h1>

          <p>
            Welcome to RadiantHR! Let's complete your onboarding
            <br className="ess-desktop-break" />
            steps and get you ready for an amazing journey ahead.
          </p>

          <div className="ess-overall-progress">
            <strong>Overall Progress</strong>

            <div className="ess-progress-track">
              <span style={{ width: `${overallProgress}%` }} />
            </div>

            <strong>{overallProgress}%</strong>
          </div>
        </div>

        <div className="ess-welcome-tagline">
          Grow · Belong · Thrive
          <span />
        </div>
      </section>

      {/* ONBOARDING STEP TRACKER */}

      <section
        className="ess-step-tracker"
        aria-label="Onboarding progress"
      >
        {onboardingSteps.map((step) => (
          <div
            className={`ess-step-item ${
              activeStep === step.id ? "active" : "upcoming"
            }`}
            key={step.id}
            role="tab"
            tabIndex={0}
            aria-selected={activeStep === step.id}
            onClick={() => {
              if (step.id === 3) {
                setActiveForm("id-card");
              } else {
                setActiveStep(step.id);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();

                if (step.id === 3) {
                  setActiveForm("id-card");
                } else {
                  setActiveStep(step.id);
                }
              }
            }}
          >
            <div className="ess-step-circle">
              {step.icon}
              <small>{step.id}</small>
            </div>

            <div className="ess-step-label">{step.label}</div>
          </div>
        ))}
      </section>

      {/* MAIN DASHBOARD CONTENT */}

      <div className="ess-dashboard-content">
        {/* LEFT CONTENT */}

        <div className="ess-dashboard-left">
          {/* ONBOARDING JOURNEY */}

          <section className="ess-journey-card">
            <div className="ess-journey-heading">
              <div className="ess-heading-number">{activeStep}</div>

              <div className="ess-journey-heading-text">
                <h2>Your Onboarding Journey</h2>
                <p>
                  {activeStep === 6
                    ? "Congratulations on completing your onboarding journey."
                    : "Complete the following tasks to move to the next step."}
                </p>
              </div>

              <span className="ess-step-count">
                Step {activeStep} of 6
              </span>
            </div>

            <div
              className={`ess-journey-body ${
                activeStep === 6 ? "completed" : ""
              }`}
            >
              {activeStep !== 6 && (
                <div className="ess-journey-illustration">
                  <img
                    src="/images/onboarding-illustration.png"
                    alt="Employee onboarding illustration"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <div className="ess-task-list">
                {activeJourneyTasks.length > 0 ? (
                  activeJourneyTasks.map((task) => (
                    <div className="ess-task-row" key={task.id}>
                      <div
                        className={`ess-task-check ${
                          task.completed ? "completed" : ""
                        }`}
                      >
                        {task.completed && <FiCheckCircle />}
                      </div>

                      <div className="ess-task-info">
                        <strong>{task.title}</strong>
                        <span>{task.description}</span>
                      </div>

                      <button
                        type="button"
                        className={`ess-task-action ${
                          task.completed ? "view" : ""
                        }`}
                        onClick={() => handleTaskClick(task)}
                      >
                        {task.action}
                        {task.completed && <FiChevronRight />}
                      </button>
                    </div>
                  ))
                ) : activeStep === 6 ? (
                  <div className="ess-completion-card">
                    <div className="ess-completion-icon">
                      <FiCheckCircle />
                    </div>

                    <span className="ess-completion-label">
                      ONBOARDING COMPLETED
                    </span>

                    <h3>You're All Set!</h3>

                    <p className="ess-completion-description">
                      Your onboarding journey is complete. Welcome aboard!
                      We're excited to have you as part of the RadiantHR
                      family.
                    </p>

                    <div className="ess-completion-stats">
                      <div className="ess-completion-stat">
                        <div className="ess-completion-stat-icon">
                          <FiUser />
                        </div>
                        <div>
                          <strong>Profile Ready</strong>
                          <span>Your employee details are ready.</span>
                        </div>
                      </div>

                      <div className="ess-completion-stat">
                        <div className="ess-completion-stat-icon">
                          <FiFileText />
                        </div>
                        <div>
                          <strong>Onboarding Complete</strong>
                          <span>Your onboarding journey is complete.</span>
                        </div>
                      </div>
                    </div>

                    <div className="ess-completion-next">
                      <div className="ess-completion-next-icon">
                        <FiAward />
                      </div>

                      <div>
                        <strong>What's next?</strong>
                        <span>
                          Explore your employee dashboard, attendance,
                          payslips and other self-service features.
                        </span>
                      </div>
                    </div>

                    <div className="ess-completion-welcome">
                      <span>Grow</span>
                      <i />
                      <span>Belong</span>
                      <i />
                      <span>Thrive</span>
                    </div>
                  </div>
                ) : (
                  <div className="ess-task-row">
                    <div className="ess-task-info">
                      <strong>ID Card</strong>
                      <span>
                        View your official employee identity card.
                      </span>
                    </div>

                    <button
                      type="button"
                      className="ess-task-action"
                      onClick={() => setActiveForm("id-card")}
                    >
                      View <FiChevronRight />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* QUICK ACCESS */}

          <section className="ess-quick-access">
            <div className="ess-quick-heading">
              <FiZap />
              <h2>Quick Access</h2>
            </div>

            <div className="ess-quick-grid">
              {quickAccessItems.map((item) => (
                <button
                  type="button"
                  className={`ess-quick-card ${item.color}`}
                  key={item.id}
                  onClick={() => handleQuickAccessClick(item)}
                >
                  <div className="ess-quick-icon">
                    {item.icon}
                  </div>

                  <div className="ess-quick-info">
                    <strong>
                      {item.title}
                      <span>{item.subtitle}</span>
                    </strong>

                    <small>{item.description}</small>
                  </div>

                  <span className="ess-quick-arrow">
                    <FiArrowRight />
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT TIMELINE */}

        <aside className="ess-dashboard-right">
          <section className="ess-timeline-card">
            <div className="ess-timeline-heading">
              <FiCalendar />
              <h2>Your Onboarding Timeline</h2>
            </div>

            <div className="ess-timeline-list">
              {timelineItems.map((item) => (
                <div
                  className={`ess-timeline-item ${item.status}`}
                  key={item.id}
                >
                  <span className="ess-timeline-dot" />

                  <div className="ess-timeline-info">
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* HELP CARD */}

            <div className="ess-help-card">
              <div className="ess-help-icon">
                <FiSmile />
              </div>

              <div>
                <strong>Need Help?</strong>
                <p>Our team is here for you!</p>

                <button
                  type="button"
                  onClick={() =>
                    (window.location.href = "mailto:hr@radianthr.com")
                  }
                >
                  Contact HR <FiArrowRight />
                </button>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default ESSOnboardingDashboard;