
import { useCallback, useMemo, useState } from "react";
import {
  FiUser,
  FiCreditCard,
  FiEdit2,
  FiArrowLeft,
  FiCheckCircle,
  FiRefreshCw,
  FiUserCheck,
  FiShield,
  FiUploadCloud,
} from "react-icons/fi";

import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormButton from "../../../../common/components/Form/FormButton";
import DynamicCalendar from "../../../../common/components/calendar/DynamicCalendar";
import Toast from "../../../../common/components/Popups/Toast";
import "./Personal.css";

const uploadIcon = "/images/UploadIcon.png";

const initialFormData = {
  aadhaarNo: "",
  nameAsPerAadhaar: "",
  mobileAadhaarLink: false,
  pan: "",
  nameAsPerPan: "",
  panLinkWithAadhaar: false,

  primaryMobileNo: "",
  personalEmailId: "",
  emergencyNo: "",
  whatsAppNo: "",

  gender: "",
  birthDate: "",
  civilStatus: "",
  bloodGroup: "",
  religion: "",
  caste: "",

  physicalDisability: "",
  physicalDisabilityType: "",

  passportNo: "",
  passportExpiryDate: "",
  drivingLicenceNo: "",
  drivingLicenceExpiryDate: "",

  // Document uploads
  aadhaarCard: null,
  panCard: null,
  passportDocument: null,
  physicalDisabilityCertificate: null,

  // Profile uploads
  signature: null,
  photo: null,
};

const optionsFrom = (values) =>
  values.map((value) => ({ value, label: value }));

const PERSONAL_FIELDS = Object.keys(initialFormData);

const getValue = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return "";
};

