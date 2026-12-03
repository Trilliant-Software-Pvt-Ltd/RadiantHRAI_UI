
import { useState } from "react";
import {
  FiArrowLeft,
  FiCreditCard,
  FiSearch,
  FiShield,
} from "react-icons/fi";

import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import FormToggleBtn from "../../../../common/components/FormToggleBtn/FormToggleBtn";
import FormPasswordInput from "../../../../common/components/Form/FormPasswordInput";
import "./Bank.css";

const initialBankData = {
  ifscCode: "",
  bankName: "",
  accountNo: "",
  confirmAccountNo: "",
};

function Bank({ employee, onBackToList, onSave }) {
  const [isBankDetailsOpen, setIsBankDetailsOpen] = useState(true);
  const [salaryBank, setSalaryBank] = useState({ ...initialBankData });
  const [personalBank, setPersonalBank] = useState({ ...initialBankData });
  const [sameBank, setSameBank] = useState(false);
  const [errors, setErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const employeeName = employee?.name || "Mr.Tiger";
  const employeeNo = employee?.empId || "223443397";
  const employeeDesignation =
    employee?.designation || "Sr.Developer - Back office";
  const employeeInformation = `${
    employee?.title ? `${employee.title} ` : ""
  }${employeeName} - ${employeeNo} (${employeeDesignation})`;

  const getValidationErrors = (formData) => {
    const result = employeeBankSchema.safeParse({
      salaryBank: formData.salaryBank,
      personalBank: formData.personalBank,
      sameBank: formData.sameBank,
    });

    const validationErrors = {};

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const key = issue.path.join(".");

        if (
          (key.startsWith("salaryBank.") ||
            key.startsWith("personalBank.")) &&
          !validationErrors[key]
        ) {
          validationErrors[key] = issue.message;
        }
      });
    }

    // Confirm account number validation
    ["salaryBank", "personalBank"].forEach((section) => {
      const bank = formData[section];
      const isRequired = section === "salaryBank";

      if (bank.accountNo || bank.confirmAccountNo) {
        if (!bank.confirmAccountNo && isRequired) {
          validationErrors[`${section}.confirmAccountNo`] =
            "Please confirm account number";
        } else if (
          bank.confirmAccountNo &&
          bank.accountNo !== bank.confirmAccountNo
        ) {
          validationErrors[`${section}.confirmAccountNo`] =
            "Account numbers do not match";
        }
      }
    });

    return {
      isValid: Object.keys(validationErrors).length === 0,
      errors: validationErrors,
    };
  };

  const validateChangedField = (section, field, formData) => {
    const validation = getValidationErrors(formData);
    const key = `${section}.${field}`;

    setErrors((previous) => {
      if (hasSubmitted) return validation.errors;

      const updated = { ...previous };

      if (validation.errors[key]) {
        updated[key] = validation.errors[key];
      } else {
        delete updated[key];
      }

      // Keep confirm-account validation in sync when either number changes.
      if (field === "accountNo" || field === "confirmAccountNo") {
        const confirmKey = `${section}.confirmAccountNo`;

        if (validation.errors[confirmKey]) {
          updated[confirmKey] = validation.errors[confirmKey];
        } else {
          delete updated[confirmKey];
        }
      }

      return updated;
    });
  };

  const handleBankChange = (section, name, value) => {
    let nextSalaryBank = salaryBank;
    let nextPersonalBank = personalBank;

    if (section === "salary") {
      nextSalaryBank = { ...salaryBank, [name]: value };
      setSalaryBank(nextSalaryBank);

      if (sameBank) {
        nextPersonalBank = { ...personalBank, [name]: value };
        setPersonalBank(nextPersonalBank);
      }
    } else {
      nextPersonalBank = { ...personalBank, [name]: value };
      setPersonalBank(nextPersonalBank);
    }

    const formData = {
      salaryBank: nextSalaryBank,
      personalBank: nextPersonalBank,
      sameBank,
    };

    const errorSection =
      section === "salary" ? "salaryBank" : "personalBank";

    validateChangedField(errorSection, name, formData);

    if (section === "salary" && sameBank) {
      validateChangedField("personalBank", name, formData);
    }
  };

  const handleSameBank = () => {
    const checked = !sameBank;
    setSameBank(checked);

    if (checked) {
      const copiedPersonalBank = { ...salaryBank };
      setPersonalBank(copiedPersonalBank);

      const validation = getValidationErrors({
        salaryBank,
        personalBank: copiedPersonalBank,
        sameBank: true,
      });

      setErrors((previous) => {
        if (hasSubmitted) return validation.errors;

        const updated = { ...previous };

        Object.keys(updated).forEach((key) => {
          if (key.startsWith("personalBank.")) {
            delete updated[key];
          }
        });

        return updated;
      });
    }
  };

  const renderBankFields = (data, section, isPersonal = false) => {
    const schemaSection = isPersonal ? "personalBank" : "salaryBank";
    const change = (name, value) => handleBankChange(section, name, value);

    return (
      <div className="hrms-form-row-3 employee-bank-fields mb-2">
        {/* IFSC CODE */}
        <div className="hrms-form-group">
          <div
            className={`employee-bank-ifsc-row ${
              errors[`${schemaSection}.ifscCode`] ? "has-error" : ""
            }`}
          >
            <div className="flex-grow-1">
              <FormInput
                label="IFSC Code"
                name={`${section}-ifscCode`}
                value={data.ifscCode}
                onChange={(event) =>
                  change("ifscCode", event.target.value.toUpperCase())
                }
                required={!isPersonal}
                placeholder="Enter IFSC Code"
                error={errors[`${schemaSection}.ifscCode`]}
              />
            </div>

            <button
              type="button"
              className="employee-bank-search-button"
              aria-label="Search IFSC code"
              title="Search IFSC code"
              onClick={() => {
                // Connect your IFSC lookup API here.
              }}
            >
              <FiSearch />
            </button>
          </div>
        </div>

        {/* BANK NAME */}
        <div className="hrms-form-group">
          <FormInput
            label="Bank Name"
            name={`${section}-bankName`}
            value={data.bankName}
            onChange={(event) => change("bankName", event.target.value)}
            required={!isPersonal}
            placeholder="Enter Bank Name"
            error={errors[`${schemaSection}.bankName`]}
          />
        </div>

        {/* ACCOUNT NUMBER */}
        <div className="hrms-form-group">
          <FormPasswordInput
            label="Account No"
            name={`${section}-accountNo`}
            type="text"
            numbersOnly
            value={data.accountNo}
            onChange={(event) => change("accountNo", event.target.value)}
            required={!isPersonal}
            placeholder="Enter Account Number"
            error={errors[`${schemaSection}.accountNo`]}
          />
        </div>

        {/* CONFIRM ACCOUNT NUMBER */}
        <div className="hrms-form-group">
          <FormPasswordInput
            label="Confirm Account No"
            name={`${section}-confirmAccountNo`}
            type="text"
            numbersOnly
            value={data.confirmAccountNo}
            onChange={(event) =>
              change("confirmAccountNo", event.target.value)
            }
            required={!isPersonal}
            placeholder="Re-enter Account Number"
            error={errors[`${schemaSection}.confirmAccountNo`]}
          />
        </div>
      </div>
    );
  };

  const handleSave = (event) => {
    event.preventDefault();
    setHasSubmitted(true);

    const validation = getValidationErrors({
      salaryBank,
      personalBank,
      sameBank,
    });

    setErrors(validation.errors);

    if (!validation.isValid) {
      setIsBankDetailsOpen(true);
      return;
    }

    const data = { salaryBank, personalBank, sameBank };

    if (onSave) onSave(data);
    else console.log("Employee Bank Details:", data);
  };

  return (
    <form
      className="hrms-form-container employee-bank-page"
      onSubmit={handleSave}
      noValidate
    >
      <section className="employee-bank-main-card">
        <div className="employee-bank-section-heading">
          <div className="employee-bank-heading-left">
            <span className="employee-bank-heading-icon">
              <FiCreditCard />
            </span>
            <div>
              <h2>Bank Details</h2>
              <p>{employeeInformation}</p>
            </div>
          </div>

          <div className="hrms-form-header-actions">
            <FormButton
              type="button"
              variant="secondary"
              onClick={onBackToList}
            >
              <FiArrowLeft />
              Back
            </FormButton>

            <FormToggleBtn
              isOpen={isBankDetailsOpen}
              onClick={() => setIsBankDetailsOpen((previous) => !previous)}
            />
          </div>
        </div>

        {isBankDetailsOpen && (
          <div className="employee-bank-main-body">
            {/* SALARY BANK ACCOUNT */}
            <section className="employee-bank-item-card">
              <div className="employee-bank-item-header">
                <div className="employee-bank-item-title">
                  <span className="employee-bank-item-icon">
                    <FiCreditCard />
                  </span>
                  <div>
                    <h3>Salary Bank Account</h3>
                    <p>
                      Enter the bank account details used for salary payments.
                    </p>
                  </div>
                </div>

                <span className="employee-bank-type-badge">Primary</span>
              </div>

              <div className="employee-bank-fields-wrapper">
                {renderBankFields(salaryBank, "salary")}
              </div>
            </section>

            {/* PERSONAL BANK ACCOUNT */}
            <section className="employee-bank-item-card">
              <div className="employee-bank-item-header employee-bank-personal-header">
                <div className="employee-bank-item-title">
                  <span className="employee-bank-item-icon">
                    <FiCreditCard />
                  </span>
                  <div>
                    <h3>Personal Bank Account</h3>
                    <p>
                      Provide a separate account or use the salary account
                      details.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className={`employee-bank-same-button ${
                    sameBank ? "active" : ""
                  }`}
                  onClick={handleSameBank}
                  aria-pressed={sameBank}
                >
                  {sameBank ? "Using Salary Account" : "Same as Salary"}
                </button>
              </div>

              <div className="employee-bank-fields-wrapper">
                {renderBankFields(personalBank, "personal", true)}
              </div>
            </section>
          </div>
        )}

        <div className="employee-bank-card-footer">
          <div className="employee-bank-security-note">
            <FiShield />
            <span>Your bank information is securely maintained.</span>
          </div>

          <div className="employee-bank-footer-actions">
            <FormButton type="submit" variant="primary">
              Save & Next
            </FormButton>
          </div>
        </div>
      </section>
    </form>
  );
}

export default Bank;
