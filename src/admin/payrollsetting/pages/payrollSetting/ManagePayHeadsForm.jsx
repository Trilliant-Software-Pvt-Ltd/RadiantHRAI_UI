import FormCheckbox from "../../../../common/components/Form/FormCheckbox";
import FormInput from "../../../../common/components/Form/FormInput";
import FormButton from "../../../../common/components/Form/FormButton";
import { Select } from "./FinancialYearForm.jsx";

export default function ManagePayHeadsForm({ headPart, setHeadPart, editor, earningsOnly }) {
  if (earningsOnly) return <PayrollHeadEditor section="headsA" {...editor} />;

  return (
    <>
      <div
        className="rps-segment"
        role="group"
        aria-label="Pay head parts"
      >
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
  );
}

export function PayrollHeadTable({ section, rows, onChange, onAdd, onRemove, errors }) {
  const { title, limit } = ROW_SECTIONS[section];
  const mapping = section === "mappingA" || section === "mappingB";
  const addedRows = rows.filter((row) => !row.fixed);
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
            {rows.map((row) => {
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
                        value={row.details}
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

export const CALCULATION_TYPES = ["Fixed", "Formula"];

export function calculationType(row) {
  return row.calculation ?? (row.formula?.trim() ? "Formula" : "Fixed");
}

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

export function validatePayHeads(sections, rows) {
  const errors = {};
  for (const section of sections) {
    for (const row of rows[section]) {
      if (!row.selected) continue;
      const field = `${section}-${row.head}`;
      if (!row.fixed && !row.details?.trim())
        errors[`${field}-details`] = "Enter pay head details.";
      if (!CALCULATION_TYPES.includes(calculationType(row))) {
        errors[`${field}-calculation`] = "Select Fixed or Formula.";
      }
      if (calculationType(row) === "Formula" && !row.formula?.trim()) {
        errors[`${field}-formula`] = "Enter the formula.";
      }
    }
  }
  return errors;
}

export function PayrollHeadEditor({ section, rows, errors, changeRows, addHead, setRemove }) {
  function updateHead(head, key, value) {
    changeRows(section, (rows) =>
      rows.map((row) => (row.head === head ? { ...row, [key]: value } : row)),
    );
  }

  return (
    <PayrollHeadTable
      errors={errors}
      section={section}
      rows={rows[section]}
      onChange={updateHead}
      onAdd={() => addHead(section)}
      onRemove={(row) => setRemove({ section, id: row.head, name: row.head })}
    />
  );
}
