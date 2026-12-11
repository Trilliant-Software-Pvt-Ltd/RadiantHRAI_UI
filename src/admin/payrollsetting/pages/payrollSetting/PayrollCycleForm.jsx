
import { useEffect, useState } from "react";

import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch";
import FormButton from "../../../../common/components/Form/FormButton";
import Toast from "../../../../common/components/Popups/Toast";

import {
  createFields,
  requireFields,
  validateDates,
} from "./FinancialYearForm.jsx";

import { createPayrollCycle } from "../../services/PayrollSettingApi.js";

import {
  initialPayrollCycle,
  mapPayrollCyclePayload,
} from "../../mappers/PayrollCycleMappers.js";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const DAYS = Array.from({ length: 31 }, (_, index) =>
  String(index + 1)
);

export default function PayrollCycleForm({
  cycle,
  initialValues,
  groupId,
  activeGroup,
  organizationId,
  entityId,
  currentUser,
  sourceId,
  createdByUser,
  onSaved,
  onCancel,
}) {
  const [form, setForm] = useState(() => ({
    ...initialPayrollCycle,
    ...(initialValues ?? cycle ?? {}),
  }));

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Get logged-in user details.
  const loggedInUserId =
    createdByUser ??
    currentUser?.id ??
    currentUser?.Id ??
    currentUser?.EmployeeID ??
    currentUser?.UserID ??
    "";

  const loggedInSourceId =
    sourceId ??
    currentUser?.sourceID ??
    currentUser?.SourceID ??
    "";

  // Update form when editing an existing record.
  useEffect(() => {
    const values = initialValues ?? cycle;

    if (values) {
      setForm({
        ...initialPayrollCycle,
        ...values,
      });
    }
  }, [initialValues, cycle]);

  // Common change handler.
  function change(key, value) {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [key]: "",
    }));
  }

  const fields = createFields({
    section: form,
    change,
    errors,
  });

  // Validate form.
 function validate() {
  const validationErrors = validatePayrollCycle({
    ...form,
    payrollGroupId: groupId,
  });

  setErrors(validationErrors);

  console.log("Payroll Cycle Form:", form);
  console.log("Selected Group ID:", groupId);
  console.log("Validation Errors:", validationErrors);

  return Object.keys(validationErrors).length === 0;
}

  // Save Payroll Cycle.

