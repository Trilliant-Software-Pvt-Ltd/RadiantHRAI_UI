
import { useState, useEffect } from "react";

import {
  updatePayrollHeadRatePartB,
} from "../../services/PayrollSettingApi.js";

import {mapPayrollHeadRatePartBPayload,} from "../../mappers/PolicySettingMappers.js";

import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import { Select } from "./FinancialYearForm.jsx";
import Toast from "../../../../common/components/Popups/Toast.jsx";

// ============================================================
// PART B DEFAULT ROWS
// ============================================================

export const DEFAULT_PART_B_ROWS = [
  {
    head: "DedPayRate_A",
    details: "Bonus",
    fixed: true,
    selected: false,
    calculation: "Fixed",
    formula: "",
  },
  {
    head: "DedPayRate_B",
    details: "Gratuity",
    fixed: true,
    selected: false,
    calculation: "Fixed",
    formula: "",
  },
  {
    head: "DedPayRate_C",
    details: "Income Tax",
    fixed: true,
    selected: false,
    calculation: "Fixed",
    formula: "",
  },
];

// ============================================================
// NORMALIZE / INITIALIZE PART B ROWS
// ============================================================

export function initializePartBRows(existingRows = []) {
  const sourceRows = Array.isArray(existingRows)
    ? existingRows
    : [];

  const defaultRows = DEFAULT_PART_B_ROWS.map((defaultRow) => {
    const existingRow = sourceRows.find(
      (row) =>
        row.head === defaultRow.head ||
        row.details?.trim().toLowerCase() ===
          defaultRow.details.toLowerCase() ||
        row.head?.trim().toLowerCase() ===
          defaultRow.details.toLowerCase()
    );

    return {
      ...defaultRow,
      ...(existingRow || {}),
      head: defaultRow.head,
      details: existingRow?.details || defaultRow.details,
      fixed: true,
      selected: existingRow?.selected ?? false,
      calculation: existingRow?.calculation || "Fixed",
      formula: existingRow?.formula ?? "",
    };
  });

  const usedHeads = new Set(
    defaultRows.map((row) => row.head)
  );

  const dynamicRows = sourceRows.filter((row) => {
    const isDefaultRow =
      row.fixed === true ||
      ["Bonus", "Gratuity", "Income Tax"].includes(
        row.head
      ) ||
      DEFAULT_PART_B_ROWS.some(
        (defaultRow) => defaultRow.head === row.head
      );

    return !isDefaultRow;
  });

  let nextSuffix = 68; // D

  const normalizedDynamicRows = dynamicRows.map((row) => {
    let head = row.head;

    const currentSuffix = String(head || "").match(
      /^DedPayRate_([A-J])$/
    )?.[1];

    if (!currentSuffix || usedHeads.has(head)) {
      while (
        nextSuffix <= 74 &&
        usedHeads.has(`DedPayRate_${String.fromCharCode(nextSuffix)}`)
      ) {
        nextSuffix++;
      }

      if (nextSuffix > 74) {
        return null;
      }

      head = `DedPayRate_${String.fromCharCode(nextSuffix)}`;
      nextSuffix++;
    }

    usedHeads.add(head);

    return {
      ...row,
      head,
      fixed: false,
      details: row.details ?? "",
      selected: row.selected ?? false,
      calculation: row.calculation || "Fixed",
      formula: row.formula ?? "",
    };
  }).filter(Boolean);

  return [...defaultRows, ...normalizedDynamicRows];
}

// ============================================================
// MAIN PART B FORM
// ============================================================