function Personal({
  initialValues,
  onSave,
  onBackToList,
  employee,
  employeeName = "Deep",
  employeePhoto,
  bannerImage = "/images/banner-building.png",
}) {
  const [formData, setFormData] = useState(() => ({
    ...initialFormData,
    ...(initialValues || {}),
  }));

  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [signaturePreview, setSignaturePreview] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [toast, setToast] = useState(null);

  const handleToastClose = useCallback(() => {
    setToast(null);
  }, []);

  // =====================================================
  // PROFILE COMPLETION
  // =====================================================

  const completion = useMemo(() => {
    const requiredGroups = [
      ["aadhaarNo", "nameAsPerAadhaar", "pan", "nameAsPerPan"],
      [
        "primaryMobileNo",
        "personalEmailId",
        "emergencyNo",
        "gender",
        "birthDate",
      ],
      ["civilStatus", "bloodGroup", "religion", "caste"],
      ["passportNo", "drivingLicenceNo"],
    ];

    const completed = requiredGroups.reduce(
      (count, group) =>
        count +
        (group.some((field) =>
          String(formData[field] || "").trim()
        )
          ? 1
          : 0),
      0
    );

    return Math.round((completed / requiredGroups.length) * 100);
  }, [formData]);

  // =====================================================
  // FIELD VALIDATION
  // =====================================================

  const validateField = (name, value) => {
    const schema = employeeDetailsBaseSchema?.shape?.[name];

    if (!schema) return;

    const result = schema.safeParse(value);

    setErrors((previous) => ({
      ...previous,
      [name]: result.success
        ? ""
        : result.error.issues?.[0]?.message || "Invalid value",
    }));
  };

  // =====================================================
  // INPUT CHANGE
  // =====================================================

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    let nextValue = type === "checkbox" ? checked : value;

    if (["nameAsPerAadhaar", "nameAsPerPan"].includes(name)) {
      nextValue = value.replace(/[^A-Za-z ]/g, "");
    }

    if (name === "pan") {
      nextValue = value
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 10);
    }

    if (
      ["primaryMobileNo", "emergencyNo", "whatsAppNo"].includes(name)
    ) {
      nextValue = value.replace(/\D/g, "").slice(0, 10);
    }

    if (name === "aadhaarNo") {
      nextValue = value.replace(/\D/g, "").slice(0, 12);
    }

    setFormData((previous) => ({
      ...previous,
      [name]: nextValue,
    }));

    if (submitted || errors[name]) {
      validateField(name, nextValue);
    }
  };

  // =====================================================
  // FILE UPLOAD HANDLER
  // =====================================================

  const handleUpload = (event) => {
    const { name, files } = event.target;
    const file = files?.[0] || null;

    if (!file) return;

    setFormData((previous) => ({
      ...previous,
      [name]: file,
    }));

    // Signature and profile photo previews
    if (name === "signature" || name === "photo") {
      const previewUrl = URL.createObjectURL(file);

      if (name === "signature") {
        setSignaturePreview((previous) => {
          if (previous.startsWith("blob:")) {
            URL.revokeObjectURL(previous);
          }

          return previewUrl;
        });
      }

      if (name === "photo") {
        setPhotoPreview((previous) => {
          if (previous.startsWith("blob:")) {
            URL.revokeObjectURL(previous);
          }

          return previewUrl;
        });
      }
    }

    if (submitted || errors[name]) {
      validateField(name, file);
    }

    // Allow selecting the same file again
    event.target.value = "";
  };

  // =====================================================
  // NAVIGATION
  // =====================================================

  const handleBackToDashboard = () => {
    if (typeof onBackToList === "function") {
      onBackToList();
    }
  };

  // =====================================================
  // SAVE & NEXT
  // =====================================================

  const handleSubmit = (event) => {
    event.preventDefault();

    setSubmitted(true);

    const nextErrors = {};

    PERSONAL_FIELDS.forEach((fieldName) => {
      const schema = employeeDetailsBaseSchema?.shape?.[fieldName];

      if (!schema) return;

      const result = schema.safeParse(formData[fieldName]);

      if (!result.success) {
        nextErrors[fieldName] =
          result.error.issues?.[0]?.message || "Invalid value";
      }
    });

    setErrors(nextErrors);

    // Validation error toast
    if (Object.keys(nextErrors).length > 0) {
      setToast({
        id: Date.now(),
        message: "Please correct the highlighted fields before saving.",
        type: "error",
        duration: 3000,
      });

      return;
    }

    onSave?.(formData);

    // Success toast
    setToast({
      id: Date.now(),
      message: "Personal information saved successfully!",
      type: "success",
      duration: 3000,
    });
  };

  // =====================================================
  // REUSABLE FORM COMPONENTS
  // =====================================================

  const renderInput = (label, name, placeholder, extra = {}) => (
    <div className="hrms-form-group" key={name}>
      <FormInput
        {...extra}
        label={label}
        name={name}
        value={getValue(formData[name])}
        onChange={handleChange}
        placeholder={placeholder}
        error={errors[name]}
      />
    </div>
  );

  const renderSelect = (label, name, values, extra = {}) => (
    <div className="hrms-form-group" key={name}>
      <FormSelect
        {...extra}
        label={label}
        name={name}
        value={getValue(formData[name])}
        onChange={handleChange}
        options={optionsFrom(values)}
        error={errors[name]}
      />
    </div>
  );

  const renderDate = (label, name, extra = {}) => (
    <div className="hrms-form-group" key={name}>
      <DynamicCalendar
        {...extra}
        mode="dd-mm-yyyy"
        label={label}
        name={name}
        value={getValue(formData[name])}
        onChange={handleChange}
        placeholder="dd/mm/yyyy"
        error={errors[name]}
      />
    </div>
  );

  // =====================================================
  // INPUT WITH JOINED DOCUMENT UPLOAD
  // =====================================================

  
const renderInputWithUpload = (
  label,
  name,
  placeholder,
  uploadName,
  uploadLabel,
  extra = {}
) => (
  <div className="hrms-form-group personal-document-field" key={name}>
    <div className="personal-document-field-row">
      <div className="personal-document-input">
        <FormInput
          {...extra}
          label={label}
          name={name}
          value={getValue(formData[name])}
          onChange={handleChange}
          placeholder={placeholder}
          error={errors[name]}
        />
      </div>

      <input
        id={`upload-${uploadName}`}
        type="file"
        name={uploadName}
        accept="image/png,image/jpeg,image/jpg,application/pdf"
        className="personal-document-hidden-input"
        onChange={handleUpload}
      />

      <label
        htmlFor={`upload-${uploadName}`}
        className="personal-document-attach-icon"
        title={`Attach ${uploadLabel}`}
        aria-label={`Attach ${uploadLabel}`}
      >
        <FiUploadCloud />
      </label>
    </div>

    {formData[uploadName] && (
      <div className="personal-document-selected">
        <FiCheckCircle />
        <span title={formData[uploadName]?.name}>
          {formData[uploadName]?.name}
        </span>
      </div>
    )}
  </div>
);