async function handleSave(event) {
  event.preventDefault();

  console.log("1. Save button clicked");

  if (saving) {
    console.log("Already saving...");
    return;
  }

  const validationErrors = validatePayrollCycle({
    ...form,
    payrollGroupId: groupId,
  });

  setErrors(validationErrors);

  console.log("2. Validation errors:", validationErrors);

  if (Object.keys(validationErrors).length > 0) {
    console.log("Validation failed. API will not be called.");
    return;
  }

  try {
    setSaving(true);

    const payload = mapPayrollCyclePayload({
      form: {
        ...form,
        payrollGroupId: groupId,
      },
      organizationId:
        organizationId ??
        activeGroup?.organizationId ??
        activeGroup?.RDHR0000IID,
      entityId:
        entityId ??
        activeGroup?.entityId ??
        activeGroup?.RDHR0000IIID,
    });

    const finalPayload = {
      ...payload,
      CreatedByUser: String(loggedInUserId),
      SourceID: String(loggedInSourceId),
    };

    console.log("3. Final API Payload:", finalPayload);
    console.log("4. Calling Create Payroll Cycle API...");

    const response = await createPayrollCycle(finalPayload);

    console.log("5. Create API Response:", response);

    setToast({
      message: "Payroll Cycle created successfully.",
      type: "success",
    });

    onSaved?.(response);
  } catch (error) {
    console.error(
      "Payroll Cycle API Error:",
      error?.response?.data || error
    );

    setToast({
      message:
        error?.response?.data?.Message ||
        error?.message ||
        "Failed to create Payroll Cycle.",
      type: "error",
    });
  } finally {
    setSaving(false);
  }
}

  // Cancel form.
  function handleCancel() {
    setForm({
      ...initialPayrollCycle,
      ...(initialValues ?? cycle ?? {}),
    });

    setErrors({});
    onCancel?.();
  }

  return (
    <form className="rps-panel" onSubmit={handleSave} noValidate>

      {/* Group is selected in the parent PayrollSettings.jsx form. */}
      {!groupId && (
        <p className="text-danger">
          Please select a Group from the parent form before saving.
        </p>
      )}

      {/* Payment Day and Payroll Frequency */}
      <div
        className="rps-grid"
        style={{
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        }}
      >
        {fields.select("paymentDay", "Payment Day", DAYS)}

        {fields.select("frequency", "Payroll Frequency", [
          "Monthly",
          "Weekly",
          "Fixed",
          "Twice Monthly",
        ])}
      </div>

      {/* Monthly */}
      {form.frequency === "Monthly" && (
        <>
          {fields.select("monthlyType", "Cycle Type", [
            "Calendar Month",
            "Fixed Period",
            "Custom Cycle",
          ])}

          {form.monthlyType === "Calendar Month" && (
            <p className="rps-note">
              1st through the last day of the month.
            </p>
          )}

          {form.monthlyType === "Fixed Period" && (
            <div className="rps-grid">
              {fields.select("startDay", "Start Day", DAYS)}
              {fields.select("endDay", "End Day", DAYS)}
            </div>
          )}

          {form.monthlyType === "Custom Cycle" && (
            <div className="rps-grid">
              {fields.date("from", "From Date")}
              {fields.date("to", "To Date")}
            </div>
          )}
        </>
      )}

      {/* Weekly */}
      {form.frequency === "Weekly" && (
        <>
          <div className="rps-grid">
            {fields.select("cutoff", "Cut-off Day", WEEKDAYS)}
            {fields.select("processing", "Processing Day", WEEKDAYS)}
          </div>

          <div className="rps-actions">
            <span>Include Holidays in Cycle</span>

            <FormToggleSwitch
              label="Include Holidays in Cycle"
              checked={Boolean(form.holidays)}
              onChange={(checked) =>
                change("holidays", checked)
              }
            />
          </div>
        </>
      )}

      {/* Fixed */}
      {form.frequency === "Fixed" && (
        <div className="rps-grid">
          {fields.input("fixedDays", "Fixed Days", "number")}
          {fields.input("adjustedDays", "Adjusted Days", "number")}
        </div>
      )}

      {/* Twice Monthly */}
      {form.frequency === "Twice Monthly" && (
        <div className="rps-grid">
          <p className="rps-note">
            <strong>First period</strong>
            <br />
            1st–15th
          </p>

          <p className="rps-note">
            <strong>Second period</strong>
            <br />
            16th–last day of the month
          </p>
        </div>
      )}

      {/* Form Actions */}
      <div className="rps-actions hrms-form-section-footer">
        <FormButton
          type="button"
          variant="secondary"
          onClick={handleCancel}
          disabled={saving}
        >
          Cancel
        </FormButton>

        <FormButton
          type="submit"
          disabled={saving}
        >
          {saving ? "Saving..." : "Save"}
        </FormButton>
      </div>

      {/* Toast */}
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </form>
  );
}

// Payroll Cycle Validation.
export function validatePayrollCycle(cycle = {}) {
  const errors = {};

  requireFields(errors, cycle, {
    paymentDay: "Payment Day",
    frequency: "Payroll Frequency",
    payrollGroupId: "Group",
  });

  if (cycle.frequency === "Monthly") {
    requireFields(errors, cycle, {
      monthlyType: "Cycle Type",
    });

    if (cycle.monthlyType === "Custom Cycle") {
      validateDates(errors, cycle);
    }

    if (cycle.monthlyType === "Fixed Period") {
      requireFields(errors, cycle, {
        startDay: "Start Day",
        endDay: "End Day",
      });

      const start = Number(cycle.startDay);
      const end = Number(cycle.endDay);

      if (
        cycle.startDay &&
        cycle.endDay &&
        start > end
      ) {
        errors.endDay = "End Day must be on or after Start Day.";
      }
    }
  }

  if (cycle.frequency === "Weekly") {
    requireFields(errors, cycle, {
      cutoff: "Cut-off Day",
      processing: "Processing Day",
    });
  }

  if (cycle.frequency === "Fixed") {
    if (
      !/^\d+$/.test(String(cycle.fixedDays ?? "")) ||
      !Number.isSafeInteger(Number(cycle.fixedDays)) ||
      Number(cycle.fixedDays) < 1
    ) {
      errors.fixedDays = "Enter a positive whole number.";
    }

    if (
      !/^\d+$/.test(String(cycle.adjustedDays ?? "")) ||
      !Number.isSafeInteger(Number(cycle.adjustedDays))
    ) {
      errors.adjustedDays =
        "Enter zero or a positive whole number.";
    }
  }

  return errors;
}
