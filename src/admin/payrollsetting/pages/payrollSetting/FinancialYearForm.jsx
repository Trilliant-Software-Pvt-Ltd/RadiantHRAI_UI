import FormDate from "../../../../common/components/Form/FormDate";
import FormInput from "../../../../common/components/Form/FormInput";
import FormSelect from "../../../../common/components/Form/FormSelect";

const threeColumnRow = { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" };

export default function FinancialYearForm({ financial, change, errors }) {
  const fields = createFields({
    section: financial,
    errors,
    change,
  });
  return (
    <>
      <div className="rps-grid" style={threeColumnRow}>
        {fields.select("basis", "Financial Year", ["Apr–Mar", "Jan–Dec"])}
        {fields.date("from", "Financial From Date")}
        {fields.date("to", "Financial To Date")}
      </div>

      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("taxYear", "Tax Year")}
        {fields.date("taxFrom", "Tax From Date")}
        {fields.date("taxTo", "Tax To Date")}
      </div>

      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("assessmentYear", "Tax Assessment Year")}
      </div>

      <div className="rps-grid" style={threeColumnRow}>
        {fields.input("payrollYear", "Payroll Year")}
        {fields.date("payrollFrom", "Payroll From Date")}
        {fields.date("payrollTo", "Payroll To Date")}
      </div>
    </>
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
    basis: "Financial Year",
    taxYear: "Tax Year",
    assessmentYear: "Tax Assessment Year",
    payrollYear: "Payroll Year",
  });

  const dateRanges = [
    ["from", "to", "Financial"],
    ["taxFrom", "taxTo", "Tax"],
    ["payrollFrom", "payrollTo", "Payroll"],
  ];
  for (const [fromKey, toKey, label] of dateRanges) {
    requireFields(errors, financial, {
      [fromKey]: `${label} From Date`,
      [toKey]: `${label} To Date`,
    });
    const from = financial[fromKey];
    const to = financial[toKey];
    if (from && to && from > to) {
      errors[toKey] = `${label} To Date must be on or after ${label} From Date.`;
    }
  }

  return errors;
}
