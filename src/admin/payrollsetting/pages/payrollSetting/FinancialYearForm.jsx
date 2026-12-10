import { useState } from "react";

import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormButton from "../../../../common/components/Form/FormButton";

import { createFinancialYear } from "../../services/PayrollSettingApi";

import Toast from "../../../../common/components/Popups/Toast";

const threeColumnRow = {
  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
};

const initialFinancial = {
  basis: "Apr–Mar",
  from: "",
  to: "",
  taxYear: "",
  taxFrom: "",
  taxTo: "",
  assessmentYear: "",
  payrollYear: "",
  payrollFrom: "",
  payrollTo: "",
};

export default function FinancialYearForm({
  financial: initialValues,
  change: parentChange,
  errors: parentErrors = {},
  organizationId,
  entityId,
  employeeId,
}) {
  const [financial, setFinancial] = useState(initialValues ?? initialFinancial);

  const [errors, setErrors] = useState(parentErrors);
  const [saving, setSaving] = useState(false);
  const [cancel, setCancel] = useState(false);

  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({
      show: true,
      message,
      type,
    });
  };

  // Handle form field changes
  const change = (name, value) => {
    setFinancial((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    // Keep parent state synchronized if parent supplied a handler
    parentChange?.(name, value);
  };

  const fields = createFields({
    section: financial,
    errors,
    change,
  });

  // Convert date into API date format
  const toApiDate = (value) => {
    if (!value) return null;

    return `${value}T00:00:00.000Z`;
  };

  // Create API payload
  const mapFinancialYearPayload = () => {
    return {
      RDHR0000LIIID_Encrypted: "",
      IsDeactivated: true,
      CreatedByUser: String(employeeId ?? "admin"),
      SourceID: "WEB",

      // RDHR0000IID: Number(organizationId),
      // RDHR0000IIID: Number(entityId),

      RDHR0000LIIYear: String(financial.basis ?? ""),
      RDHR0000LIIFromDate: toApiDate(financial.from),
      RDHR0000LIIToDate: toApiDate(financial.to),

      TaxYear: String(financial.taxYear ?? ""),
      TAXFromDate: toApiDate(financial.taxFrom),
      TAXToDate: toApiDate(financial.taxTo),

      TaxAssessmentYear: String(financial.assessmentYear ?? ""),

      PayrollYear: String(financial.payrollYear ?? ""),
      PayrollFromDate: toApiDate(financial.payrollFrom),
      PayrollToDate: toApiDate(financial.payrollTo),
    };
  };

  // Save Financial Year
  const handleSave = async () => {
    const validationErrors = validateFinancialYear(financial);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      showToast("Please fill all required fields correctly.", "error");
      return;
    }

    const payload = mapFinancialYearPayload();

    try {
      setSaving(true);

      console.log("Financial Year Payload:", payload);

      const response = await createFinancialYear(payload);

      console.log("Financial Year Response:", response);

      showToast("Financial Year saved successfully.", "success");
    } catch (error) {
      console.error("Financial Year Save Error:", error);

      showToast(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save Financial Year.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Toast Message */}
      {toast.show && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() =>
            setToast((previous) => ({
              ...previous,
              show: false,
            }))
          }
        />
      )}
      <div className="rps-grid" style={threeColumnRow}>
        {fields.select("basis", "Financial Year", ["Apr–Mar", "Jan–Dec"])}

        {fields.date("from", "Financial From Date")}
        {fields.date("to", "Financial To Date")}
      </div>

      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("taxYear", "Tax Year")}
        {fields.date("taxFrom", "Tax From Date")}
        {fields.date("taxTo", "Tax To Date")}
      </div>

      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("assessmentYear", "Tax Assessment Year")}
      </div>

      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("payrollYear", "Payroll Year")}
        {fields.date("payrollFrom", "Payroll From Date")}
        {fields.date("payrollTo", "Payroll To Date")}
      </div>

      <div className="rps-actions hrms-form-section-footer">
        <FormButton
          variant="secondary"
          type="button"
          onClick={() => window.history.back()}
        >
          Cancel
        </FormButton>

        <FormButton type="button" onClick={handleSave} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </FormButton>
      </div>
    </>
  );
}

//====================== Select Component ======================

function Select({ options, ...props }) {
  return (
    <FormSelect
      {...props}
      options={options.map((value) => ({
        value,
        label: value,
      }))}
    />
  );
}

//====================== Reusable Fields ======================

export function createFields({ section, change, errors = {} }) {
  const handleChange = ({ target }) => change(target.name, target.value);

  const field = (key, label) => ({
    label,
    name: key,
    value: section[key] ?? "",
    error: errors[key],
    onChange: handleChange,
  });

  return {
    select: (key, label, options) => (
      <Select {...field(key, label)} options={options} required />
    ),

    input: (key, label, type = "text") => (
      <FormInput {...field(key, label)} type={type} required />
    ),

    date: (key, label) => <FormDate {...field(key, label)} required />,
  };
}

export { Select };

//====================== Required Field Validation ======================

export function requireFields(errors, values, labels) {
  for (const [key, label] of Object.entries(labels)) {
    if (!String(values[key] ?? "").trim()) {
      errors[key] = `${label} is required.`;
    }
  }
}

//====================== Date Validation ======================

export function validateDates(errors, { from, to }) {
  requireFields(
    errors,
    { from, to },
    {
      from: "From Date",
      to: "To Date",
    },
  );

  if (from && to && from > to) {
    errors.to = "To Date must be on or after From Date.";
  }
}

//====================== Financial Year Validation ======================

export function validateFinancialYear(financial) {
  const errors = {};

  requireFields(errors, financial, {
    basis: "Financial Year",
    taxYear: "Tax Year",
    assessmentYear: "Tax Assessment Year",
    payrollYear: "Payroll Year",
  });

  const dateRanges = [
    ["from", "to", "Financial"],
    ["taxFrom", "taxTo", "Tax"],
    ["payrollFrom", "payrollTo", "Payroll"],
  ];

  for (const [fromKey, toKey, label] of dateRanges) {
    requireFields(errors, financial, {
      [fromKey]: `${label} From Date`,
      [toKey]: `${label} To Date`,
    });

    const from = financial[fromKey];
    const to = financial[toKey];

    if (from && to && from > to) {
      errors[toKey] =
        `${label} To Date must be on or after ${label} From Date.`;
    }
  }

  return errors;
}
