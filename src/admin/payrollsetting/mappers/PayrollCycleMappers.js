
// Initial Payroll Cycle form values.
export const initialPayrollCycle = {
  payrollGroupId: "",
  paymentDay: "1",
  frequency: "Twice Monthly",
  monthlyType: "Calendar Month",
  startDay: "1",
  endDay: "30",
  from: "",
  to: "",
  cutoff: "Friday",
  processing: "Monday",
  holidays: false,
  fixedDays: "15",
  adjustedDays: "5",
};

// Map Payroll Group dropdown API response to FormSelect options.
// Supports both the complete API response and the raw array.
export const mapPayrollGroupDropdown = (response = []) => {
  const groups = Array.isArray(response)
    ? response
    : response?.Data?.Payrollgroup ??
      response?.data?.Data?.Payrollgroup ??
      response?.Payrollgroup ??
      [];

  if (!Array.isArray(groups)) return [];

  return groups
    .map((item) => ({
      value: String(
        item?.RDHR0000CLIVID ??
          item?.Value ??
          item?.value ??
          item?.Id ??
          item?.ID ??
          ""
      ),
      label:
        item?.RDHR0000CLIVName ??
        item?.Name ??
        item?.name ??
        item?.Text ??
        item?.text ??
        "",
    }))
    .filter((item) => item.value && item.label);
};

// Convert YYYY-MM-DD to YYYYMMDD number.
export const convertDateToNumber = (date) => {
  if (!date) return 0;

  return Number(String(date).replaceAll("-", ""));
};

// Get Payroll Cycle name based on selected frequency.
export const getPayrollCycleName = (form = {}) => {
  if (form.frequency === "Monthly") {
    return form.monthlyType || "Monthly";
  }

  return form.frequency || "";
};

// Convert form data into Create Payroll Cycle API payload.
export const mapPayrollCyclePayload = ({
  form = {},
  groupId,
  organizationId,
  entityId,
} = {}) => {
  let startDate = 0;
  let endDate = 0;

  switch (form.frequency) {
    case "Monthly":
      if (form.monthlyType === "Calendar Month") {
        startDate = 1;
        endDate = 31;
      } else if (form.monthlyType === "Fixed Period") {
        startDate = Number(form.startDay) || 0;
        endDate = Number(form.endDay) || 0;
      } else if (form.monthlyType === "Custom Cycle") {
        startDate = convertDateToNumber(form.from);
        endDate = convertDateToNumber(form.to);
      }
      break;

    case "Twice Monthly":
      startDate = 1;
      endDate = 31;
      break;

    case "Weekly":
    case "Fixed":
      startDate = 0;
      endDate = 0;
      break;

    default:
      break;
  }

  const selectedGroupId = form.payrollGroupId || groupId || "";

  return {
    RDHR0000LIIIID_Encrypted: "",
    IsDeactivated: false,

    // These values must be supplied from your application context.
    CreatedByUser: "",
    CreatedDate: new Date().toISOString(),
    SourceID: "",

    // These IDs must come from the actual Organization/Entity selection.
    RDHR0000IID: Number(organizationId) || 0,
    RDHR0000IIID: Number(entityId) || 0,

    RDHR0000CLIVID: Number(selectedGroupId) || 0,
    RDHR0000LIIIName: getPayrollCycleName(form),
    PayrollFrequency: form.frequency || "",
    StartDate: startDate,
    EndDate: endDate,
    PaymentDate: Number(form.paymentDay) || 0,
    CutoffDate: form.frequency === "Weekly" ? form.cutoff || "" : "",
    FixedDays: Number(form.fixedDays) || 0,
    AdjustedDays: Number(form.adjustedDays) || 0,
    ProcessingDay: form.frequency === "Weekly" ? form.processing || "" : "",
  };
};
