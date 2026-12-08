const getSessionValue = (...keys) => {
  for (const key of keys) {
    const value = sessionStorage.getItem(key);
    if (value) return value;
  }
  return "";
};

const getAuditData = () => {
  const user = getSessionValue("employeeName", "employeeId");

  return {
    CreatedByUser: user,
    CreatedBy: user,
    CreatedDate: new Date().toISOString(),
    SourceID: getSessionValue("sourceID"),
  };
};

const toNumber = (value, fieldName) => {
  if (value === "" || value === null || value === undefined) {
    throw new Error(`${fieldName} is required.`);
  }

  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new Error(
      `${fieldName} must be a valid number greater than or equal to zero.`,
    );
  }

  return number;
};

const optionalNumber = (value) => {
  if (value === "" || value === null || value === undefined) return 0;

  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : 0;
};

const toBoolean = (value) =>
  value === true || value === 1 || String(value).toLowerCase() === "true";

const getCommonFields = (form) => ({
  IsDeactivated: false,
  ...getAuditData(),
  RDHR0000IID: toNumber(form.organizationId, "Organization"),
  RDHR0000IIID: toNumber(form.entityId, "Entity"),
});

// PUNCH MISSING - RDHR0000XLVI
export const mapPunchMissingPayload = (form) => {
  const limit = optionalNumber(form.limit);

  return {
    ...getCommonFields(form),

    RDHR0000XLVIName: form.policyName?.trim() || "",

    MonthlyLimitForIn:
      form.punchType === "IN" || form.punchType === "Both" ? limit : 0,

    MonthlyLimitForOut:
      form.punchType === "OUT" || form.punchType === "Both" ? limit : 0,

    BackDateDays: optionalNumber(form.backdatedDays),

    AllowForAfterShiftEndTime: toBoolean(form.allowForAfterShiftEndTime),

    AllowForBeforeShiftStartTime: toBoolean(form.allowForBeforeShiftStartTime),

    MonthlyLimitType: form.monthlyLimitType || "",

    MonthlyRequestLimit: optionalNumber(form.monthlyRequestLimit),
    autoApprovalDays: optionalNumber(form.autoApprovalDays),
    IsDefault: toBoolean(form.punchMissingIsDefault),

    AutoApprovalDays: optionalNumber(form.autoApprovalDays),

    InOutApplySameDay: toBoolean(form.punchMissingSameDay),

    PunchAdjustLimit: optionalNumber(form.punchAdjustmentRequestLimit),
  };
};

// WORK FROM HOME - RDHR0000CIV
export const mapWorkFromHomePayload = (form) => ({
  ...getCommonFields(form),

  BackDateDays: optionalNumber(form.backdatedDays),

  FutureDateDays: optionalNumber(form.futureDateDays),

  AutoApprovalDays: optionalNumber(form.autoApprovalDays),

  MonthlyLimit: optionalNumber(form.limit),

  WorkMode: form.workMode || "",

  CheckInMethod: form.checkInMethod || "",
});

// OUTDOOR - RDHR0000XLVII
export const mapOutDoorPayload = (form) => ({
  ...getCommonFields(form),

  ModifiedBy: getSessionValue("employeeName", "employeeId"),

  ShortPeriod: optionalNumber(form.shortPeriod),

  IstHalfDuration: optionalNumber(form.istHalfDuration),

  IIndHalfDuration: optionalNumber(form.iIndHalfDuration),

  FullDayDuration: optionalNumber(form.fullDayDuration),

  AllowTeamRequest: toBoolean(form.allowTeamRequest),

  IsBackDate: optionalNumber(form.backdatedDays) > 0,

  BackDatedDays: optionalNumber(form.backdatedDays),

  IsDefault: toBoolean(form.outDoorIsDefault),

  RDHR0000XLVIIName: form.policyName?.trim() || "",

  AutoApprovalDays: optionalNumber(form.autoApprovalDays),

  FutureDatedDays: optionalNumber(form.futureDatedDays),
});
