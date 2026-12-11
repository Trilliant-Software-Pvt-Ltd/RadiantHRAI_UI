
import { useState } from "react";

import FormButton from "../../../../common/components/Form/FormButton";
import Toast from "../../../../common/components/Popups/Toast";

import {
  PayrollHeadTable,
  ROW_SECTIONS,
  validatePayHeads,
} from "./ManagePayHeadsForm.jsx";

const createInitialRows = () => ({
  mappingA: ROW_SECTIONS.mappingA.fixed.map(([head, details]) => ({
    head,
    details,
    selected: false,
    formula: "",
    calculation: "Fixed",
    fixed: true,
  })),

  mappingB: ROW_SECTIONS.mappingB.fixed.map(([head, details]) => ({
    head,
    details,
    selected: false,
    formula: "",
    calculation: "Fixed",
    fixed: true,
  })),
});

export default function VariableHeadsForm({
  initialValues,
  mapping = false,
  onSaved,
  onCancel,
}) {
  const [rows, setRows] = useState(() => ({
    ...createInitialRows(),
    ...(initialValues || {}),
  }));

  const [isEditing, setIsEditing] = useState(mapping);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Update row fields
  const handleChangeRows = (section, updater) => {
    setRows((previous) => ({
      ...previous,
      [section]:
        typeof updater === "function"
          ? updater(previous[section])
          : updater,
    }));
  };

  // Update one row
  const handleUpdate = (section, head, key, value) => {
    handleChangeRows(section, (previous) =>
      previous.map((row) =>
        row.head === head
          ? { ...row, [key]: value }
          : row
      )
    );

    setErrors((previous) => {
      const updated = { ...previous };
      delete updated[`${section}-${head}-${key}`];
      return updated;
    });
  };

  // Add a new mapping row
  const handleAdd = (section) => {
    const config = ROW_SECTIONS[section];

    const maximum = config.limit.charCodeAt(0) - 64;

    const addedRows = rows[section].filter(
      (row) => !row.fixed
    );

    if (addedRows.length >= maximum) return;

    const usedHeads = rows[section].map((row) => row.head);

    const nextLetter = Array.from(
      { length: maximum },
      (_, index) => String.fromCharCode(65 + index)
    ).find(
      (letter) => !usedHeads.includes(`${config.prefix}${letter}`)
    );

    if (!nextLetter) return;

    handleChangeRows(section, (previous) => [
      ...previous,
      {
        head: `${config.prefix}${nextLetter}`,
        details: "",
        selected: false,
        formula: "",
        calculation: "Fixed",
        fixed: false,
      },
    ]);
  };

  // Remove an additional mapping row
  const handleRemove = ({ section, id }) => {
    handleChangeRows(section, (previous) =>
      previous.filter((row) => row.head !== id)
    );

    setErrors((previous) => {
      const updated = { ...previous };

      Object.keys(updated).forEach((key) => {
        if (key.startsWith(`${section}-${id}-`)) {
          delete updated[key];
        }
      });

      return updated;
    });
  };

  // Validate selected variable heads
  const validate = () => {
    const validationErrors = validatePayHeads(
      ["mappingA", "mappingB"],
      rows
    );

    setErrors(validationErrors);

    return Object.keys(validationErrors).length === 0;
  };

  // Save mapping configuration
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
        mappingA: rows.mappingA.map((row) => ({ ...row })),
        mappingB: rows.mappingB.map((row) => ({ ...row })),
      };

      if (onSaved) {
        await onSaved(payload);
      }

      setIsEditing(false);

      setToast({
        message: "Variable Heads saved successfully.",
        type: "success",
      });
    } catch (error) {
      setToast({
        message:
          error?.message || "Unable to save Variable Heads.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setIsEditing(false);
    setErrors({});
    onCancel?.();
  };

  // Generate preview records
  const records = variableHeadRecords(rows);

  return (
    <div className="rps-form-content">
      {isEditing ? (
        <>
          <div className="rps-grid rps-mapping-grid">
            <PayrollHeadTable
              section="mappingA"
              rows={rows.mappingA}
              errors={errors}
              onChange={(head, key, value) =>
                handleUpdate("mappingA", head, key, value)
              }
              onAdd={() => handleAdd("mappingA")}
              onRemove={(row) =>
                handleRemove({
                  section: "mappingA",
                  id: row.head,
                })
              }
            />

            <PayrollHeadTable
              section="mappingB"
              rows={rows.mappingB}
              errors={errors}
              onChange={(head, key, value) =>
                handleUpdate("mappingB", head, key, value)
              }
              onAdd={() => handleAdd("mappingB")}
              onRemove={(row) =>
                handleRemove({
                  section: "mappingB",
                  id: row.head,
                })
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
        </>
      ) : (
        <>
          <div className="rps-actions">
            <FormButton
              type="button"
              onClick={() => setIsEditing(true)}
            >
              Add
            </FormButton>
          </div>

          <PayrollPreview
            columns={["Pay Head", "Category", "Formula"]}
            records={records}
            emptyMessage="No variable heads selected. Choose Add to configure them."
          />
        </>
      )}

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

// Preview table
export function PayrollPreview({
  columns,
  records,
  emptyMessage,
}) {
  if (!records.length) {
    return <p className="rps-note">{emptyMessage}</p>;
  }

  return (
    <div className="rps-preview-scroll">
      <table className="rps-preview-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column}>
                {column}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {records.map(({ id, head, details, extra = [], formula }) => (
            <tr key={id ?? head}>
              <th scope="row">{head}</th>
              <td>{details || "—"}</td>

              {formula !== undefined && (
                <td>{formula || "—"}</td>
              )}

              {extra.map(({ key, value }) => (
                <td key={key}>{value || "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Prepare preview data
export function variableHeadRecords(rows) {
  return [
    ...rows.mappingA
      .filter((row) => row.selected)
      .map((row) => ({ row, category: "Earning" })),

    ...rows.mappingB
      .filter((row) => row.selected)
      .map((row) => ({ row, category: "Deduction" })),
  ].map(({ row, category }) => ({
    id: `${category}:${row.head}`,
    head: row.head,
    details: category,
    formula: row.details || row.formula || "",
  }));
}
