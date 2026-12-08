import { createFields, requireFields } from "./FinancialYearForm.jsx";

export default function PayrollRulesForm({ rules, change, errors }) {
  const fields = createFields({
    section: rules,
    errors,
    change,
  });
  return (
    <div className="rps-grid">
      {fields.select("paymentMode", "Payment Mode", [
        "Bank Transfer",
        "Cheque",
        "Cash",
      ])}
      {fields.select("rounding", "Rounding Rule", [
        "2 Decimal Places",
        "Nearest Rupee",
      ])}
      {fields.select("language", "Payslip Language", [
        "English",
        "Hindi",
      ])}
    </div>
  );
}

export function validatePayrollRules(rules) {
  const errors = {};
  requireFields(errors, rules, {
    paymentMode: "Payment Mode",
    rounding: "Rounding Rule",
    language: "Payslip Language",
  });
  return errors;
}
