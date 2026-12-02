import { useState } from "react";
import {
  FiMapPin,
  FiSearch,
  FiArrowLeft,
  FiUser,
  FiHome,
  FiMap,
  FiCheckCircle,
} from "react-icons/fi";

import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import FormToggleBtn from "../../../../common/components/FormToggleBtn/FormToggleBtn";
import "./Address.css";

const initialAddressData = {
  pinCode: "",
  postOffice: "",
  state: "",
  city: "",
  district: "",
  address: "",
  taluka: "",
};

function Address({ employee, onBackToList, onSave }) {
  const [isAddressOpen, setIsAddressOpen] = useState(true);
  const [permanentAddress, setPermanentAddress] = useState({
    ...initialAddressData,
  });
  const [presentAddress, setPresentAddress] = useState({
    ...initialAddressData,
  });
  const [sameAddress, setSameAddress] = useState(false);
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
      permanentAddress: formData.permanentAddress,
      presentAddress: formData.presentAddress,
      sameAddress: formData.sameAddress,
    });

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

  const validateChangedField = (section, field, formData) => {
    const validation = getValidationErrors(formData);
    const errorKey = `${section}.${field}`;
    const fieldError = validation.errors[errorKey];

    setErrors((prev) => {
      if (hasSubmitted) return validation.errors;

      const updatedErrors = { ...prev };
      if (fieldError) updatedErrors[errorKey] = fieldError;
      else delete updatedErrors[errorKey];
      return updatedErrors;
    });
  };

  const handleAddressChange = (section, name, value) => {
    let nextPermanentAddress = permanentAddress;
    let nextPresentAddress = presentAddress;

    if (section === "permanent") {
      nextPermanentAddress = { ...permanentAddress, [name]: value };
      setPermanentAddress(nextPermanentAddress);

      if (sameAddress) {
        nextPresentAddress = { ...presentAddress, [name]: value };
        setPresentAddress(nextPresentAddress);
      }
    } else {
      nextPresentAddress = { ...presentAddress, [name]: value };
      setPresentAddress(nextPresentAddress);
    }

    const formData = {
      permanentAddress: nextPermanentAddress,
      presentAddress: nextPresentAddress,
      sameAddress,
    };

    const errorSection =
      section === "permanent" ? "permanentAddress" : "presentAddress";

    validateChangedField(errorSection, name, formData);

    if (section === "permanent" && sameAddress) {
      validateChangedField("presentAddress", name, formData);
    }
  };

  const handleSameAddress = (checked) => {
    setSameAddress(checked);

    if (checked) {
      const copiedPresentAddress = { ...permanentAddress };
      setPresentAddress(copiedPresentAddress);

      const validation = getValidationErrors({
        permanentAddress,
        presentAddress: copiedPresentAddress,
        sameAddress: true,
      });

      setErrors((prev) => {
        if (hasSubmitted) return validation.errors;

        const updatedErrors = { ...prev };
        Object.keys(updatedErrors).forEach((key) => {
          if (key.startsWith("presentAddress.")) delete updatedErrors[key];
        });
        return updatedErrors;
      });
    }
  };

  const renderAddressFields = (data, section, isPresent = false) => {
    const schemaSection = isPresent ? "presentAddress" : "permanentAddress";

    const change = (name, value) => handleAddressChange(section, name, value);

    return (
      <div className="employee-address-fields">
        <div className="employee-address-field">
          <div className="employee-address-pin-row">
            <div className="flex-grow-1">
              <FormInput
                label="Pin Code"
                name={`${section}-pinCode`}
                type="number"
                value={data.pinCode}
                onChange={(e) => change("pinCode", e.target.value)}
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
              <FiSearch size={16} />
            </button>
          </div>
        </div>

        {[
          ["postOffice", "Post Office", "Enter Post Office"],
          ["state", "State", "Enter State"],
          ["city", "City", "Enter City"],
          ["district", "District", "Enter District"],
          ["address", "Address", "Enter Address"],
          ["taluka", "Taluka", "Enter Taluka"],
        ].map(([name, label, placeholder]) => (
          <div className="employee-address-field" key={name}>
            <FormInput
              label={label}
              name={`${section}-${name}`}
              value={data[name]}
              onChange={(e) => change(name, e.target.value)}
              required={!isPresent}
              placeholder={placeholder}
              error={errors[`${schemaSection}.${name}`]}
            />
          </div>
        ))}
      </div>
    );
  };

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

    const data = { permanentAddress, presentAddress, sameAddress };

    if (onSave) onSave(data);
    else console.log("Employee Address Details:", data);
  };

  return (
    <form className="employee-address-page" onSubmit={handleSave} noValidate>
      {/* ADDRESS DETAILS */}
      <div className="employee-address-main-card">
        <div className="employee-address-section-heading">
          <div className="employee-address-heading-left">
            <div className="employee-address-heading-icon">
              <FiMapPin />
            </div>
            <div>
              <h2>Address Details</h2>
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
              isOpen={isAddressOpen}
              onClick={() => setIsAddressOpen((prev) => !prev)}
            />
          </div>
        </div>

        <div
          className={`employee-address-collapse ${
            isAddressOpen ? "is-open" : ""
          }`}
        >
          <div className="employee-address-main-body">
            {/* PERMANENT ADDRESS */}
            <section className="employee-address-item-card">
              <div className="employee-address-item-header">
                <div className="employee-address-item-title">
                  <div className="employee-address-item-icon">
                    <FiHome />
                  </div>
                  <div>
                    <h3>Permanent Address</h3>
                    <p>Your registered residential address</p>
                  </div>
                </div>
                <span className="employee-address-tag">Primary address</span>
              </div>
              <div className="employee-address-item-body">
                {renderAddressFields(permanentAddress, "permanent")}
              </div>
            </section>

            {/* PRESENT ADDRESS */}
            <section className="employee-address-item-card">
              <div className="employee-address-item-header employee-address-present-header">
                <div className="employee-address-item-title">
                  <div className="employee-address-item-icon employee-address-present-icon">
                    <FiMap />
                  </div>
                  <div>
                    <h3>Present Address</h3>
                    <p>Where you currently reside</p>
                  </div>
                </div>
                <button
                  type="button"
                  className={`employee-address-same-button ${
                    sameAddress ? "active" : ""
                  }`}
                  onClick={() => handleSameAddress(!sameAddress)}
                >
                  <FiCheckCircle size={15} />
                  {sameAddress ? "Same as Permanent" : "Same as Above"}
                </button>
              </div>
              <div className="employee-address-item-body">
                {renderAddressFields(presentAddress, "present", true)}
              </div>
            </section>
            {/* FOOTER */}
            <div className="employee-address-footer">
              <FormButton type="submit" variant="primary">
                Save & Next
              </FormButton>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

export default Address;
