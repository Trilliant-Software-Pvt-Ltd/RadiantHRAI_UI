
import { useState } from "react";

import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormButton from "../../../../common/components/Form/FormButton";

import { createFinancialYear } from "../../services/PayrollSettingApi";

import Toast from "../../../../common/components/Popups/Toast";
import useAuthStore from "../../../../auth/store/authStore";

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
  onCancel,
  onSaved,
}) {
  // Logged-in employee
  const employeeId = useAuthStore((state) => state.employeeId);

  // Independent form draft
  const [financial, setFinancial] = useState(() => ({
    ...initialFinancial,
    ...(initialValues ?? {}),
  }));

  // Independent validation
  const [errors, setErrors] = useState({});

  // Independent loading state
  const [saving, setSaving] = useState(false);

  // Independent feedback
  const [toast, setToast] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
  };

  // Handle field changes
  const change = (name, value) => {
    setFinancial((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  // Date conversion for existing API contract
  const toApiDate = (value) => {
    if (!value) return null;

    return `${value}T00:00:00.000Z`;
  };

  // Existing API payload structure
  const mapFinancialYearPayload = () => ({
    RDHR0000LIIID_Encrypted: "",
    IsDeactivated: true,
    CreatedByUser: String(employeeId ?? "admin"),
    SourceID: "WEB",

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
  });

  // Save Financial Year
  const handleSave = async () => {
    if (saving) return;

    const validationErrors = validateFinancialYear(financial);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      showToast(
        "Please fill all required fields correctly.",
        "error"
      );
      return;
    }

    try {
      setSaving(true);

      const payload = mapFinancialYearPayload();

      const response = await createFinancialYear(payload);

      // API succeeded. Notify parent only after success.
      showToast(
        "Financial Year saved successfully.",
        "success"
      );

      onSaved?.({
        financial: { ...financial },
        response,
      });
    } catch (error) {
      console.error("Financial Year save error:", error);

      showToast(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to save Financial Year.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  // Reusable field configuration
  const fields = createFields({
    section: financial,
    errors,
    change,
  });

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Financial Year */}
      <div className="rps-grid" style={threeColumnRow}>
        {fields.select(
          "basis",
          "Financial Year",
          ["Apr–Mar", "Jan–Dec"]
        )}

        {fields.date("from", "Financial From Date")}

        {fields.date("to", "Financial To Date")}
      </div>

      {/* Tax Year */}
      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("taxYear", "Tax Year")}

        {fields.date("taxFrom", "Tax From Date")}

        {fields.date("taxTo", "Tax To Date")}
      </div>

      {/* Assessment Year */}
      <div className="rps-grid" style={threeColumnRow}>
        {fields.input(
          "assessmentYear",
          "Tax Assessment Year"
        )}
      </div>

      {/* Payroll Year */}
      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("payrollYear", "Payroll Year")}

        {fields.date("payrollFrom", "Payroll From Date")}

        {fields.date("payrollTo", "Payroll To Date")}
      </div>

      {/* Actions */}
      <div className="rps-actions hrms-form-section-footer">
        <FormButton
          variant="secondary"
          type="button"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </FormButton>

        <FormButton
          type="button"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save"}
        </FormButton>
      </div>
    </>
  );
}

// ======================================================
// Select Component
// ======================================================

function Select({ options = [], ...props }) {
  const safeOptions = Array.isArray(options) ? options : [];

  return (
    <FormSelect
      {...props}
      options={safeOptions.map((item) => {
        if (typeof item === "string") {
          return {
            value: item,
            label: item,
          };
        }

        return item;
      })}
    />
  );
}

// ======================================================
// Reusable Fields
// ======================================================

export function createFields({
  section,
  change,
  errors = {},
}) {
  const handleChange = ({ target }) => {
    change(target.name, target.value);
  };

  const field = (key, label) => ({
    label,
    name: key,
    value: section[key] ?? "",
    error: errors[key],
    onChange: handleChange,
  });

  return {
    select: (key, label, options) => (
      <Select
        {...field(key, label)}
        options={options}
        required
      />
    ),

    input: (key, label, type = "text") => (
      <FormInput
        {...field(key, label)}
        type={type}
        required
      />
    ),

    date: (key, label) => (
      <FormDate
        {...field(key, label)}
        required
      />
    ),
  };
}

export { Select };

// ======================================================
// Required Field Validation
// ======================================================

export function requireFields(errors, values, labels) {
  for (const [key, label] of Object.entries(labels)) {
    if (!String(values[key] ?? "").trim()) {
      errors[key] = `${label} is required.`;
    }
  }
}

// ======================================================
// Date Validation
// ======================================================

export function validateDates(errors, { from, to }) {
  requireFields(
    errors,
    { from, to },
    {
      from: "From Date",
      to: "To Date",
    }
  );

  if (from && to && from > to) {
    errors.to =
      "To Date must be on or after From Date.";
  }
}

// ======================================================
// Financial Year Validation
// ======================================================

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
    requireFields(
      errors,
      financial,
      {
        [fromKey]: `${label} From Date`,
        [toKey]: `${label} To Date`,
      }
    );

    const from = financial[fromKey];
    const to = financial[toKey];

    if (from && to && from > to) {
      errors[toKey] =
        `${label} To Date must be on or after ${label} From Date.`;
    }
  }

  return errors;
}
