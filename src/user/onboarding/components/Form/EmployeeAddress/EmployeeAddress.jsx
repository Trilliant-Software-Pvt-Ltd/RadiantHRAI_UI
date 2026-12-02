
import { useState } from "react";
import { FiMapPin, FiSearch } from "react-icons/fi";

import FormInput from "../../../../../common/components/Form/FormInput";
import FormButton from "../../../../../common/components/Form/FormButton";
import FormToggleBtn from "../../../../../common/components/FormToggleBtn/FormToggleBtn";
import employeeBankSchema from "../../../validations/employeeBankSchema";
;

const initialAddressData = {
  pinCode: "",
  postOffice: "",
  state: "",
  city: "",
  district: "",
  address: "",
  taluka: "",
};

function EmployeeAddress({ employee, onBackToList, onSave }) {
  /* =========================================================
     SECTION TOGGLE
  ========================================================= */

  const [isAddressOpen, setIsAddressOpen] = useState(true);

  /* =========================================================
     INITIAL FORM DATA
  ========================================================= */

  const [permanentAddress, setPermanentAddress] = useState({
    ...initialAddressData,
  });

  const [presentAddress, setPresentAddress] = useState({
    ...initialAddressData,
  });

  /* =========================================================
     SAME AS ABOVE
  ========================================================= */

  const [sameAddress, setSameAddress] = useState(false);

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

     Uses your existing schema but validates only address errors.
  ========================================================= */

  const getValidationErrors = (formData) => {
    const completeData = {
      permanentAddress: formData.permanentAddress,
      presentAddress: formData.presentAddress,
      sameAddress: formData.sameAddress,
    };

    const result = employeeBankSchema.safeParse(completeData);

    const validationErrors = {};

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        const errorKey = issue.path.join(".");

        const isAddressError =
          errorKey.startsWith("permanentAddress.") ||
          errorKey.startsWith("presentAddress.");

        if (isAddressError && !validationErrors[errorKey]) {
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
     HANDLE ADDRESS FIELD CHANGES
  ========================================================= */

  const handleAddressChange = (section, name, value) => {
    let nextPermanentAddress = permanentAddress;
    let nextPresentAddress = presentAddress;

    if (section === "permanent") {
      nextPermanentAddress = {
        ...permanentAddress,
        [name]: value,
      };

      setPermanentAddress(nextPermanentAddress);

      if (sameAddress) {
        nextPresentAddress = {
          ...presentAddress,
          [name]: value,
        };

        setPresentAddress(nextPresentAddress);
      }
    } else {
      nextPresentAddress = {
        ...presentAddress,
        [name]: value,
      };

      setPresentAddress(nextPresentAddress);
    }

    const formData = {
      permanentAddress: nextPermanentAddress,
      presentAddress: nextPresentAddress,
      sameAddress,
    };

    const errorSection =
      section === "permanent"
        ? "permanentAddress"
        : "presentAddress";

    validateChangedField(errorSection, name, formData);

    if (section === "permanent" && sameAddress) {
      validateChangedField("presentAddress", name, formData);
    }
  };

  /* =========================================================
     SAME AS ABOVE HANDLER
  ========================================================= */

  const handleSameAddress = (checked) => {
    setSameAddress(checked);

    if (checked) {
      const copiedPresentAddress = {
        ...permanentAddress,
      };

      setPresentAddress(copiedPresentAddress);

      const formData = {
        permanentAddress,
        presentAddress: copiedPresentAddress,
        sameAddress: true,
      };

      const validation = getValidationErrors(formData);

      setErrors((prev) => {
        if (hasSubmitted) {
          return validation.errors;
        }

        const updatedErrors = { ...prev };

        Object.keys(updatedErrors).forEach((key) => {
          if (key.startsWith("presentAddress.")) {
            delete updatedErrors[key];
          }
        });

        return updatedErrors;
      });
    }
  };

  /* =========================================================
     REUSABLE ADDRESS FIELDS
  ========================================================= */

  const renderAddressFields = (
    data,
    section,
    isPresent = false
  ) => {
    const schemaSection = isPresent
      ? "presentAddress"
      : "permanentAddress";

    const change = (name, value) => {
      handleAddressChange(section, name, value);
    };

    return (
      <div className="hrms-form-row-3">

        {/* PIN CODE */}

        <div className="hrms-form-group">

          <div
            className={`d-flex gap-2 ${
              errors[`${schemaSection}.pinCode`]
                ? "align-items-center"
                : "align-items-end"
            }`}
          >

            <div className="flex-grow-1">

              <FormInput
                label="Pin Code"
                name={`${section}-pinCode`}
                type="number"
                value={data.pinCode}
                onChange={(e) =>
                  change("pinCode", e.target.value)
                }
                required={!isPresent}
                placeholder="Enter Pin Code"
                error={errors[`${schemaSection}.pinCode`]}
              />

            </div>

            <button
              type="button"
              className="hrms-icon-button"
              aria-label="Search pin code"
              title="Search pin code"
              onClick={() => {
                // Connect your Pin Code lookup API here.
              }}
            >
              <FiSearch size={17} />
            </button>

          </div>

        </div>

        {/* POST OFFICE */}

        <div className="hrms-form-group">

          <FormInput
            label="Post Office"
            name={`${section}-postOffice`}
            value={data.postOffice}
            onChange={(e) =>
              change("postOffice", e.target.value)
            }
            required={!isPresent}
            placeholder="Enter Post Office"
            error={errors[`${schemaSection}.postOffice`]}
          />

        </div>

        {/* STATE */}

        <div className="hrms-form-group">

          <FormInput
            label="State"
            name={`${section}-state`}
            value={data.state}
            onChange={(e) =>
              change("state", e.target.value)
            }
            required={!isPresent}
            placeholder="Enter State"
            error={errors[`${schemaSection}.state`]}
          />

        </div>

        {/* CITY */}

        <div className="hrms-form-group">

          <FormInput
            label="City"
            name={`${section}-city`}
            value={data.city}
            onChange={(e) =>
              change("city", e.target.value)
            }
            required={!isPresent}
            placeholder="Enter City"
            error={errors[`${schemaSection}.city`]}
          />

        </div>

        {/* DISTRICT */}

        <div className="hrms-form-group">

          <FormInput
            label="District"
            name={`${section}-district`}
            value={data.district}
            onChange={(e) =>
              change("district", e.target.value)
            }
            required={!isPresent}
            placeholder="Enter District"
            error={errors[`${schemaSection}.district`]}
          />

        </div>

        {/* ADDRESS */}

        <div className="hrms-form-group">

          <FormInput
            label="Address"
            name={`${section}-address`}
            value={data.address}
            onChange={(e) =>
              change("address", e.target.value)
            }
            required={!isPresent}
            placeholder="Enter Address"
            error={errors[`${schemaSection}.address`]}
          />

        </div>

        {/* TALUKA */}

        <div className="hrms-form-group">

          <FormInput
            label="Taluka"
            name={`${section}-taluka`}
            value={data.taluka}
            onChange={(e) =>
              change("taluka", e.target.value)
            }
            placeholder="Enter Taluka"
            required={!isPresent}
            error={errors[`${schemaSection}.taluka`]}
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
      permanentAddress,
      presentAddress,
      sameAddress,
    });

    setErrors(validation.errors);

    if (!validation.isValid) {
      setIsAddressOpen(true);
      return;
    }

    const data = {
      permanentAddress,
      presentAddress,
      sameAddress,
    };

    if (onSave) {
      onSave(data);
    } else {
      console.log("Employee Address Details:", data);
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

      {/* ADDRESS DETAILS */}

      <div className="hrms-form-section-card">

        <div className="hrms-form-section-header">

          <div className="hrms-section-heading-group">

            <div className="hrms-form-section-icon">
              <FiMapPin size={19} />
            </div>

            <div className="hrms-form-section-heading">

              <h3 className="hrms-form-section-title">
                Address Details
              </h3>

              <div className="employee-information">
                <span>{employeeInformation}</span>
              </div>

            </div>

          </div>

          <FormToggleBtn
            isOpen={isAddressOpen}
            onClick={() =>
              setIsAddressOpen((prev) => !prev)
            }
          />

        </div>

        <div
          className={`hrms-form-section-collapse ${
            isAddressOpen ? "is-open" : ""
          }`}
        >

          <div className="hrms-form-section-body">

            {/* PERMANENT ADDRESS */}

            <section className="mb-4">

              <h3 className="hrms-form-section-title mb-3">
                Permanent Address
              </h3>

              {renderAddressFields(
                permanentAddress,
                "permanent"
              )}

            </section>

            <hr />

            {/* PRESENT ADDRESS */}

            <section>

              <div className="d-flex justify-content-between mb-3">

                <h3 className="hrms-form-section-title">
                  Present Address
                </h3>

                <FormButton
                  type="button"
                  variant="primary"
                  onClick={() =>
                    handleSameAddress(!sameAddress)
                  }
                >
                  Same as Above
                </FormButton>

              </div>

              {renderAddressFields(
                presentAddress,
                "present",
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

export default EmployeeAddress;
