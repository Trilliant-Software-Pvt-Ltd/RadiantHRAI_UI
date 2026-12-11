
import { useState } from "react";

import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";
import FormDate from "../../../../common/components/Form/FormDate";
import FormButton from "../../../../common/components/Form/FormButton";
import Toast from "../../../../common/components/Popups/Toast";

const initialTax = {
  regime: "New Regime",
  assessmentYear: "",
};

const initialTaxTables = {
  slabs: [],
  rules: [],
};

const slabInputs = [
  { key: "from", label: "From (₹)", type: "number" },
  { key: "to", label: "To (₹), optional", type: "number" },
  { key: "rate", label: "Rate (%)", type: "number" },
];

const ruleInputs = [
  { key: "name", label: "Rule Name", type: "text" },
  { key: "description", label: "Description", type: "text" },
  { key: "effectiveFrom", label: "Effective From", type: "date" },
];

const sectionOptions = [
  { label: "Tax Configuration", value: "tax" },
  { label: "Tax Slabs", value: "slabs" },
  { label: "Configure Rules", value: "statutory" },
];

export default function TaxConfigurationForm({
  initialValues,
  onSaved,
  onCancel,
}) {
  const [panel, setPanel] = useState("tax");

  const [tax, setTax] = useState({
    ...initialTax,
    ...(initialValues?.tax || {}),
  });

  const [taxTables, setTaxTables] = useState({
    ...initialTaxTables,
    ...(initialValues?.taxTables || {}),
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const currentKey = taxKey(tax);

  const currentTable = taxTables[currentKey] || initialTaxTables;

  // Update tax configuration fields
  const handleTaxChange = (field, value) => {
    setTax((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: "",
    }));
  };

  // Update rows in the current tax table
  const handleRowsChange = (kind, updater) => {
    setTaxTables((previous) => {
      const table = previous[currentKey] || initialTaxTables;

      return {
        ...previous,
        [currentKey]: {
          ...table,
          [kind]:
            typeof updater === "function"
              ? updater(table[kind])
              : updater,
        },
      };
    });
  };

  // Add a new slab or statutory rule
  const handleAddRow = (kind) => {
    const inputs = kind === "slabs" ? slabInputs : ruleInputs;

    const newRow = Object.fromEntries(
      inputs.map((input) => [input.key, ""])
    );

    handleRowsChange(kind, (previous) => {
      const nextId =
        previous.reduce(
          (max, row) => Math.max(max, Number(row.id) || 0),
          0
        ) + 1;

      return [...previous, { ...newRow, id: nextId }];
    });
  };

  // Remove a row
  const handleRemoveRow = (kind, id) => {
    handleRowsChange(kind, (previous) =>
      previous.filter((row) => row.id !== id)
    );

    setErrors((previous) => {
      const updated = { ...previous };

      Object.keys(updated).forEach((key) => {
        if (key.startsWith(`${kind}-${id}-`)) {
          delete updated[key];
        }
      });

      return updated;
    });
  };

  // Update a row field
  const handleRowChange = (kind, id, field, value) => {
    handleRowsChange(kind, (previous) =>
      previous.map((row) =>
        row.id === id
          ? { ...row, [field]: value }
          : row
      )
    );

    setErrors((previous) => ({
      ...previous,
      [`${kind}-${id}-${field}`]: "",
    }));
  };

  // Validate tax configuration
  const validateTax = () => {
    const validationErrors = {};

    if (!tax.regime) {
      validationErrors.regime = "Select Tax Regime.";
    }

    if (!tax.assessmentYear?.trim()) {
      validationErrors.assessmentYear =
        "Enter Assessment Year.";
    }

    return validationErrors;
  };

  // Validate tax slabs
  const validateSlabs = () => {
    const validationErrors = {};

    currentTable.slabs.forEach(({ id, from, to, rate }) => {
      const fromValue = Number(from);
      const toValue = Number(to);
      const rateValue = Number(rate);

      if (
        String(from).trim() === "" ||
        !Number.isFinite(fromValue) ||
        fromValue < 0
      ) {
        validationErrors[`slabs-${id}-from`] =
          "Enter an amount of zero or more.";
      }

      if (
        to !== "" &&
        (
          !Number.isFinite(toValue) ||
          toValue < 0 ||
          (String(from).trim() !== "" && toValue < fromValue)
        )
      ) {
        validationErrors[`slabs-${id}-to`] =
          "Enter an amount at least as large as From.";
      }

      if (
        String(rate).trim() === "" ||
        !Number.isFinite(rateValue) ||
        rateValue < 0 ||
        rateValue > 100
      ) {
        validationErrors[`slabs-${id}-rate`] =
          "Enter a rate from 0 to 100.";
      }
    });

    return validationErrors;
  };

  // Validate statutory rules
  const validateRules = () => {
    const validationErrors = {};

    currentTable.rules.forEach((rule) => {
      if (!rule.name?.trim()) {
        validationErrors[`rules-${rule.id}-name`] =
          "Enter a rule name.";
      }

      if (!rule.effectiveFrom?.trim()) {
        validationErrors[`rules-${rule.id}-effectiveFrom`] =
          "Select Effective From date.";
      }
    });

    return validationErrors;
  };

  // Validate all sections before saving
  const validate = () => {
    const validationErrors = {
      ...validateTax(),
      ...validateSlabs(),
      ...validateRules(),
    };

    setErrors(validationErrors);

    return Object.keys(validationErrors).length === 0;
  };

  // Save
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
        tax: { ...tax },
        taxTables: {
          [currentKey]: {
            slabs: currentTable.slabs.map((row) => ({ ...row })),
            rules: currentTable.rules.map((row) => ({ ...row })),
          },
        },
      };

      if (onSaved) {
        await onSaved(payload);
      }

      setToast({
        message: "Tax Configuration saved successfully.",
        type: "success",
      });
    } catch (error) {
      setToast({
        message:
          error?.message || "Unable to save Tax Configuration.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  // Cancel
  const handleCancel = () => {
    setPanel("tax");

    setTax({
      ...initialTax,
      ...(initialValues?.tax || {}),
    });

    setTaxTables({
      ...initialTaxTables,
      ...(initialValues?.taxTables || {}),
    });

    setErrors({});
    onCancel?.();
  };

  return (
    <div className="rps-form-content">
      {/* Section Navigation */}
      <div className="rps-segment" role="group" aria-label="Tax sections">
        {sectionOptions.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={panel === item.value}
            onClick={() => setPanel(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tax Configuration */}
      {panel === "tax" && (
        <div className="rps-grid">
          <FormSelect
            label="Tax Regime"
            name="regime"
            value={tax.regime}
            options={["Old Regime", "New Regime"].map((item) => ({
              label: item,
              value: item,
            }))}
            error={errors.regime}
            onChange={(event) =>
              handleTaxChange("regime", event.target.value)
            }
          />

          <FormInput
            label="Assessment Year"
            name="assessmentYear"
            value={tax.assessmentYear}
            error={errors.assessmentYear}
            placeholder="e.g. 2026-2027"
            onChange={(event) =>
              handleTaxChange("assessmentYear", event.target.value)
            }
          />
        </div>
      )}

      {/* Tax Slabs */}
      {panel === "slabs" && (
        <>
          <TaxFields
            tax={tax}
            errors={errors}
            onChange={handleTaxChange}
          />

          {currentTable.slabs.length === 0 && (
            <p className="rps-note">
              No tax slabs added yet.
            </p>
          )}

          {currentTable.slabs.map((row, index) => (
            <div className="rps-edit-row" key={row.id}>
              <h4>Tax Slab {index + 1}</h4>

              <div className="rps-grid">
                {slabInputs.map((input) => (
                  <FormInput
                    key={input.key}
                    label={input.label}
                    name={`slabs-${row.id}-${input.key}`}
                    type={input.type}
                    step="any"
                    value={row[input.key]}
                    error={errors[`slabs-${row.id}-${input.key}`]}
                    onChange={(event) =>
                      handleRowChange(
                        "slabs",
                        row.id,
                        input.key,
                        event.target.value
                      )
                    }
                  />
                ))}
              </div>

              <button
                className="rps-remove"
                type="button"
                onClick={() => handleRemoveRow("slabs", row.id)}
              >
                Remove Slab
              </button>
            </div>
          ))}

          <FormButton
            type="button"
            variant="secondary"
            onClick={() => handleAddRow("slabs")}
          >
            + Add Slab
          </FormButton>
        </>
      )}

      {/* Statutory Rules */}
      {panel === "statutory" && (
        <>
          <TaxFields
            tax={tax}
            errors={errors}
            onChange={handleTaxChange}
          />

          {currentTable.rules.length === 0 && (
            <p className="rps-note">
              No rules added yet.
            </p>
          )}

          {currentTable.rules.map((row, index) => (
            <div className="rps-edit-row" key={row.id}>
              <h4>Rule {index + 1}</h4>

              <div className="rps-grid">
                {ruleInputs.map((input) => {
                  if (input.type === "date") {
                    return (
                      <FormDate
                        key={input.key}
                        label={input.label}
                        name={`rules-${row.id}-${input.key}`}
                        value={row[input.key]}
                        error={errors[`rules-${row.id}-${input.key}`]}
                        onChange={(event) =>
                          handleRowChange(
                            "rules",
                            row.id,
                            input.key,
                            event.target.value
                          )
                        }
                      />
                    );
                  }

                  return (
                    <FormInput
                      key={input.key}
                      label={input.label}
                      name={`rules-${row.id}-${input.key}`}
                      type={input.type}
                      value={row[input.key]}
                      error={errors[`rules-${row.id}-${input.key}`]}
                      onChange={(event) =>
                        handleRowChange(
                          "rules",
                          row.id,
                          input.key,
                          event.target.value
                        )
                      }
                    />
                  );
                })}
              </div>

              <button
                className="rps-remove"
                type="button"
                onClick={() => handleRemoveRow("rules", row.id)}
              >
                Remove Rule
              </button>
            </div>
          ))}

          <FormButton
            type="button"
            variant="secondary"
            onClick={() => handleAddRow("rules")}
          >
            + Add Rule
          </FormButton>
        </>
      )}

      {/* Save and Cancel */}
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

// Tax fields reused inside the form
function TaxFields({ tax, errors, onChange }) {
  return (
    <div className="rps-grid">
      <FormSelect
        label="Tax Regime"
        name="regime"
        value={tax.regime}
        options={["Old Regime", "New Regime"].map((item) => ({
          label: item,
          value: item,
        }))}
        error={errors.regime}
        onChange={(event) =>
          onChange("regime", event.target.value)
        }
      />

      <FormInput
        label="Assessment Year"
        name="assessmentYear"
        value={tax.assessmentYear}
        error={errors.assessmentYear}
        placeholder="e.g. 2026-2027"
        onChange={(event) =>
          onChange("assessmentYear", event.target.value)
        }
      />
    </div>
  );
}

// Create a unique key for each tax regime and assessment year
export const taxKey = ({ regime, assessmentYear }) =>
  JSON.stringify([regime, assessmentYear]);

export const blankTaxTable = {
  slabs: [],
  rules: [],
};

// Export validation helper
export function validateTaxConfiguration(panel, draft) {
  const errors = {};

  if (["tax", "slabs", "statutory"].includes(panel)) {
    if (!draft?.tax?.regime) {
      errors.regime = "Select Tax Regime.";
    }

    if (!draft?.tax?.assessmentYear?.trim()) {
      errors.assessmentYear = "Enter Assessment Year.";
    }
  }

  const table =
    draft?.taxTables?.[taxKey(draft.tax)] || blankTaxTable;

  if (panel === "slabs") {
    table.slabs.forEach(({ id, from, to, rate }) => {
      if (
        String(from).trim() === "" ||
        !Number.isFinite(Number(from)) ||
        Number(from) < 0
      ) {
        errors[`slabs-${id}-from`] =
          "Enter an amount of zero or more.";
      }

      if (
        to !== "" &&
        (
          !Number.isFinite(Number(to)) ||
          Number(to) < Number(from)
        )
      ) {
        errors[`slabs-${id}-to`] =
          "Enter an amount at least as large as From.";
      }

      if (
        String(rate).trim() === "" ||
        !Number.isFinite(Number(rate)) ||
        Number(rate) < 0 ||
        Number(rate) > 100
      ) {
        errors[`slabs-${id}-rate`] =
          "Enter a rate from 0 to 100.";
      }
    });
  }

  if (panel === "statutory") {
    table.rules.forEach((rule) => {
      if (!rule.name?.trim()) {
        errors[`rules-${rule.id}-name`] = "Enter a rule name.";
      }

      if (!rule.effectiveFrom?.trim()) {
        errors[`rules-${rule.id}-effectiveFrom`] =
          "Select Effective From date.";
      }
    });
  }

  return errors;
}
