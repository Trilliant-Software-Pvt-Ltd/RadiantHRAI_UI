
import { useState } from "react";

import FormButton from "../../../../common/components/Form/FormButton";
import Toast from "../../../../common/components/Popups/Toast";

import {
  PayrollHeadTable,
  ROW_SECTIONS,
  validatePayHeads,
} from "./ManagePayHeadsForm.jsx";

const SECTION = "headsB";

function createInitialRows() {
  return ROW_SECTIONS[SECTION].fixed.map(([head, details]) => ({
    head,
    details,
    selected: false,
    calculation: "Fixed",
    formula: "",
    fixed: true,
  }));
}

export default function DeductionBenefitForm({
  initialValues,
  onSaved,
  onCancel,
}) {
  const [rows, setRows] = useState(
    initialValues?.rows?.length
      ? initialValues.rows
      : createInitialRows()
  );

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Update an existing row
  const handleChange = (head, key, value) => {
    setRows((previousRows) =>
      previousRows.map((row) =>
        row.head === head
          ? { ...row, [key]: value }
          : row
      )
    );

    setErrors((previousErrors) => {
      const updatedErrors = { ...previousErrors };
      delete updatedErrors[`${SECTION}-${head}-${key}`];
      return updatedErrors;
    });
  };

  // Add a new deduction/benefit row
  const handleAdd = () => {
    const config = ROW_SECTIONS[SECTION];
    const usedHeads = rows.map((row) => row.head);

    const availableLetters = Array.from(
      { length: config.limit.charCodeAt(0) - 64 },
      (_, index) => String.fromCharCode(65 + index)
    );

    const nextLetter = availableLetters.find(
      (letter) => !usedHeads.includes(`${config.prefix}${letter}`)
    );

    if (!nextLetter) return;

    setRows((previousRows) => [
      ...previousRows,
      {
        head: `${config.prefix}${nextLetter}`,
        details: "",
        selected: false,
        calculation: "Fixed",
        formula: "",
        fixed: false,
      },
    ]);
  };

  // Remove the latest additional row
  const handleRemove = (row) => {
    if (!row || row.fixed) return;

    setRows((previousRows) =>
      previousRows.filter((item) => item.head !== row.head)
    );

    setErrors((previousErrors) => {
      const updatedErrors = { ...previousErrors };

      Object.keys(updatedErrors).forEach((key) => {
        if (key.startsWith(`${SECTION}-${row.head}-`)) {
          delete updatedErrors[key];
        }
      });

      return updatedErrors;
    });
  };

  // Validate the form
  const validate = () => {
    const validationErrors = validatePayHeads(
      [SECTION],
      { [SECTION]: rows }
    );

    setErrors(validationErrors);

    return Object.keys(validationErrors).length === 0;
  };

  // Save form data locally and pass it to the optional callback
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

      const payload = {
        section: SECTION,
        rows: rows.map((row) => ({ ...row })),
      };

      if (onSaved) {
        await onSaved(payload);
      }

      setToast({
        message: "Deduction & Benefit details saved successfully.",
        type: "success",
      });
    } catch (error) {
      setToast({
        message:
          error?.message || "Unable to save Deduction & Benefit details.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  // Cancel and reset
  const handleCancel = () => {
    setRows(
      initialValues?.rows?.length
        ? initialValues.rows
        : createInitialRows()
    );

    setErrors({});
    onCancel?.();
  };

  return (
    <div className="rps-form-content">
      <PayrollHeadTable
        section={SECTION}
        rows={rows}
        errors={errors}
        onChange={handleChange}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />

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
