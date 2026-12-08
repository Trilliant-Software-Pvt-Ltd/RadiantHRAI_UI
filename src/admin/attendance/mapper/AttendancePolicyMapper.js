// AttendancePolicyMapper.js

// Get logged-in user details from session storage
const readSession = (...keys) => {
  if (typeof window === "undefined" || !window.sessionStorage) {
    return "";
  }

  for (const key of keys) {
    const value = window.sessionStorage.getItem(key);

    if (value) return value;
  }

  return "";
};

// Convert value into number
const numberValue = (value, fieldName) => {
  const number = Number(value);

  if (
    value === "" ||
    value === null ||
    value === undefined ||
    !Number.isFinite(number) ||
    number < 0
  ) {
    throw new Error(
      `${fieldName} must be zero or a positive number.`
    );
  }

  return number;
};

// Convert value into boolean
const booleanValue = (value) =>
  value === true ||
  value === 1 ||
  String(value).toLowerCase() === "true";

// Initial form values
export const initialAttendancePolicyForm = {
  organizationId: "",
  entityId: "",
  policyName: "",

  isBackDate: false,
  backDatedDays: "",

  isDefault: false,

  autoApprovalDays: "",
  futureDatedDays: "",

  monthlyLimitForIn: "",
  monthlyLimitForOut: "",

  monthlyLimitType: "Count",
  monthlyRequestLimit: "",

  inOutApplySameDay: false,

  punchAdjustLimit: "",
  monthlyLimit: "",

  workMode: "Hybrid",
  checkInMethod: "GeoLocation",
};
// Convert empty optional values to zero
const optionalNumberValue = (value, fieldName) => {
  if (value === "" || value === null || value === undefined) {
    return 0;
  }

  return numberValue(value, fieldName);
};

// Convert React form data into API payload
export const mapAttendancePolicyPayload = (form) => {
  const punchLimit = numberValue(form.limit, "Monthly limit");

  // Calculate IN and OUT limits based on Punch Type
  const monthlyLimitForIn =
    form.punchType === "IN" || form.punchType === "Both"
      ? punchLimit
      : 0;

  const monthlyLimitForOut =
    form.punchType === "OUT" || form.punchType === "Both"
      ? punchLimit
      : 0;

  return {
    IsDeactivated: false,

    CreatedBy: readSession("employeeName", "employeeId"),
    SourceID: readSession("sourceID"),

    RDHR0000IID: numberValue(form.organizationId, "Organization"),
    RDHR0000IIID: numberValue(form.entityId, "Entity"),

    IsBackDate: booleanValue(form.isBackDate),
    BackDatedDays: numberValue(form.backDatedDays, "Backdated days"),

    IsDefault: booleanValue(form.isDefault),

    RDHR0000XLVIIName: String(form.policyName || "").trim(),

    AutoApprovalDays: form.autoApproval
      ? numberValue(form.autoApprovalDays, "Auto approval days")
      : 0,

    FutureDatedDays: numberValue(
      form.futureDatedDays,
      "Future dated days"
    ),

    MonthlyLimitForIn: monthlyLimitForIn,
    MonthlyLimitForOut: monthlyLimitForOut,

    MonthlyLimitType: String(form.punchType || ""),

    MonthlyRequestLimit: optionalNumberValue(
      form.monthlyRequestLimit,
      "Monthly request limit"
    ),

    InOutApplySameDay: booleanValue(form.punchMissingSameDay),

    PunchAdjustLimit: numberValue(
      form.punchAdjustLimit,
      "Punch adjustment limit"
    ),

    MonthlyLimit: punchLimit,

    WorkMode: String(form.workMode || ""),
    CheckInMethod: String(form.checkInMethod || ""),
  };
};

// Convert GET by ID API response into React form data
export const mapAttendancePolicyResponseToForm = (
  policy = {}
) => {
  // Check whether AutoApprovalDays has a value
  const hasAutoApprovalDays =
    policy.AutoApprovalDays !== null &&
    policy.AutoApprovalDays !== undefined &&
    String(policy.AutoApprovalDays).trim() !== "";

  return {
    organizationId: String(
      policy.RDHR0000IID ?? ""
    ),

    entityId: String(
      policy.RDHR0000IIID ?? ""
    ),

    policyName:
      policy.RDHR0000XLVIIName ?? "",

    isBackDate: booleanValue(
      policy.IsBackDate
    ),

    backDatedDays: String(
      policy.BackDatedDays ?? 0
    ),

    isDefault: booleanValue(
      policy.IsDefault
    ),

    // Auto Approval
    autoApproval: hasAutoApprovalDays,

    autoApprovalDays: hasAutoApprovalDays
      ? String(policy.AutoApprovalDays)
      : "",

    futureDatedDays: String(
      policy.FutureDatedDays ?? ""
    ),

    monthlyLimitForIn: String(
      policy.MonthlyLimitForIn ?? ""
    ),

    monthlyLimitForOut: String(
      policy.MonthlyLimitForOut ?? ""
    ),

    punchType: policy.MonthlyLimitType ?? "",

    monthlyRequestLimit: String(
      policy.MonthlyRequestLimit ?? ""
    ),

    punchMissingSameDay: booleanValue(
      policy.InOutApplySameDay
    ),

    punchAdjustLimit: String(
      policy.PunchAdjustLimit ?? ""
    ),

    limit: String(
      policy.MonthlyLimit ?? ""
    ),

    workMode: policy.WorkMode ?? "",

    checkInMethod:
      policy.CheckInMethod ?? "",
  };
};

// Get encrypted ID from API record
export const getAttendancePolicyEncryptedId = (
  policy
) => {
  return (
    policy?.RDHR0000XLVIIID_Encrypted ||
    policy?.EncryptedId ||
    ""
  );
};