
import { useState, useEffect } from "react";

import FormSelect from "../../../../common/components/Form/FormSelect";
import FormButton from "../../../../common/components/Form/FormButton";
import Toast from "../../../../common/components/Popups/Toast";

const initialRules = {
  paymentMode: "Bank Transfer",
  rounding: "2 Decimal Places",
  language: "English",
};

const RULE_OPTIONS = {
  paymentMode: ["Bank Transfer", "Cheque", "Cash"],
  rounding: ["2 Decimal Places", "Nearest Rupee"],
  language: ["English", "Hindi"],
};

export default function PayrollRulesForm({
  initialValues,
  rules,
  onSaved,
  onCancel,
}) {
  const [form, setForm] = useState({
    ...initialRules,
    ...(initialValues || rules || {}),
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    setForm({
      ...initialRules,
      ...(initialValues || rules || {}),
    });
  }, [initialValues, rules]);

  const handleChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  const validate = () => {
    const validationErrors = {};

    Object.keys(RULE_OPTIONS).forEach((field) => {
      if (!form[field]) {
        validationErrors[field] = "This field is required.";
      } else if (!RULE_OPTIONS[field].includes(form[field])) {
        validationErrors[field] = "Please select a valid option.";
      }
    });

    setErrors(validationErrors);

    return Object.keys(validationErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      setToast({
        message: "Please correct the highlighted fields.",
        type: "error",
      });
      return;
    }

    try {
      setSaving(true);

      const payload = { ...form };

      if (onSaved) {
        await onSaved(payload);
      }

      setToast({
        message: "Payroll Rules saved successfully.",
        type: "success",
      });
    } catch (error) {
      setToast({
        message: error?.message || "Unable to save Payroll Rules.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm({
      ...initialRules,
      ...(initialValues || rules || {}),
    });

    setErrors({});
    onCancel?.();
  };

  return (
    <div className="rps-form-content">
      <div className="rps-grid">
        <FormSelect
          label="Payment Mode"
          name="paymentMode"
          value={form.paymentMode}
          options={RULE_OPTIONS.paymentMode.map((item) => ({
            label: item,
            value: item,
          }))}
          error={errors.paymentMode}
          onChange={(event) =>
            handleChange("paymentMode", event.target.value)
          }
        />

        <FormSelect
          label="Rounding Rule"
          name="rounding"
          value={form.rounding}
          options={RULE_OPTIONS.rounding.map((item) => ({
            label: item,
            value: item,
          }))}
          error={errors.rounding}
          onChange={(event) =>
            handleChange("rounding", event.target.value)
          }
        />

        <FormSelect
          label="Payslip Language"
          name="language"
          value={form.language}
          options={RULE_OPTIONS.language.map((item) => ({
            label: item,
            value: item,
          }))}
          error={errors.language}
          onChange={(event) =>
            handleChange("language", event.target.value)
          }
        />
      </div>

      <div className="rps-actions">
        <FormButton
          type="button"
          variant="secondary"
          onClick={handleCancel}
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

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

export function validatePayrollRules(rules = {}) {
  const errors = {};

  Object.keys(RULE_OPTIONS).forEach((field) => {
    if (!rules[field]) {
      errors[field] = "This field is required.";
    } else if (!RULE_OPTIONS[field].includes(rules[field])) {
      errors[field] = "Please select a valid option.";
    }
  });

  return errors;
}
