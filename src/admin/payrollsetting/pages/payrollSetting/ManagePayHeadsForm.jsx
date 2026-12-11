import { useState } from "react";
import { updatePayrollHeadRatePartA } from "../../services/PayrollSettingApi.js";
import { mapPayrollHeadRatePartAPayload } from "../../mappers/PolicySettingMappers.js";
import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import { Select } from "./FinancialYearForm.jsx";
import Toast from "../../../../common/components/Popups/Toast.jsx";
import useAuthStore from "../../../../auth/store/authStore";

// ============================================================
// MAIN MANAGE PAY HEADS FORM
// ============================================================

export default function ManagePayHeadsForm({
  headPart = "headsA",
  setHeadPart = () => {},
  editor = {},
  earningsOnly = false,
  groupId,
  groupName,
  onSaved,
}) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  const employeeName = useAuthStore((state) => state.employeeName);
  const sourceID = useAuthStore((state) => state.sourceID);

  const rows = editor.rows ?? {};
  const errors = editor.errors ?? {};

  async function handleSave() {
    if (saving) return;

    setMessage("");

    if (!groupId) {
      setMessageType("error");
      setMessage("Please select a Payroll Group.");
      return;
    }

    const validationErrors = validatePayHeads(["headsA"], rows);

    if (Object.keys(validationErrors).length > 0) {
      setMessageType("error");
      setMessage("Please select and complete the required pay-head fields.");
      return;
    }

    const hasSelectedHead = (rows.headsA ?? []).some((row) => row.selected);

    if (!hasSelectedHead) {
      setMessageType("error");
      setMessage("Please select at least one Part A pay head.");
      return;
    }

    try {
      setSaving(true);

      const payload = mapPayrollHeadRatePartAPayload({
        groupId,
        rows,
      });

      console.log("Payroll Head Part A Payload:", payload);

      const response = await updatePayrollHeadRatePartA(groupId, payload);

      console.log("Payroll Head Part A Response:", response);

      setMessageType("success");
      setMessage(
        response?.Message ||
          response?.message ||
          "Payroll Head Part A updated successfully.",
      );

      if (typeof onSaved === "function") {
        await onSaved(response);
      }
    } catch (error) {
      console.error("Payroll Head Part A Update Error:", error);

      setMessageType("error");
      setMessage(
        error?.response?.data?.Message ||
          error?.response?.data?.message ||
          error?.message ||
          "Unable to update Payroll Head Part A.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rps-pay-head-form">
      {earningsOnly ? (
        <PayrollHeadEditor section="headsA" {...editor} />
      ) : (
        <>
          <div className="rps-segment" role="group" aria-label="Pay head parts">
            <button
              type="button"
              aria-pressed={headPart === "headsA"}
              onClick={() => setHeadPart("headsA")}
            >
              Part A
            </button>

            <button
              type="button"
              aria-pressed={headPart === "headsB"}
              onClick={() => setHeadPart("headsB")}
            >
              Part B
            </button>
          </div>

          <PayrollHeadEditor section={headPart} {...editor} />
        </>
      )}

      {message && (
        <Toast
          message={message}
          type={messageType}
          onClose={() => setMessage("")}
        />
      )}

      <div className="rps-actions">
        <FormButton
          type="button"
          variant="primary"
          disabled={saving}
          onClick={handleSave}
        >
          {saving ? "Saving..." : "Save Pay Heads"}
        </FormButton>
      </div>
    </div>
  );
}

// ============================================================
// CALCULATION TYPES
// ============================================================

export const CALCULATION_TYPES = ["Fixed", "Formula"];

export function calculationType(row = {}) {
  return row.calculation || (row.formula?.trim() ? "Formula" : "Fixed");
}

// ============================================================
// ROW SECTION CONFIGURATION
// ============================================================

export const ROW_SECTIONS = {
  headsA: {
    title: "Part A · Earnings",
    prefix: "ErnPayRate_",
    limit: "T",
    fixed: [
      ["ErnPayRate_Basic", "Basic"],
      ["ErnPayRate_DA", "DA"],
      ["ErnPayRate_HRA", "HRA"],
    ],
  },

  headsB: {
    title: "Part B · Deductions & Benefits",
    prefix: "DedPayRate_",
    limit: "G",
    fixed: [
      ["Bonus", "Bonus"],
      ["Gratuity", "Gratuity"],
      ["Income Tax", "Income Tax"],
    ],
  },

  mappingA: {
    title: "Part A · Variable Earnings",
    prefix: "M_",
    limit: "J",
    fixed: ["Leave Encashment", "Incentive", "Arrears"].map((head) => [
      head,
      "",
    ]),
  },

  mappingB: {
    title: "Part B · Variable Deductions",
    prefix: "D_",
    limit: "J",
    fixed: ["Medical", "Fine Penalty", "Damages", "TDS", "Loan", "Canteen"].map(
      (head) => [head, ""],
    ),
  },
};

// ============================================================
// VALIDATION
// ============================================================

export function validatePayHeads(sections = [], rows = {}) {
  const validationErrors = {};

  sections.forEach((section) => {
    (rows[section] ?? []).forEach((row) => {
      if (!row.selected) return;

      const field = `${section}-${row.head}`;
      const type = calculationType(row);

      if (!row.fixed && !row.details?.trim()) {
        validationErrors[`${field}-details`] = "Enter pay head details.";
      }

      if (!CALCULATION_TYPES.includes(type)) {
        validationErrors[`${field}-calculation`] = "Select Fixed or Formula.";
      }

      if (type === "Formula" && !row.formula?.trim()) {
        validationErrors[`${field}-formula`] = "Enter the formula.";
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
  const sectionRows = Array.isArray(rows[section]) ? rows[section] : [];

  function updateHead(head, key, value) {
    changeRows(section, (previousRows = []) =>
      previousRows.map((row) =>
        row.head === head ? { ...row, [key]: value } : row,
      ),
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

// =============================================================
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
    return <div>Invalid payroll head section: {section}</div>;
  }

  const { title, limit } = sectionConfig;

  const mapping = section === "mappingA" || section === "mappingB";

  const safeRows = Array.isArray(rows) ? rows : [];

  const addedRows = safeRows.filter((row) => !row.fixed);
  const lastAddedRow = addedRows.at(-1);
  const maximum = limit.charCodeAt(0) - 64;

  return (
    <section className="rps-table-card" aria-label={title}>
      <h3>{title}</h3>

      <div className="rps-table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Select</th>

              {mapping && <th scope="col">Head</th>}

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
                        onChange(row.head, "selected", event.target.checked)
                      }
                    />
                  </td>

                  {mapping && <th scope="row">{row.head}</th>}

                  <td>
                    {mapping || !row.fixed ? (
                      <FormInput
                        label={
                          <span className="rps-sr">Details for {row.head}</span>
                        }
                        name={`${fieldName}-details`}
                        value={row.details ?? ""}
                        error={errors[`${fieldName}-details`]}
                        onChange={(event) =>
                          onChange(row.head, "details", event.target.value)
                        }
                      />
                    ) : (
                      row.details || row.head
                    )}
                  </td>

                  {!mapping && (
                    <>
                      <td>
                        <Select
                          label={
                            <span className="rps-sr">Type for {row.head}</span>
                          }
                          name={`${fieldName}-calculation`}
                          options={CALCULATION_TYPES}
                          value={calculationType(row)}
                          error={errors[`${fieldName}-calculation`]}
                          onChange={(event) =>
                            onChange(
                              row.head,
                              "calculation",
                              event.target.value,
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
                          error={errors[`${fieldName}-formula`]}
                          onChange={(event) =>
                            onChange(row.head, "formula", event.target.value)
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
