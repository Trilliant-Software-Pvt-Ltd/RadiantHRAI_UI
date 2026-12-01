
/* =========================================================
   EXTRACT API RESPONSE
========================================================= */

export const extractShiftGroups = (response) => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  const records =
    data?.data?.data ??
    data?.data?.records ??
    data?.data?.result ??
    data?.data ??
    data?.records ??
    data?.result ??
    data?.Result;

  if (Array.isArray(records)) return records;

  // Also support a direct single-record response.
  if (records && typeof records === "object") {
    if (records.RDHR0000XCIXID !== undefined) {
      return [records];
    }
  }

  if (data?.RDHR0000XCIXID !== undefined) {
    return [data];
  }

  return [];
};

export const extractShiftGroupById = (response) => {
  const data = response?.data ?? response;

  return (
    data?.data?.data ??
    data?.data?.result ??
    data?.data ??
    data?.result ??
    data?.Result ??
    data
  );
};

/* =========================================================
   GET VALUE
========================================================= */

const getValue = (data, ...keys) => {
  for (const key of keys) {
    if (
      data?.[key] !== undefined &&
      data?.[key] !== null
    ) {
      return data[key];
    }
  }

  return "";
};

/* =========================================================
   NORMALIZE GROUP TYPE
========================================================= */

export const normalizeGroupType = (value) => {
  const type = String(value ?? "").trim();

  const options = {
    Hybrid: "Hybrid Group",
    "Hybrid Group": "Hybrid Group",
    Regular: "Regular Group",
    "Regular Group": "Regular Group",
    Rotational: "Rotational",
    "Rotational Group": "Rotational",
    Flexible: "Flexible Group",
    "Flexible Group": "Flexible Group",
  };

  return options[type] ?? type;
};

/* =========================================================
   NORMALIZE APPLY ON
========================================================= */

export const normalizeApplyOn = (value) => {
  const applyOn = String(value ?? "").trim();

  const options = {
    "All Countries": "All Countries",
    India: "India",
    "Selected Countries": "Selected Countries",
    "All Employees": "All Employees",
  };

  return options[applyOn] ?? applyOn;
};

/* =========================================================
   NORMALIZE ROTATION PATTERN
========================================================= */

export const normalizeRotationPattern = (value) => {
  const pattern = String(value ?? "").trim();

  if (!pattern) return "";

  // API sample returns "Weekly Rotation Rotation".
  // Remove only the extra trailing suffix.
  return pattern.replace(/ Rotation$/, "");
};

/* =========================================================
   NORMALIZE DATE
========================================================= */

export const normalizeDate = (value) => {
  if (!value) return "";

  return String(value).split("T")[0];
};

/* =========================================================
   MAP API DATA TO LIST
========================================================= */

export const mapShiftGroup = (item) => ({
  id: getValue(
    item,
    "RDHR0000XCIXID"
  ),

  encryptedId: getValue(
    item,
    "RDHR0000XCIXID_Encrypted"
  ),

  organizationId: getValue(
    item,
    "RDHR0000IID"
  ),

  entityId: getValue(
    item,
    "RDHR0000IIID"
  ),

  shiftGroupName: getValue(
    item,
    "RDHR0000XCIXFName"
  ),

  shortName: getValue(
    item,
    "RDHR0000XCIXSName"
  ),

  description: getValue(
    item,
    "RDHR0000XCIXDescription"
  ),

  rotationPattern: normalizeRotationPattern(
    getValue(item, "RotationPattren")
  ),

  shiftGroupType: normalizeGroupType(
    getValue(item, "RDHR0000XCIXType")
  ),

  applyOn: normalizeApplyOn(
    getValue(item, "ApplyOn")
  ),

  effectiveFrom: normalizeDate(
    getValue(item, "EffectiveFrom")
  ),

  effectiveTill: normalizeDate(
    getValue(item, "EffectiveTill")
  ),

  secondDayShiftApplicable: Boolean(
    getValue(item, "SecondDayShiftApplicable")
  ),

  notifyEmployee: Boolean(
    getValue(item, "NotifyEmployee")
  ),

  assignTo: getValue(
    item,
    "AssignTo"
  ),

  isDeactivated: Boolean(
    getValue(item, "IsDeactivated")
  ),

  createdByUser: getValue(
    item,
    "CreatedByUser"
  ),

  createdDate: getValue(
    item,
    "CreatedDate"
  ),

  sourceID: getValue(
    item,
    "SourceID"
  ),

  // Preserve the original response for edit/debugging.
  rawData: item,
});

/* =========================================================
   FORMAT DATE
========================================================= */

export const formatShiftGroupDate = (value) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

/* =========================================================
   API ERROR MESSAGE
========================================================= */

export const getShiftGroupApiErrorMessage = (
  error,
  fallback = "Something went wrong."
) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.title ||
    error?.response?.data?.Message ||
    error?.message ||
    fallback
  );
};