export default function DeductionBenefitForm({
  editor = {},
  groupId,
  onSaved,
  onCancel,
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const rows = editor.rows ?? {};
  const errors = editor.errors ?? {};

  // ============================================================
  // INITIALIZE PART B DEFAULT ROWS
  // ============================================================

  useEffect(() => {
    if (typeof editor.changeRows !== "function") {
      console.error(
        "Part B initialization failed: editor.changeRows is missing."
      );
      return;
    }

    const existingRows = Array.isArray(rows.headsB)
      ? rows.headsB
      : [];

    const initializedRows = initializePartBRows(existingRows);

    if (
      JSON.stringify(existingRows) !==
      JSON.stringify(initializedRows)
    ) {
      editor.changeRows("headsB", () => initializedRows);
    }
  }, [rows.headsB, editor.changeRows]);

  // ============================================================
  // SAVE PART B
  // ============================================================

  async function handleSave() {
    if (saving) return;

    setMessage("");

    if (!groupId || !Number.isFinite(Number(groupId))) {
      setMessageType("error");
      setMessage("Please select a valid Payroll Group.");
      return;
    }

    const sectionRows = Array.isArray(rows.headsB)
      ? rows.headsB
      : [];

    if (sectionRows.length === 0) {
      setMessageType("error");
      setMessage("Part B pay heads are not initialized yet.");
      return;
    }

    // Validate selected rows
    const validationErrors = validatePayHeads(
      ["headsB"],
      rows
    );

    if (Object.keys(validationErrors).length > 0) {
      setMessageType("error");
      setMessage(
        "Please select and complete the required Part B fields."
      );
      return;
    }

    // Check selected rows
    const selectedRows = sectionRows.filter(
      (row) => row.selected === true
    );

    if (selectedRows.length === 0) {
      setMessageType("error");
      setMessage("Please select at least one Part B pay head.");
      return;
    }

    try {
      setSaving(true);

      const payload = mapPayrollHeadRatePartBPayload({
        groupId,
        rows,
      });

      console.log("Part B Group ID:", groupId);
      console.log("All Part B Rows:", sectionRows);
      console.log("Selected Part B Rows:", selectedRows);
      console.log("Payroll Head Part B Payload:", payload);

      const response = await updatePayrollHeadRatePartB(
        groupId,
        payload
      );

      console.log("Payroll Head Part B Response:", response);

      setMessageType("success");

      setMessage(
        response?.Message ||
        response?.message ||
        "Payroll Head Part B updated successfully."
      );

      if (typeof onSaved === "function") {
        await onSaved(response);
      }
    } catch (error) {
      console.error(
        "Payroll Head Part B Update Error:",
        error
      );

      setMessageType("error");

      setMessage(
        error?.response?.data?.Message ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to update Payroll Head Part B."
      );
    } finally {
      setSaving(false);
    }
  }

  // ============================================================
  // UI
  // ============================================================

  return (
    <div className="rps-form-content">

      <PayrollHeadEditor
        section="headsB"
        rows={rows}
        errors={errors}
        changeRows={editor.changeRows}
        addHead={editor.addHead}
        setRemove={editor.setRemove}
      />

      {message && (
        <Toast
          message={message}
          type={messageType}
          onClose={() => setMessage("")}
        />
      )}
      
      <div className="rps-actions hrms-form-section-footer">
        {/* <FormButton
          type="button"
          variant="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </FormButton> */}

        <FormButton
          type="button"
          variant="primary"
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? "Saving..." : "Save Part B"}
        </FormButton>
      </div>
    </div>
  );
}

// ============================================================
// CALCULATION TYPES
// ============================================================

export const CALCULATION_TYPES = [
  "Fixed",
  "Formula",
];

export function calculationType(row = {}) {
  return (
    row.calculation ||
    (row.formula?.trim() ? "Formula" : "Fixed")
  );
}

// ============================================================
// PART B ROW CONFIGURATION
// ============================================================

export const ROW_SECTIONS = {
  headsB: {
    title: "Part B · Deductions & Benefits",
    prefix: "DedPayRate_",
    limit: "J",

    fixed: [
      ["DedPayRate_A", "Bonus"],
      ["DedPayRate_B", "Gratuity"],
      ["DedPayRate_C", "Income Tax"],
    ],
  },

  mappingB: {
    title: "Part B · Variable Deductions",
    prefix: "D_",
    limit: "J",

    fixed: [
      ["D_A", "Medical"],
      ["D_B", "Fine Penalty"],
      ["D_C", "Damages"],
      ["D_D", "TDS"],
      ["D_E", "Loan"],
      ["D_F", "Canteen"],
    ],
  },
};

// ============================================================
// VALIDATION
// ============================================================

export function validatePayHeads(
  sections = [],
  rows = {}
) {
  const validationErrors = {};

  sections.forEach((section) => {
    const sectionRows = Array.isArray(rows[section])
      ? rows[section]
      : [];

    sectionRows.forEach((row) => {
      if (!row.selected) return;

      const field = `${section}-${row.head}`;
      const type = calculationType(row);

      // Dynamic rows require details
      if (!row.fixed && !row.details?.trim()) {
        validationErrors[`${field}-details`] =
          "Enter pay head details.";
      }

      // Calculation type validation
      if (!CALCULATION_TYPES.includes(type)) {
        validationErrors[`${field}-calculation`] =
          "Select Fixed or Formula.";
      }

      // Formula validation
      if (
        type === "Formula" &&
        !row.formula?.trim()
      ) {
        validationErrors[`${field}-formula`] =
          "Enter the formula.";
      }
    });
  });

  return validationErrors;
}

// ============================================================
// PAYROLL HEAD EDITOR
// ============================================================