const renderSelectWithUpload = (
  label,
  name,
  values,
  uploadName,
  uploadLabel
) => (
  <div className="hrms-form-group personal-document-field" key={name}>
    <div className="personal-document-field-row">
      <div className="personal-document-input">
        <FormSelect
          label={label}
          name={name}
          value={getValue(formData[name])}
          onChange={handleChange}
          options={optionsFrom(values)}
          error={errors[name]}
        />
      </div>

      <input
        id={`upload-${uploadName}`}
        type="file"
        name={uploadName}
        accept="image/png,image/jpeg,image/jpg,application/pdf"
        className="personal-document-hidden-input"
        onChange={handleUpload}
      />

      <label
        htmlFor={`upload-${uploadName}`}
        className="personal-document-attach-icon"
        title={`Attach ${uploadLabel}`}
        aria-label={`Attach ${uploadLabel}`}
      >
        <FiUploadCloud />
      </label>
    </div>

    {formData[uploadName] && (
      <div className="personal-document-selected">
        <FiCheckCircle />
        <span title={formData[uploadName]?.name}>
          {formData[uploadName]?.name}
        </span>
      </div>
    )}
  </div>
);


  const profileImage = photoPreview || employeePhoto;

  // =====================================================
  // JSX
  // =====================================================

  return (
    <>
      {/* TOAST */}

      {toast && (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          duration={toast.duration}
          onClose={handleToastClose}
        />
      )}

      <div className="hrms-form-container personal-page">
        <form
          className="personal-form"
          onSubmit={handleSubmit}
          noValidate
        >
          {/* =================================================
              WELCOME / ONBOARDING HEADER
          ================================================= */}

          <section
            className="personal-welcome-banner"
            style={{
              "--personal-banner-image": `url("${bannerImage}")`,
            }}
          >
            <button
              type="button"
              className="personal-back-button"
              onClick={handleBackToDashboard}
              aria-label="Back to onboarding dashboard"
            >
              <FiArrowLeft />
              <span>Back to Dashboard</span>
            </button>

            {/* PROFILE IMAGE */}

            <div className="personal-welcome-avatar">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={`${employeeName} profile`}
                />
              ) : (
                <div className="personal-avatar-placeholder">
                  <img src="/images/user-icon.jpg" alt="User" />
                </div>
              )}

              <button
                type="button"
                className="personal-avatar-edit"
                aria-label="Edit profile photo"
                title="Edit profile photo"
                onClick={() =>
                  document
                    .getElementById("personal-photo-upload")
                    ?.click()
                }
              >
                <FiEdit2 />
              </button>

              <input
                id="personal-photo-upload"
                className="personal-upload-input"
                type="file"
                name="photo"
                accept="image/png,image/jpeg,image/jpg"
                onChange={handleUpload}
              />
            </div>

            {/* WELCOME CONTENT */}

            <div className="personal-welcome-copy">
              <h2>
                Hello {employeeName}!{" "}
                <span aria-hidden="true">👋</span>
              </h2>

              <p>
                Welcome to RadiantHR! Let&apos;s complete your onboarding
                <br className="personal-desktop-break" />
                steps and get you ready for an amazing journey ahead.
              </p>

              <div className="personal-overall-progress">
                <strong>Overall Progress</strong>

                <div
                  className="personal-progress-track"
                  role="progressbar"
                  aria-label="Overall profile completion"
                  aria-valuenow={completion}
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <span style={{ width: `${completion}%` }} />
                </div>

                <strong>{completion}%</strong>
              </div>
            </div>
          </section>

          <div className="personal-content-layout">
            {/* =================================================
                LEFT: FORM CONTENT
            ================================================= */}

            <main className="personal-main-column">
              {/* PERSONAL INFORMATION */}

              <section className="personal-card personal-details-card">
                <div className="personal-card-heading">
                  <div className="personal-card-heading-icon">
                    <FiUser />
                  </div>

                  <div>
                    <h3>Personal Information</h3>
                    <p>
                      Keep your contact, personal and identification details
                      up to date.
                    </p>
                  </div>
                </div>

                <div className="hrms-form-row-3 personal-details-layout">
                  {renderInput(
                    "Personal Email ID",
                    "personalEmailId",
                    "Enter email address",
                    { type: "email" }
                  )}

                  {renderInput(
                    "Emergency No.",
                    "emergencyNo",
                    "Enter emergency number",
                    { type: "tel", required: true }
                  )}

                  {renderInput(
                    "WhatsApp No.",
                    "whatsAppNo",
                    "Enter WhatsApp number",
                    { type: "tel" }
                  )}

                  {renderSelect(
                    "Gender",
                    "gender",
                    ["Male", "Female", "Other"],
                    { required: true }
                  )}

                  {renderDate("Birth Date", "birthDate", {
                    required: true,
                  })}

                  {renderSelect("Civil Status", "civilStatus", [
                    "Single",
                    "Married",
                    "Divorced",
                    "Widowed",
                  ])}

                  {renderSelect("Blood Group", "bloodGroup", [
                    "A+",
                    "A-",
                    "B+",
                    "B-",
                    "AB+",
                    "AB-",
                    "O+",
                    "O-",
                  ])}

                  {renderSelect("Religion", "religion", [
                    "Hindu",
                    "Muslim",
                    "Christian",
                    "Sikh",
                    "Buddhist",
                    "Jain",
                    "Other",
                  ])}

                  {renderSelect("Caste", "caste", [
                    "General",
                    "SC",
                    "ST",
                    "OBC",
                    "Other",
                  ])}

                  {renderSelectWithUpload(
                    "Physical Disability",
                    "physicalDisability",
                    ["Yes", "No"],
                    "physicalDisabilityCertificate",
                    "Physical Disability Certificate"
                  )}

                  {renderSelect(
                    "Physical Disability Type",
                    "physicalDisabilityType",
                    ["Locomotor", "Visual", "Hearing", "Other"]
                  )}

                  {renderInputWithUpload(
                    "Passport No.",
                    "passportNo",
                    "Enter passport number",
                    "passportDocument",
                    "Passport",
                    { required: true }
                  )}

                  {renderDate(
                    "Passport Expiry Date",
                    "passportExpiryDate"
                  )}

                  {renderInput(
                    "Driving Licence No.",
                    "drivingLicenceNo",
                    "Enter driving licence number"
                  )}

                  {renderDate(
                    "Driving Licence Expiry Date",
                    "drivingLicenceExpiryDate"
                  )}
                </div>
              </section>

              {/* IDENTITY INFORMATION */}

              <section className="personal-card">
                <div className="personal-card-heading">
                  <div className="personal-card-heading-icon">
                    <FiCreditCard />
                  </div>

                  <div>
                    <h3>Identity Information</h3>
                    <p>
                      Enter your identity details exactly as mentioned on
                      your documents.
                    </p>
                  </div>
                </div>

                <div className="personal-identity-grid">
                  {renderInputWithUpload(
                    "Aadhaar No.",
                    "aadhaarNo",
                    "Enter Aadhaar No.",
                    "aadhaarCard",
                    "Aadhaar Card",
                    {
                      required: true,
                      maxLength: 12,
                    }
                  )}

                  {renderInput(
                    "Name As Per Aadhaar",
                    "nameAsPerAadhaar",
                    "Enter name as per Aadhaar"
                  )}

                  <div className="hrms-form-group personal-identity-checkbox d-flex">
                    <FormCheckbox
                      label="Mobile-Aadhaar Link?"
                      name="mobileAadhaarLink"
                      checked={Boolean(formData.mobileAadhaarLink)}
                      onChange={handleChange}
                    />
                  </div>

                  {renderInput(
                    "Primary Mobile No.",
                    "primaryMobileNo",
                    "Enter mobile number",
                    {
                      type: "tel",
                      required: true,
                    }
                  )}

                  {renderInputWithUpload(
                    "PAN",
                    "pan",
                    "Enter PAN No.",
                    "panCard",
                    "PAN Card",
                    {
                      required: true,
                      maxLength: 10,
                    }
                  )}

                  <div className="hrms-form-group personal-identity-checkbox d-flex">
                    <FormCheckbox
                      label="PAN Link with Aadhaar?"
                      name="panLinkWithAadhaar"
                      checked={Boolean(formData.panLinkWithAadhaar)}
                      onChange={handleChange}
                    />
                  </div>

                  {renderInput(
                    "Name As Per PAN",
                    "nameAsPerPan",
                    "Enter name as per PAN"
                  )}
                </div>
              </section>
            </main>

            {/* =================================================
                RIGHT: SUMMARY / GUIDANCE
            ================================================= */}

            <aside className="personal-sidebar">
              <aside className="personal-upload-column">
                {/* SIGNATURE UPLOAD - UNCHANGED */}

                <div className="personal-upload-card">
                  <label
                    className="personal-upload-dropzone"
                    htmlFor="personal-signature-upload"
                  >
                    {signaturePreview ? (
                      <img
                        src={signaturePreview}
                        alt="Signature preview"
                        className="personal-upload-preview personal-signature-preview"
                      />
                    ) : (
                      <img
                        src={uploadIcon}
                        alt="Upload signature"
                        className="personal-upload-png-icon"
                      />
                    )}

                    <strong>
                      {signaturePreview
                        ? "Change Signature"
                        : "Upload Signature"}
                    </strong>

                    <span>
                      Click to browse your signature image
                    </span>

                    <small>
                      PNG or JPG · Recommended: clear signature
                    </small>
                  </label>

                  <input
                    id="personal-signature-upload"
                    className="personal-upload-input"
                    type="file"
                    name="signature"
                    accept="image/png,image/jpeg,image/jpg"
                    onChange={handleUpload}
                  />

                  {formData.signature && (
                    <div
                      className="personal-upload-selected"
                      title={
                        formData.signature?.name ||
                        "Signature already uploaded"
                      }
                    >
                      <FiCheckCircle />

                      <span>
                        {formData.signature?.name ||
                          "Signature already uploaded"}
                      </span>
                    </div>
                  )}

                  {errors.signature && (
                    <small className="personal-upload-error">
                      {errors.signature}
                    </small>
                  )}
                </div>
              </aside>

              {/* PROFILE GUIDANCE ILLUSTRATION - UNCHANGED */}

              <section
                className="personal-illustration-card"
                aria-label="Your profile guidance"
              >
                <div className="personal-illustration-art-wrap">
                  <img
                    src="/images/Personal_Illustration.png"
                    alt="Illustration of an employee updating her profile"
                    className="personal-profile-illustration"
                  />
                </div>

                <div className="personal-illustration-copy">
                  <div className="personal-copy-eyebrow">
                    <span className="personal-copy-eyebrow-dot"></span>
                    PROFILE MANAGEMENT
                  </div>

                  <div className="personal-profile-benefits">
                    <div className="personal-profile-benefit">
                      <span className="personal-benefit-icon">
                        <FiCheckCircle />
                      </span>

                      <div>
                        <strong>Accurate Information</strong>
                        <p>
                          Keep your employee details correct.
                        </p>
                      </div>
                    </div>

                    <div className="personal-profile-benefit">
                      <span className="personal-benefit-icon">
                        <FiRefreshCw />
                      </span>

                      <div>
                        <strong>Easy Updates</strong>
                        <p>
                          Make changes whenever you need.
                        </p>
                      </div>
                    </div>

                    <div className="personal-profile-benefit">
                      <span className="personal-benefit-icon">
                        <FiUserCheck />
                      </span>

                      <div>
                        <strong>Complete Profile</strong>
                        <p>
                          Build a better employee profile.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="personal-profile-note">
                    <FiShield />
                    <span>
                      Your information stays secure with us.
                    </span>
                  </div>
                </div>
              </section>
            </aside>
          </div>

          {/* SAVE BUTTON */}

          <div className="hrms-form-section-footer mt-3">
            <FormButton type="submit" variant="primary">
              Save & Next
            </FormButton>
          </div>
        </form>
      </div>
    </>
  );
}

export default Personal;
