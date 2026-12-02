
import { useState } from "react";
import { FiSearch, FiCreditCard } from "react-icons/fi";

import FormInput from "../../../../../common/components/Form/FormInput";
import FormButton from "../../../../../common/components/Form/FormButton";
import FormToggleBtn from "../../../../../common/components/FormToggleBtn/FormToggleBtn";
import FormPasswordInput from "../../../../../common/components/Form/FormPasswordInput";
import employeeBankSchema from "../../../validations/employeeBankSchema";

const initialBankData = {
  ifscCode: "",
  bankName: "",
  accountNo: "",
};

function EmployeeBank({ employee, onBackToList, onSave }) {
  /* =========================================================
     SECTION TOGGLE
  ========================================================= */

  const [isBankDetailsOpen, setIsBankDetailsOpen] = useState(true);

  /* =========================================================
     INITIAL FORM DATA
  ========================================================= */

  const [salaryBank, setSalaryBank] = useState({
    ...initialBankData,
  });

  const [personalBank, setPersonalBank] = useState({
    ...initialBankData,
  });

  /* =========================================================
     SAME AS ABOVE
  ========================================================= */

  const [sameBank, setSameBank] = useState(false);

  /* =========================================================
     VALIDATION
  ========================================================= */

  const [errors, setErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  /* =========================================================
     EMPLOYEE INFORMATION
  ========================================================= */

  const employeeName = employee?.name || "Mr.Tiger";
  const employeeNo = employee?.empId || "223443397";

  const employeeDesignation =
    employee?.designation || "Sr.Developer - Back office";

  const employeeInformation = `${
    employee?.title ? `${employee.title} ` : ""
  }${employeeName} - ${employeeNo} (${employeeDesignation})`;

  /* =========================================================
     VALIDATE FORM DATA

     Uses your existing schema but validates only bank errors.
  ========================================================= */

  const getValidationErrors = (formData) => {
    const completeData = {
      salaryBank: formData.salaryBank,
      personalBank: formData.personalBank,
      sameBank: formData.sameBank,
    };

    const result = employeeBankSchema.safeParse(completeData);

    const validationErrors = {};

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const errorKey = issue.path.join(".");

        const isBankError =
          errorKey.startsWith("salaryBank.") ||
          errorKey.startsWith("personalBank.");

        if (isBankError && !validationErrors[errorKey]) {
          validationErrors[errorKey] = issue.message;
        }
      });
    }

    return {
      isValid: Object.keys(validationErrors).length === 0,
      errors: validationErrors,
      data: result.success ? result.data : null,
    };
  };

  /* =========================================================
     REAL-TIME FIELD VALIDATION
  ========================================================= */

  const validateChangedField = (section, field, formData) => {
    const validation = getValidationErrors(formData);

    const errorKey = `${section}.${field}`;
    const fieldError = validation.errors[errorKey];

    setErrors((prev) => {
      if (hasSubmitted) {
        return validation.errors;
      }

      const updatedErrors = { ...prev };

      if (fieldError) {
        updatedErrors[errorKey] = fieldError;
      } else {
        delete updatedErrors[errorKey];
      }

      return updatedErrors;
    });
  };

  /* =========================================================
     HANDLE BANK FIELD CHANGES
  ========================================================= */

  const handleBankChange = (section, name, value) => {
    let nextSalaryBank = salaryBank;
    let nextPersonalBank = personalBank;

    if (section === "salary") {
      nextSalaryBank = {
        ...salaryBank,
        [name]: value,
      };

      setSalaryBank(nextSalaryBank);

      if (sameBank) {
        nextPersonalBank = {
          ...personalBank,
          [name]: value,
        };

        setPersonalBank(nextPersonalBank);
      }
    } else {
      nextPersonalBank = {
        ...personalBank,
        [name]: value,
      };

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

  /* =========================================================
     SAME AS ABOVE HANDLER
  ========================================================= */

  const handleSameBank = (checked) => {
    setSameBank(checked);

    if (checked) {
      const copiedPersonalBank = { ...salaryBank };

      setPersonalBank(copiedPersonalBank);

      const formData = {
        salaryBank,
        personalBank: copiedPersonalBank,
        sameBank: true,
      };

      const validation = getValidationErrors(formData);

      setErrors((prev) => {
        if (hasSubmitted) {
          return validation.errors;
        }

        const updatedErrors = { ...prev };

        Object.keys(updatedErrors).forEach((key) => {
          if (key.startsWith("personalBank.")) {
            delete updatedErrors[key];
          }
        });

        return updatedErrors;
      });
    }
  };

  /* =========================================================
     REUSABLE BANK FIELDS
  ========================================================= */

  const renderBankFields = (data, section, isPersonal = false) => {
    const schemaSection = isPersonal
      ? "personalBank"
      : "salaryBank";

    const change = (name, value) => {
      handleBankChange(section, name, value);
    };

    return (
      <div className="hrms-form-row-3">

        {/* IFSC CODE */}

        <div className="hrms-form-group">
          <div
            className={`d-flex gap-2 ${
              errors[`${schemaSection}.ifscCode`]
                ? "align-items-center"
                : "align-items-end"
            }`}
          >
            <div className="flex-grow-1">
              <FormInput
                label="IFSC Code"
                name={`${section}-ifscCode`}
                value={data.ifscCode}
                onChange={(e) =>
                  change("ifscCode", e.target.value.toUpperCase())
                }
                required={!isPersonal}
                placeholder="Enter IFSC Code"
                error={errors[`${schemaSection}.ifscCode`]}
              />
            </div>

            <button
              type="button"
              className="hrms-icon-button"
              aria-label="Search IFSC code"
              title="Search IFSC code"
              onClick={() => {
                // Connect your IFSC lookup API here.
              }}
            >
              <FiSearch size={17} />
            </button>
          </div>
        </div>

        {/* BANK NAME */}

        <div className="hrms-form-group">
          <FormInput
            label="Bank Name"
            name={`${section}-bankName`}
            value={data.bankName}
            onChange={(e) => change("bankName", e.target.value)}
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
            onChange={(e) => change("accountNo", e.target.value)}
            required={!isPersonal}
            placeholder="Enter Account Number"
            error={errors[`${schemaSection}.accountNo`]}
          />
        </div>

      </div>
    );
  };

  /* =========================================================
     VALIDATE AND SAVE
  ========================================================= */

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

    const data = {
      salaryBank,
      personalBank,
      sameBank,
    };

    if (onSave) {
      onSave(data);
    } else {
      console.log("Employee Bank Details:", data);
    }
  };

  /* =========================================================
     UI
  ========================================================= */

  return (
    <form
      className="hrms-form-container"
      onSubmit={handleSave}
      noValidate
    >

      {/* BANK DETAILS */}

      <div className="hrms-form-section-card">

        <div className="hrms-form-section-header">

          <div className="hrms-section-heading-group">

            <div className="hrms-form-section-icon">
              <FiCreditCard size={19} />
            </div>

            <div className="hrms-form-section-heading">

              <h3 className="hrms-form-section-title">
                1. Bank Details
              </h3>

              <div className="employee-information">
                <span>{employeeInformation}</span>
              </div>

            </div>

          </div>

          <FormToggleBtn
            isOpen={isBankDetailsOpen}
            onClick={() =>
              setIsBankDetailsOpen((prev) => !prev)
            }
          />

        </div>

        <div
          className={`hrms-form-section-collapse ${
            isBankDetailsOpen ? "is-open" : ""
          }`}
        >

          <div className="hrms-form-section-body">

            {/* SALARY BANK DETAILS */}

            <section className="mb-4">

              <h3 className="hrms-form-section-title mb-3">
                Salary
              </h3>

              {renderBankFields(salaryBank, "salary")}

            </section>

            <hr />

            {/* PERSONAL BANK DETAILS */}

            <section>

              <div className="d-flex justify-content-between mb-3">

                <h3 className="hrms-form-section-title">
                  Personal
                </h3>

                <FormButton
                  type="button"
                  variant="primary"
                  onClick={() => handleSameBank(!sameBank)}
                >
                  Same as Above
                </FormButton>

              </div>

              {renderBankFields(
                personalBank,
                "personal",
                true
              )}

            </section>

          </div>

        </div>

      </div>

      {/* FOOTER BUTTONS */}

      <div className="hrms-form-section-footer">

        <FormButton
          type="button"
          variant="secondary"
          onClick={onBackToList}
        >
          List
        </FormButton>

        <FormButton
          type="submit"
          variant="primary"
        >
          Save
        </FormButton>

      </div>

    </form>
  );
}

export default EmployeeBank;