export function PayrollHeadEditor({
  section,
  rows = {},
  errors = {},
  changeRows = () => {},
  addHead = () => {},
  setRemove = () => {},
}) {
  const sectionRows = Array.isArray(rows[section])
    ? rows[section]
    : [];

  function updateHead(head, key, value) {
    changeRows(section, (previousRows = []) =>
      previousRows.map((row) =>
        row.head === head
          ? {
              ...row,
              [key]: value,
            }
          : row
      )
    );
  }

  function handleRemove(row) {
    if (!row) return;

    setRemove({
      section,
      id: row.head,
      name: row.details || row.head,
    });
  }

  return (
    <PayrollHeadTable
      section={section}
      rows={sectionRows}
      errors={errors}
      onChange={updateHead}
      onAdd={() => addHead(section)}
      onRemove={handleRemove}
    />
  );
}

// ============================================================
// PAYROLL HEAD TABLE
// ============================================================

export function PayrollHeadTable({
  section,
  rows = [],
  onChange = () => {},
  onAdd = () => {},
  onRemove = () => {},
  errors = {},
}) {
  const sectionConfig = ROW_SECTIONS[section];

  if (!sectionConfig) {
    return (
      <div>
        Invalid payroll head section: {section}
      </div>
    );
  }

  const { title, limit } = sectionConfig;

  const mapping =
    section === "mappingA" ||
    section === "mappingB";

  const safeRows = Array.isArray(rows)
    ? rows
    : [];

  const addedRows = safeRows.filter(
    (row) => !row.fixed
  );

  const lastAddedRow = addedRows.at(-1);

  const maximum = limit.charCodeAt(0) - 64;

  return (
    <section
      className="rps-table-card"
      aria-label={title}
    >
      <h3>{title}</h3>

      <div className="rps-table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Select</th>

              {mapping && (
                <th scope="col">Head</th>
              )}

              <th scope="col">Details</th>

              {!mapping && (
                <>
                  <th scope="col">Type</th>
                  <th scope="col">Formula</th>
                </>
              )}
            </tr>
          </thead>

          <tbody>
            {safeRows.map((row) => {
              const fieldName = `${section}-${row.head}`;

              return (
                <tr key={row.head}>
                  {/* CHECKBOX */}
                  <td>
                    <FormCheckbox
                      label={
                        <span className="rps-sr">
                          Select {row.details || row.head}
                        </span>
                      }
                      name={`${fieldName}-selected`}
                      checked={Boolean(row.selected)}
                      onChange={(event) =>
                        onChange(
                          row.head,
                          "selected",
                          event.target.checked
                        )
                      }
                    />
                  </td>

                  {/* HEAD NAME */}
                  {mapping && (
                    <th scope="row">
                      {row.head}
                    </th>
                  )}

                  {/* DETAILS */}
                  <td>
                    {mapping || !row.fixed ? (
                      <FormInput
                        label={
                          <span className="rps-sr">
                            Details for {row.head}
                          </span>
                        }
                        name={`${fieldName}-details`}
                        value={row.details ?? ""}
                        error={
                          errors[`${fieldName}-details`]
                        }
                        onChange={(event) =>
                          onChange(
                            row.head,
                            "details",
                            event.target.value
                          )
                        }
                      />
                    ) : (
                      row.details || row.head
                    )}
                  </td>

                  {/* CALCULATION TYPE AND FORMULA */}
                  {!mapping && (
                    <>
                      <td>
                        <Select
                          label={
                            <span className="rps-sr">
                              Type for {row.head}
                            </span>
                          }
                          name={`${fieldName}-calculation`}
                          options={CALCULATION_TYPES}
                          value={calculationType(row)}
                          error={
                            errors[
                              `${fieldName}-calculation`
                            ]
                          }
                          onChange={(event) =>
                            onChange(
                              row.head,
                              "calculation",
                              event.target.value
                            )
                          }
                        />
                      </td>

                      <td>
                        <FormInput
                          label={
                            <span className="rps-sr">
                              Formula for {row.head}
                            </span>
                          }
                          name={`${fieldName}-formula`}
                          value={row.formula ?? ""}
                          error={
                            errors[
                              `${fieldName}-formula`
                            ]
                          }
                          onChange={(event) =>
                            onChange(
                              row.head,
                              "formula",
                              event.target.value
                            )
                          }
                        />
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* TABLE FOOTER */}
      <div className="rps-table-footer">
        <span>
          {addedRows.length} of {maximum} additional rows · A–{limit}
        </span>

        <div className="rps-actions">
          <FormButton
            type="button"
            variant="secondary"
            disabled={addedRows.length >= maximum}
            onClick={onAdd}
          >
            Add Row
          </FormButton>

          <FormButton
            type="button"
            variant="secondary"
            disabled={!lastAddedRow}
            onClick={() => onRemove(lastAddedRow)}
          >
            Remove Row
          </FormButton>
        </div>
      </div>
    </section>
  );
}
