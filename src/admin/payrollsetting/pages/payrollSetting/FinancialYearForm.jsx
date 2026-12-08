import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";

export default function FinancialYearForm({ financial, change, errors }) {
  const fields = createFields({
    section: financial,
    errors,
    change,
  });
  return (
    <div className="rps-grid">
      {fields.select("basis", "Year Basis", ["Apr–Mar", "Jan–Dec"])}
      {fields.date("from", "From Date")}
      {fields.date("to", "To Date")}
      {fields.input("taxYear", "Tax Year")}
      {fields.input("assessmentYear", "Assessment Year")}
    </div>
  );
}

function Select({ options, ...props }) {
  return (
    <FormSelect
      {...props}
      options={options.map((value) => ({ value, label: value }))}
    />
  );
}


export function createFields({ section, change, errors = {} }) {
  const handleChange = ({ target }) => change(target.name, target.value);
  const field = (key, label) => ({
    label,
    name: key,
    value: section[key] ?? "",
    error: errors[key],
    onChange: handleChange,
  });

  return {
    select: (key, label, options) => (
      <Select {...field(key, label)} options={options} required />
    ),
    input: (key, label, type = "text") => (
      <FormInput {...field(key, label)} type={type} required />
    ),
    date: (key, label) => <FormDate {...field(key, label)} required />,
  };
}


export { Select };

export function requireFields(errors, values, labels) {
  for (const [key, label] of Object.entries(labels)) {
    if (!String(values[key] ?? "").trim())
      errors[key] = `${label} is required.`;
  }
}

export function validateDates(errors, { from, to }) {
  requireFields(errors, { from, to }, { from: "From Date", to: "To Date" });
  if (from && to && from > to)
    errors.to = "To Date must be on or after From Date.";
}

export function validateFinancialYear(financial) {
  const errors = {};
  requireFields(errors, financial, {
    basis: "Year Basis",
    taxYear: "Tax Year",
    assessmentYear: "Assessment Year",
  });
  validateDates(errors, financial);
  return errors;
}
