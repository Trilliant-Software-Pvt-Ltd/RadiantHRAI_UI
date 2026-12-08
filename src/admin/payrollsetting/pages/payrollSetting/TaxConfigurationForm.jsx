import FormButton from "../../../../common/components/Form/FormButton";
import FormInput from "../../../../common/components/Form/FormInput";
import { createFields } from "./FinancialYearForm.jsx";
import FormDate from "../../../../common/components/Form/FormDate";
import { requireFields } from "./FinancialYearForm.jsx";

const slabInputs = [
  ["from", "From (₹)", "number"],
  ["to", "To (₹), optional", "number"],
  ["rate", "Rate (%)", "number"],
];
const ruleInputs = [
  ["name", "Rule Name", "text"],
  ["description", "Description", "text"],
  ["effectiveFrom", "Effective From", "date"],
];

export default function TaxConfigurationForm({
  panel,
  draft,
  errors,
  change,
  showTaxChild,
  changeTaxRows,
  setRemove,
}) {
  if (panel !== "tax") {
    const isSlab = panel === "slabs";
    return (
      <TaxTableEditor
        draft={draft}
        errors={errors}
        change={change}
        changeTaxRows={changeTaxRows}
        setRemove={setRemove}
        kind={isSlab ? "slabs" : "rules"}
        inputs={isSlab ? slabInputs : ruleInputs}
      />
    );
  }

  return (
    <>
      <TaxFields tax={draft.tax} errors={errors} change={change} />
      <div className="rps-actions">
        <FormButton
          type="button"
          variant="secondary"
          onClick={() => showTaxChild("slabs")}
        >
          Tax Slab Form
        </FormButton>
        <FormButton
          type="button"
          variant="secondary"
          onClick={() => showTaxChild("statutory")}
        >
          Configure Rules
        </FormButton>
      </div>
    </>
  );
}

function TaxFields({ tax, errors, change }) {
  const fields = createFields({
    section: tax,
    errors,
    change,
  });
  return (
    <div className="rps-grid">
      {fields.select("regime", "Tax Regime", ["Old Regime", "New Regime"])}
      <FormInput
        label="Assessment Year"
        name="assessmentYear"
        required
        error={errors.assessmentYear}
        value={tax.assessmentYear}
        onChange={(event) =>
          change("assessmentYear", event.target.value)
        }
      />
    </div>
  );
}

function TaxTableEditor({ draft, errors, change, changeTaxRows, setRemove, kind, inputs }) {
  const isSlab = kind === "slabs";
  const rows = (draft.taxTables[taxKey(draft.tax)] ?? blankTaxTable)[kind];

  return (
    <>
      <TaxFields tax={draft.tax} errors={errors} change={change} />
      {rows.length === 0 && (
        <p className="rps-note">
          {isSlab ? "No tax slabs added yet." : "No rules added yet."}
        </p>
      )}
      {rows.map((row, index) => (
        <div className="rps-edit-row" key={row.id}>
          <div className="rps-grid">
            {inputs.map(([key, label, type]) => {
              const Input = type === "date" ? FormDate : FormInput;
              return (
                <Input
                  key={key}
                  label={label}
                  name={`${row.id}-${key}`}
                  type={type}
                  value={row[key]}
                  required={isSlab ? key !== "to" : key === "name"}
                  error={errors[`${kind}-${row.id}-${key}`]}
                  step={type === "number" ? "any" : undefined}
                  onChange={(event) =>
                    changeTaxRows(kind, (previous) =>
                      previous.map((entry) =>
                        entry.id === row.id
                          ? { ...entry, [key]: event.target.value }
                          : entry,
                      ),
                    )
                  }
                />
              );
            })}
          </div>
          <button
            className="rps-remove"
            type="button"
            onClick={() =>
              setRemove({
                section: kind,
                id: row.id,
                name: `${isSlab ? "Slab" : "Rule"} ${index + 1}`,
              })
            }
          >
            Remove {isSlab ? "Slab" : "Rule"}
          </button>
        </div>
      ))}
      <FormButton
        type="button"
        variant="secondary"
        onClick={() => {
          const row = Object.fromEntries(
            inputs.map(([key]) => [key, ""]),
          );
          changeTaxRows(kind, (previous) => {
            const id =
              previous.reduce(
                (max, entry) => Math.max(max, entry.id),
                0,
              ) + 1;
            return [...previous, { ...row, id }];
          });
        }}
      >
        + Add {isSlab ? "Slab" : "Rule"}
      </FormButton>
    </>
  );
}

export const taxKey = ({ regime, assessmentYear }) =>
  JSON.stringify([regime, assessmentYear]);
export const blankTaxTable = { slabs: [], rules: [] };

export function validateTaxConfiguration(panel, draft) {
  const errors = {};
  if (["tax", "slabs", "statutory"].includes(panel)) {
    requireFields(errors, draft.tax, {
      regime: "Tax Regime",
      assessmentYear: "Assessment Year",
    });
  }

  const table = draft.taxTables[taxKey(draft.tax)] ?? blankTaxTable;
  if (panel === "slabs") {
    for (const { id, from, to, rate } of table.slabs) {
      if (
        !String(from).trim() ||
        !Number.isFinite(Number(from)) ||
        Number(from) < 0
      ) {
        errors[`slabs-${id}-from`] = "Enter an amount of zero or more.";
      }
      if (
        to !== "" &&
        (!Number.isFinite(Number(to)) || Number(to) < Number(from))
      ) {
        errors[`slabs-${id}-to`] = "Enter an amount at least as large as From.";
      }
      if (
        !String(rate).trim() ||
        !Number.isFinite(Number(rate)) ||
        Number(rate) < 0 ||
        Number(rate) > 100
      ) {
        errors[`slabs-${id}-rate`] = "Enter a rate from 0 to 100.";
      }
    }
  }
  if (panel === "statutory") {
    for (const rule of table.rules) {
      if (!rule.name.trim())
        errors[`rules-${rule.id}-name`] = "Enter a rule name.";
    }
  }
  return errors;
}
