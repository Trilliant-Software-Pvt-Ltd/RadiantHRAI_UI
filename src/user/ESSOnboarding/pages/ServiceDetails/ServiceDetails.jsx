import { useState } from "react";
import {
  FiShield,
  FiLock,
  FiSend,
  FiInfo,
  FiUser,
  FiBarChart2,
  FiCalendar,
  FiBriefcase,
  FiCheckCircle,
  FiArrowLeft,
  FiSave,
} from "react-icons/fi";

import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormButton from "../../../../common/components/Form/FormButton";
import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch";
import Toast from "../../../../common/components/Popups/Toast";

import "./ServiceDetails.css";

const DEFAULT_QUESTIONS = [
  { value: "school", label: "What is your school name?" },
  { value: "mother", label: "What is your mother's maiden name?" },
  { value: "city", label: "What is your birth city?" },
  { value: "pet", label: "What was your first pet's name?" },
  { value: "friend", label: "What is your childhood friend's name?" },
];

const ServiceDetails = ({
  employee,
  onBackToList,
  onSave,
  onSendResetLink,
  securityQuestions = DEFAULT_QUESTIONS,
}) => {
  const [securityQuestion, setSecurityQuestion] = useState("school");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);

  const employeeName = employee?.name || "Mr. Shubham";
  const employeeNo = employee?.empId || "1521";
  const employeeDesignation =
    employee?.designation || "Accounts Executive - Administration";

  const employeeInformation = `${employee?.title ? `${employee.title} ` : ""}${employeeName}`;

  const handleQuestionChange = (value) => {
    const selectedValue =
      value?.target?.value !== undefined ? value.target.value : value;

    setSecurityQuestion(selectedValue);

    if (selectedValue) {
      setErrors((previous) => ({
        ...previous,
        securityQuestion: "",
      }));
    }
  };

  const handleAnswerChange = (event) => {
    setSecurityAnswer(event.target.value);

    if (event.target.value.trim()) {
      setErrors((previous) => ({
        ...previous,
        securityAnswer: "",
      }));
    }
  };

  const handleTwoFactorToggle = (nextValue) => {
    setTwoFactorEnabled(Boolean(nextValue));
  };

  // UI only: Connect the reset-link API here later.
  const handleSendResetLink = () => {
    onSendResetLink?.({
      employeeId: employeeNo,
      employeeName,
    });
  };

  const handleSave = async (event) => {
    event.preventDefault();

    const validationErrors = {};

    if (!securityQuestion) {
      validationErrors.securityQuestion = "Please select a security question.";
    }

    if (!securityAnswer.trim()) {
      validationErrors.securityAnswer = "Please enter the security answer.";
    }

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const formData = {
      securityQuestion,
      securityAnswer: securityAnswer.trim(),
      twoFactorEnabled,
    };

    try {
      if (typeof onSave !== "function") {
        setToast({
          id: Date.now(),
          message: "Save action is not configured.",
          type: "error",
        });
        return;
      }

      await onSave(formData);

      setToast({
        id: Date.now(),
        message: "Service details saved successfully.",
        type: "success",
      });
    } catch (error) {
      setToast({
        id: Date.now(),
        message: error?.message || "Unable to save service details.",
        type: "error",
      });
    }
  };

  return (
    <form
      className="hrms-form-container service-details-page"
      onSubmit={handleSave}
      noValidate
    >
      {/* =========================================
          PAGE HEADER
      ========================================= */}
      <div className="d-flex align-items-center justify-content-between">
        <div className="service-details-page-heading">
        <div className="service-details-page-heading-icon">
          <FiShield />
        </div>

        <div className="service-details-page-heading-content">
          <h2>My Service Details</h2>
          <p>Manage your account security and access permissions.</p>
        </div>
        
      </div>
      <FormButton
              type="button"
              variant="secondary"
              onClick={onBackToList}
            >
              <FiArrowLeft />
              Back
            </FormButton>
      </div>
      

      {/* =========================================
          MAIN CONTENT
      ========================================= */}

      <div className="service-details-layout">
        {/* =====================================
            LEFT CONTENT
        ===================================== */}

        <div className="service-details-left">
          {/* SECURITY QUESTION CARD */}

          <section className="service-details-card service-security-card">
            <div className="service-details-card-heading">
              <div className="service-details-card-heading-icon">
                <FiShield />
              </div>

              <div>
                <h3>Security Question</h3>
                <p>Your security question helps us verify your identity.</p>
              </div>
            </div>

            <div className="service-security-content">
              {/* SECURITY ILLUSTRATION */}

              <div className="service-security-illustration">
                <img
                  src="/images/service-details/security-shield.png"
                  alt="Account security illustration"
                />
              </div>

              {/* SECURITY FORM */}

              <div className="service-security-fields">
                <div className="hrms-form-group">
                  <FormSelect
                    label="Security Question"
                    name="securityQuestion"
                    value={securityQuestion}
                    onChange={handleQuestionChange}
                    options={securityQuestions}
                    placeholder="Select Security Question"
                    required
                    error={errors.securityQuestion}
                  />
                </div>

                <div className="hrms-form-group">
                  <FormInput
                    label="Answer"
                    name="securityAnswer"
                    value={securityAnswer}
                    onChange={handleAnswerChange}
                    placeholder="Enter Answer"
                    required
                    error={errors.securityAnswer}
                  />
                </div>
              </div>
            </div>

            {/* SEND RESET LINK */}

            <div className="service-reset-link-row">
              <button
                type="button"
                className="service-reset-link-button"
                onClick={handleSendResetLink}
              >
                <FiSend />
                <span>Reset Password</span>
              </button>

              <div className="service-reset-link-info">
                <FiInfo />
                <span>
                  A reset link will be sent to the candidate's registered email
                  address.
                </span>
              </div>
            </div>
          </section>

          {/* TWO FACTOR AUTHENTICATION CARD */}

          <section className="service-details-card service-two-factor-card">
            <div className="service-details-card-heading">
              <div className="service-details-card-heading-icon">
                <FiShield />
              </div>

              <div>
                <h3>Two Factor Authentication</h3>
                <p>Add an extra layer of security to your account.</p>
              </div>
            </div>

            <div className="service-two-factor-content">
              {/* TWO FACTOR ILLUSTRATION */}

              <div className="service-two-factor-illustration">
                <img
                  src="/images/service-details/two-factor-phone.png"
                  alt="Two factor authentication illustration"
                />
              </div>

              {/* TWO FACTOR SETTINGS */}

              <div className="service-two-factor-settings">
                <div className="service-two-factor-switch-wrapper">
                  <FormToggleSwitch
                    checked={twoFactorEnabled}
                    onChange={handleTwoFactorToggle}
                    label="Enable Two Factor Authentication"
                  />
                  <span className="service-two-factor-switch"></span>

                  <span className="service-two-factor-label">
                    Enable Two Factor Authentication
                  </span>
                </div>

                <p>
                  Receive a verification code on your registered mobile number
                  or authenticator app.
                </p>

                <div className="service-two-factor-status">
                  <span
                    className={`service-status-dot ${
                      twoFactorEnabled ? "enabled" : "disabled"
                    }`}
                  ></span>

                  {twoFactorEnabled
                    ? "Two factor authentication enabled"
                    : "Two factor authentication disabled"}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* =====================================
            RIGHT SIDEBAR
        ===================================== */}

        <aside className="service-details-right">
          {/* EMPLOYEE PROFILE */}

          <section className="service-employee-profile">
            <div className="service-employee-profile-info">
              <h3>{employeeInformation}</h3>

              <span className="service-employee-id">{employeeNo}</span>

              <p>{employeeDesignation}</p>
            </div>

            <div className="service-employee-profile-image">
              <img
                src="/images/service-details/employee-profile.png"
                alt="Employee working illustration"
              />
            </div>
          </section>

          {/* ACCOUNT OVERVIEW */}

          <section className="service-details-card service-account-card">
            <div className="service-sidebar-card-heading">
              <FiBarChart2 />
              <h3>Account Overview</h3>
            </div>

            <div className="service-account-list">
              <div className="service-account-row">
                <div className="service-account-label">
                  <span className="service-account-icon service-account-user">
                    <FiUser />
                  </span>
                  <span>Login Status</span>
                </div>

                <span className="service-active-badge">
                  <FiCheckCircle />
                  Active
                </span>
              </div>

              <div className="service-account-row">
                <div className="service-account-label">
                  <span className="service-account-icon">
                    <FiCalendar />
                  </span>
                  <span>Last Login</span>
                </div>

                <span className="service-account-value">
                  {employee?.lastLogin || "—"}
                </span>
              </div>

              <div className="service-account-row">
                <div className="service-account-label">
                  <span className="service-account-icon">
                    <FiShield />
                  </span>
                  <span>Access Level</span>
                </div>

                <span className="service-account-value">
                  {employee?.accessLevel || "Employee"}
                </span>
              </div>

              <div className="service-account-row">
                <div className="service-account-label">
                  <span className="service-account-icon">
                    <FiBriefcase />
                  </span>
                  <span>Role Policy</span>
                </div>

                <span className="service-account-value">
                  {employee?.rolePolicy || "Standard User"}
                </span>
              </div>
            </div>
          </section>

          {/* NEED HELP CARD */}

          <section className="service-need-help-card">
            <div className="service-need-help-icon">
              <FiInfo />
            </div>

            <div className="service-need-help-content">
              <h3>Need Help?</h3>

              <p>
                Use the Send Reset Link option to share a secure password reset
                link with the candidate.
              </p>
            </div>

            <div className="service-need-help-image">
              <img
                src="/images/service-details/help-paper-plane.png"
                alt="Send link illustration"
              />
            </div>
          </section>
        </aside>
      </div>

      {/* =========================================
          FOOTER
      ========================================= */}

      <div className="service-details-footer">
        <div className="service-details-security-note">
          <span className="service-details-security-note-icon">
            <FiLock />
          </span>

          <span>
            Your account is secure and protected with advanced security
            measures.
          </span>
        </div>

        <div className="service-details-footer-actions">
          <FormButton type="submit" variant="primary">
            Save & Next
          </FormButton>
        </div>
      </div>

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={5000}
          onClose={() => setToast(null)}
        />
      )}
    </form>
  );
};

export default ServiceDetails;
