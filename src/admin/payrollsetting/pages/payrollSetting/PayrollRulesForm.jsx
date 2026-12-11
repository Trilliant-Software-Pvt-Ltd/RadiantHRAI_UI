import { useRef, useState } from "react";
import { FiSearch } from "react-icons/fi";
import FormInput from "../../../../common/components/Form/FormInput";
import FormInputSearch from "../../../../common/components/Form/FormInputSearch";
import { createFields, requireFields } from "./FinancialYearForm.jsx";

const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export default function PayrollRulesForm({
  rules,
  change,
  errors = {},
  lookupBankByIfsc,
}) {
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const searchId = useRef(0);

  const fields = createFields({ section: rules, errors, change });

  function handleIfscChange({ target }) {
    // Invalidate an in-flight lookup when the IFSC changes.
    searchId.current += 1;
    setSearching(false);
    setSearchError("");
    change("ifscCode", target.value.toUpperCase());
  }

  async function handleBankSearch() {
    const ifscCode = (rules.ifscCode ?? "").trim().toUpperCase();
    setSearchError("");

    if (!IFSC_PATTERN.test(ifscCode)) {
      setSearchError("Enter a valid 11-character IFSC code.");
      return;
    }

    if (typeof lookupBankByIfsc !== "function") {
      setSearchError("Bank lookup is unavailable. You can enter the details manually.");
      return;
    }

    const requestId = ++searchId.current;
    setSearching(true);

    try {
      // API binding: pass your existing lookup function in as lookupBankByIfsc.
      // It should return { bankName, bankAddress } for the given IFSC code.
      const bank = await lookupBankByIfsc(ifscCode);
      if (requestId !== searchId.current) return;

      if (!bank?.bankName) {
        setSearchError("No bank details found for this IFSC code.");
        return;
      }

      change("bankName", bank.bankName);
      change("bankAddress", bank.bankAddress ?? "");
    } catch (error) {
      if (requestId === searchId.current) {
        setSearchError(error?.message || "Could not look up the IFSC code.");
      }
    } finally {
      if (requestId === searchId.current) {
        setSearching(false);
      }
    }
  }

  return (
    <>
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
        {fields.select("language", "Payslip Language", ["English", "Hindi"])}
      </div>

      <fieldset>
       <span className="hrms-offcanvas-title">Payroll Bank</span>
       <hr />

        <div className="rps-grid">
          <div>
           <FormInputSearch
  name="ifscCode"
  label="IFSC Code"
  placeholder="Enter IFSC Code"
  value={rules.ifscCode ?? ""}
  onChange={handleIfscChange}
  onSearch={handleBankSearch}
  searching={searching}
  searchLabel="Search IFSC"
  searchingLabel="Searching for bank"
  error={searchError || errors.ifscCode}
  maxLength={11}
  autoCapitalize="characters"
  spellCheck={false}
/>
          </div>

          <FormInput
            name="bankName"
            label="Bank Name"
            value={rules.bankName ?? ""}
            onChange={({ target }) => change("bankName", target.value)}
          />

          <FormInput
            name="bankAddress"
            label="Bank Address"
            value={rules.bankAddress ?? ""}
            onChange={({ target }) => change("bankAddress", target.value)}
          />

          <FormInput
            name="accountNumber"
            label="Account Number"
            type="text"
            inputMode="numeric"
            value={rules.accountNumber ?? ""}
            onChange={({ target }) => change("accountNumber", target.value)}
            error={errors.accountNumber}
          />
        </div>
      </fieldset>
    </>
  );
}

export function validatePayrollRules(rules = {}) {
  const errors = {};

  requireFields(errors, rules, {
    paymentMode: "Payment Mode",
    rounding: "Rounding Rule",
    language: "Payslip Language",
  });

  const ifscCode = (rules.ifscCode ?? "").trim().toUpperCase();
  if (ifscCode && !IFSC_PATTERN.test(ifscCode)) {
    errors.ifscCode = "Enter a valid 11-character IFSC code.";
  }

  const accountNumber = (rules.accountNumber ?? "").trim();
  if (accountNumber && !/^\d+$/.test(accountNumber)) {
    errors.accountNumber = "Enter digits only.";
  }

  return errors;
}