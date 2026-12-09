import FormToggleSwitch from "../../../../common/components/FormToggleSwitch/FormToggleSwitch";
import {
  createFields,
  requireFields,
  validateDates,
} from "./FinancialYearForm.jsx";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default function PayrollCycleForm({ cycle, change, errors }) {
  const fields = createFields({ section: cycle, change, errors });

  const days = Array.from(
    { length: 31 },
    (_, index) => String(index + 1)
  );

  return (
    <>
      {/* Payment Day and Payroll Frequency */}
      <div
        className="rps-grid"
        style={{
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
        }}
      >
        {fields.select("paymentDay", "Payment Day", days)}

        {fields.select("frequency", "Payroll Frequency", [
          "Monthly",
          "Weekly",
          "Fixed",
          "Twice Monthly",
        ])}
      </div>

      {/* Monthly */}
      {cycle.frequency === "Monthly" && (
        <>
          {fields.select("monthlyType", "Cycle Type", [
            "Calendar Month",
            "Fixed Period",
            "Custom Cycle",
          ])}

          {cycle.monthlyType === "Calendar Month" && (
            <p className="rps-note">
              1st through the last day of the month
            </p>
          )}

          {cycle.monthlyType === "Fixed Period" && (
            <div className="rps-grid">
              {fields.select("startDay", "Start Day", days)}
              {fields.select("endDay", "End Day", days)}
            </div>
          )}

          {cycle.monthlyType === "Custom Cycle" && (
            <div className="rps-grid">
              {fields.date("from", "From Date")}
              {fields.date("to", "To Date")}
            </div>
          )}
        </>
      )}

      {/* Weekly */}
      {cycle.frequency === "Weekly" && (
        <>
          <div className="rps-grid">
            {fields.select("cutoff", "Cut-off Day", WEEKDAYS)}
            {fields.select("processing", "Processing Day", WEEKDAYS)}
          </div>

          <div className="rps-actions">
            <span>Include Holidays in Cycle</span>

            <FormToggleSwitch
              label="Include Holidays in Cycle"
              checked={cycle.holidays}
              onChange={(checked) => change("holidays", checked)}
            />
          </div>
        </>
      )}

      {/* Fixed */}
      {cycle.frequency === "Fixed" && (
        <div className="rps-grid">
          {fields.input("fixedDays", "Fixed Days", "number")}
          {fields.input("adjustedDays", "Adjusted Days", "number")}
        </div>
      )}

      {/* Twice Monthly */}
      {cycle.frequency === "Twice Monthly" && (
        <div className="rps-grid">
          <p className="rps-note">
            <strong>First period</strong>
            <br />
            1st–15th
          </p>

          <p className="rps-note">
            <strong>Second period</strong>
            <br />
            16th–last day of the month
          </p>
        </div>
      )}
    </>
  );
}

/* Validation */
export function validatePayrollCycle(cycle) {
  const errors = {};

  requireFields(errors, cycle, {
    paymentDay: "Payment Day",
    frequency: "Payroll Frequency",
  });

  if (cycle.frequency === "Monthly") {
    requireFields(errors, cycle, {
      monthlyType: "Cycle Type",
    });

    if (cycle.monthlyType === "Custom Cycle") {
      validateDates(errors, cycle);
    }

    if (cycle.monthlyType === "Fixed Period") {
      requireFields(errors, cycle, {
        startDay: "Start Day",
        endDay: "End Day",
      });
    }
  }

  if (cycle.frequency === "Weekly") {
    requireFields(errors, cycle, {
      cutoff: "Cut-off Day",
      processing: "Processing Day",
    });
  }

  if (cycle.frequency === "Fixed") {
    if (
      !/^\d+$/.test(cycle.fixedDays) ||
      !Number.isSafeInteger(Number(cycle.fixedDays)) ||
      Number(cycle.fixedDays) < 1
    ) {
      errors.fixedDays = "Enter a positive whole number.";
    }

    if (
      !/^\d+$/.test(cycle.adjustedDays) ||
      !Number.isSafeInteger(Number(cycle.adjustedDays))
    ) {
      errors.adjustedDays =
        "Enter zero or a positive whole number.";
    }
  }

  return errors;
}