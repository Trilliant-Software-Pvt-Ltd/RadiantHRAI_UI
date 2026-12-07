
import React, { useMemo, useState } from "react";
import {
  FiArrowLeft,
  FiUser,
  FiPlus,
  FiTrash2,
  FiCheckCircle,
  FiAlertCircle,
  FiChevronDown,
  FiChevronUp,
  FiShield,
} from "react-icons/fi";

import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormButton from "../../../../common/components/Form/FormButton";
import DynamicCalendar from "../../../../common/components/calendar/DynamicCalendar";

import "./Nominee.css";

const createEmptyNominee = () => ({
  nomineeId: null,
  rdhR0000XXIXId: null,
  memberName: "",
  relation: "",
  relationId: "",
  dob: "",
  age: "",
  aadharNo: "",
  nomineePercentage: "",
  address: "",
  cityName: "",
  stateName: "",
});

const relationOptions = [
  { label: "Father", value: "Father" },
  { label: "Mother", value: "Mother" },
  { label: "Spouse", value: "Spouse" },
  { label: "Son", value: "Son" },
  { label: "Daughter", value: "Daughter" },
  { label: "Brother", value: "Brother" },
  { label: "Sister", value: "Sister" },
  { label: "Other", value: "Other" },
];

const parseNomineeDate = (date) => {
  if (!date) return null;

  // DynamicCalendar uses dd-mm-yyyy; also accept an existing yyyy-mm-dd value.
  const parts = String(date).split(/[/-]/);
  let day;
  let month;
  let year;

  if (parts.length === 3 && parts[0].length === 4) {
    [year, month, day] = parts.map(Number);
  } else if (parts.length === 3) {
    [day, month, year] = parts.map(Number);
  } else {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
};

const calculateAge = (date) => {
  if (!date) return "";

  const birthDate = parseNomineeDate(date);
  if (!birthDate) return "";

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();

  const monthDifference = today.getMonth() - birthDate.getMonth();

  if (
    monthDifference < 0 ||
    (monthDifference === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age >= 0 ? age : "";
};

function Nominee({ employee, onBackToList, onSave }) {
  const [nominees, setNominees] = useState([createEmptyNominee()]);
  const [collapsedNominees, setCollapsedNominees] = useState({});
  const [errors, setErrors] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteIndex, setDeleteIndex] = useState(null);

  const employeeName = employee?.name || "Mr.Tiger";
  const employeeId = employee?.empId || "223443397";
  const employeeDesignation =
    employee?.designation || "Sr.Developer - Back office";

  const totalPercentage = useMemo(
    () =>
      nominees.reduce(
        (total, nominee) =>
          total + (Number(nominee.nomineePercentage) || 0),
        0,
      ),
    [nominees],
  );

  const remainingPercentage = Math.max(0, 100 - totalPercentage);
  const isPercentageComplete = totalPercentage === 100;

  const updateNominee = (index, field, value) => {
    setNominees((previous) =>
      previous.map((nominee, i) =>
        i === index ? { ...nominee, [field]: value } : nominee,
      ),
    );

    setErrors((previous) => ({
      ...previous,
      [`${index}-${field}`]: "",
    }));
  };

  const handleFieldChange = (index, field, value) => {
    if (field === "dob") {
      const age = calculateAge(value);

      setNominees((previous) =>
        previous.map((nominee, i) =>
          i === index ? { ...nominee, dob: value, age } : nominee,
        ),
      );

      setErrors((previous) => ({
        ...previous,
        [`${index}-dob`]: "",
      }));

      return;
    }

    if (field === "aadharNo") {
      value = value.replace(/\D/g, "").slice(0, 12);
    }

    if (field === "nomineePercentage") {
      value = value.replace(/\D/g, "");

      if (value !== "") {
        value = Math.min(Number(value), 100).toString();
      }
    }

    updateNominee(index, field, value);
  };

  const handleRelationChange = (index, value) => {
    const duplicate = nominees.some(
      (nominee, i) => i !== index && nominee.relation === value,
    );

    if (duplicate) {
      setErrors((previous) => ({
        ...previous,
        [`${index}-relation`]: "This relation is already selected.",
      }));
      return;
    }

    updateNominee(index, "relation", value);
  };

  const addNominee = () => {
    if (nominees.length >= 3) return;

    setNominees((previous) => [...previous, createEmptyNominee()]);
  };

  const confirmDelete = (index) => {
    setDeleteIndex(index);
    setShowDeleteModal(true);
  };

  const handleDelete = () => {
    if (deleteIndex === null) return;

    setNominees((previous) => {
      const updated = previous.filter((_, index) => index !== deleteIndex);

      return updated.length ? updated : [createEmptyNominee()];
    });

    setErrors({});
    setCollapsedNominees({});
    setDeleteIndex(null);
    setShowDeleteModal(false);
  };

  const validateNominees = () => {
    const newErrors = {};

    nominees.forEach((nominee, index) => {
      if (!nominee.memberName.trim()) {
        newErrors[`${index}-memberName`] = "Member name is required.";
      }

      if (!nominee.relation) {
        newErrors[`${index}-relation`] = "Please select a relation.";
      }

      if (!nominee.dob) {
        newErrors[`${index}-dob`] = "Date of birth is required.";
      } else {
        const age = calculateAge(nominee.dob);

        if (age === "" || age < 18) {
          newErrors[`${index}-dob`] =
            "Nominee must be at least 18 years old.";
        }

        const birthDate = parseNomineeDate(nominee.dob);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (birthDate && birthDate > today) {
          newErrors[`${index}-dob`] = "Future date is not allowed.";
        }
      }

      if (!nominee.aadharNo) {
        newErrors[`${index}-aadharNo`] = "Aadhaar number is required.";
      } else if (nominee.aadharNo.length !== 12) {
        newErrors[`${index}-aadharNo`] =
          "Aadhaar number must contain 12 digits.";
      } else if (
        nominees.some(
          (item, i) =>
            i !== index && item.aadharNo === nominee.aadharNo,
        )
      ) {
        newErrors[`${index}-aadharNo`] =
          "Duplicate Aadhaar number is not allowed.";
      }

      if (
        nominee.nomineePercentage === "" ||
        Number(nominee.nomineePercentage) <= 0
      ) {
        newErrors[`${index}-nomineePercentage`] =
          "Please enter a valid percentage.";
      }
    });

    if (totalPercentage !== 100) {
      newErrors.percentage =
        "The total nominee percentage must be exactly 100%.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateNominees()) return;

    if (onSave) {
      onSave({ nominee: nominees });
    } else {
      // console.log("Nominee Details:", nominees);
    }
  };

  return (
    <div className="hrms-form-container nominee-page">
      {/* HEADER */}
      <section className="eod-banner nominee-banner">
        <div className="eod-banner-content">
          <h1>Nominee Details</h1>
          <p>
            Add and manage your nominee information for employee benefits
            and records.
          </p>

          <div className="eod-employee-info">
            {employee?.avatar ? (
              <img src={employee.avatar} alt={employeeName} />
            ) : (
              <div className="eod-avatar-fallback">
                <FiUser />
              </div>
            )}

            <div>
              <strong>{employeeName}</strong>
              <span>
                {employeeId} · {employeeDesignation}
              </span>
            </div>
          </div>
        </div>
        <button
            type="button"
            className="personal-back-button"
            onClick={onBackToList}
          >
            <FiArrowLeft />
            Back to Dashboard
          </button>
      </section>

      {/* NOMINEE FORM */}
      <section className="nominee-main-card">
        <div className="nominee-main-body">
            {nominees.map((nominee, index) => (
              <div className="nominee-item-card" key={index}>
                <div className="nominee-item-header">
                  <div className="nominee-item-title">
                    <span className="nominee-item-avatar">
                      <FiUser />
                    </span>

                    <div>
                      <h3>Nominee {index + 1}</h3>
                      <p>Personal and allocation details</p>
                    </div>
                  </div>

                  <div className="nominee-item-actions">
                    <span className="nominee-count-badge">
                      {index + 1} / 3 Nominees
                    </span>

                    <button
                      type="button"
                      className="nominee-collapse-button"
                      onClick={() =>
                        setCollapsedNominees((previous) => ({
                          ...previous,
                          [index]: !previous[index],
                        }))
                      }
                      aria-label={`${collapsedNominees[index] ? "Expand" : "Collapse"} Nominee ${index + 1}`}
                      title={collapsedNominees[index] ? "Expand nominee" : "Collapse nominee"}
                    >
                      {collapsedNominees[index] ? <FiChevronDown /> : <FiChevronUp />}
                    </button>

                    <button
                      type="button"
                      className="nominee-delete-button"
                      onClick={() => confirmDelete(index)}
                      title="Delete nominee"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>

                {!collapsedNominees[index] && (
                  <div className="nominee-fields-wrapper">
                  <div className="hrms-form-row-3 nominee-form-row">
                    <div className="hrms-form-group">
                      <FormInput
                        label="Member Name"
                        name={`memberName-${index}`}
                        value={nominee.memberName}
                        onChange={(value) =>
                          handleFieldChange(index, "memberName", value)
                        }
                        placeholder="Enter member name"
                        error={errors[`${index}-memberName`]}
                      />
                    </div>

                    <div className="hrms-form-group">
                      <FormSelect
                        label="Relation"
                        name={`relation-${index}`}
                        value={nominee.relation}
                        onChange={(value) =>
                          handleRelationChange(index, value)
                        }
                        options={relationOptions}
                        placeholder="Select relation"
                        error={errors[`${index}-relation`]}
                      />
                    </div>

                    <div className="hrms-form-group">
                      <DynamicCalendar
                        mode="dd-mm-yyyy"
                        label="Date of Birth"
                        name={`dob-${index}`}
                        value={nominee.dob}
                        onChange={(value) =>
                          handleFieldChange(index, "dob", value)
                        }
                        placeholder="dd/mm/yyyy"
                        required
                        error={errors[`${index}-dob`]}
                      />
                    </div>
                  </div>

                  <div className="hrms-form-row-3 nominee-form-row">
                    <div className="hrms-form-group">
                      <FormInput
                        label="Age"
                        name={`age-${index}`}
                        value={nominee.age}
                        placeholder="Auto calculated"
                        disabled
                      />
                    </div>

                    <div className="hrms-form-group">
                      <FormInput
                        label="Aadhaar Number"
                        name={`aadharNo-${index}`}
                        value={nominee.aadharNo}
                        onChange={(value) =>
                          handleFieldChange(index, "aadharNo", value)
                        }
                        placeholder="Enter 12 digit Aadhaar"
                        maxLength={12}
                        error={errors[`${index}-aadharNo`]}
                      />
                    </div>

                    <div className="hrms-form-group">
                      <FormInput
                        label="Nominee Percentage (%)"
                        name={`nomineePercentage-${index}`}
                        value={nominee.nomineePercentage}
                        onChange={(value) =>
                          handleFieldChange(
                            index,
                            "nomineePercentage",
                            value,
                          )
                        }
                        placeholder="Enter percentage"
                        error={errors[`${index}-nomineePercentage`]}
                      />
                    </div>
                    <div className="hrms-form-group full-width">
                      <FormInput
                        label="Address"
                        name={`address-${index}`}
                        value={nominee.address}
                        onChange={(value) =>
                          handleFieldChange(index, "address", value)
                        }
                        placeholder="Enter complete address"
                      />
                    </div>
                    <div className="hrms-form-group">
                      <FormInput
                        label="City"
                        name={`cityName-${index}`}
                        value={nominee.cityName}
                        onChange={(value) =>
                          handleFieldChange(index, "cityName", value)
                        }
                        placeholder="Enter city"
                      />
                    </div>

                    <div className="hrms-form-group">
                      <FormInput
                        label="State"
                        name={`stateName-${index}`}
                        value={nominee.stateName}
                        onChange={(value) =>
                          handleFieldChange(index, "stateName", value)
                        }
                        placeholder="Enter state"
                      />
                    </div>
                  </div>
                  </div>
                )}
              </div>
            ))}

            {/* ADD NOMINEE */}
            {nominees.length < 3 && (
              <button
                type="button"
                className="nominee-add-card"
                onClick={addNominee}
              >
                <span className="nominee-add-icon">
                  <FiPlus />
                </span>

                <span className="nominee-add-text">
                  <strong>Add Another Nominee</strong>
                  <small>
                    You can add up to 3 nominees.
                  </small>
                </span>
              </button>
            )}

            {/* PERCENTAGE SUMMARY */}
            <div
              className={`nominee-percentage-summary ${
                isPercentageComplete ? "complete" : "incomplete"
              }`}
            >
              <div className="nominee-percentage-top">
                <div className="nominee-percentage-info">
                  <span className="nominee-percentage-icon">
                    {isPercentageComplete ? (
                      <FiCheckCircle />
                    ) : (
                      <FiAlertCircle />
                    )}
                  </span>

                  <div>
                    <strong>Nominee Allocation</strong>
                    <span>
                      {isPercentageComplete
                        ? "Your allocation is complete."
                        : "Allocate the remaining percentage among nominees."}
                    </span>
                  </div>
                </div>

                <div className="nominee-percentage-value">
                  <strong>{totalPercentage}%</strong>
                  <span>of 100%</span>
                </div>
              </div>

              <div className="nominee-percentage-progress">
                <span
                  style={{
                    width: `${Math.min(totalPercentage, 100)}%`,
                  }}
                />
              </div>

              <div className="nominee-percentage-footer">
                <span>Allocated: {totalPercentage}%</span>
                <span>Remaining: {remainingPercentage}%</span>
              </div>

              {errors.percentage && (
                <p className="nominee-percentage-error">
                  <FiAlertCircle />
                  {errors.percentage}
                </p>
              )}
            </div>
        </div>

        {/* FOOTER */}
        <div className="nominee-form-footer">
          <div className="nominee-footer-note">
            <FiShield />
            <span>Your nominee information is securely maintained.</span>
          </div>

          <div className="nominee-footer-actions">
            <FormButton type="button" onClick={handleSave}>
              Save & Next
            </FormButton>
          </div>
        </div>
      </section>

      {/* DELETE CONFIRMATION */}
      {showDeleteModal && (
        <div
          className="nominee-modal-overlay"
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            className="nominee-delete-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="nominee-delete-modal-icon">
              <FiTrash2 />
            </span>

            <h3>Delete Nominee?</h3>

            <p>
              Are you sure you want to remove this nominee's details?
              This action cannot be undone.
            </p>

            <div className="nominee-delete-modal-actions">
              <button
                type="button"
                className="nominee-modal-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="nominee-modal-confirm"
                onClick={handleDelete}
              >
                Delete Nominee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Nominee;
