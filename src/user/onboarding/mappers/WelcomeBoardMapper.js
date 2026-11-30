export const getEmployeeArray = (response) => {
  const candidates = [
    response,
    response?.data,
    response?.Data,
    response?.result,
    response?.Result,
    response?.employees,
    response?.Employees,
    ...[response?.data, response?.Data, response?.result, response?.Result].flatMap(
      (wrapper) => [wrapper?.data, wrapper?.Data, wrapper?.result, wrapper?.Result]
    ),
  ];
  const employees = candidates.find(Array.isArray);
  if (employees) return employees;

  throw new Error("Employee API returned an unexpected response.");
};

const getDropdownArray = (source, targetName) => {
  if (!source || typeof source !== "object") return [];

  if (Array.isArray(source)) {
    for (const item of source) {
      const result = getDropdownArray(item, targetName);
      if (result.length) return result;
    }
    return [];
  }

  for (const [key, value] of Object.entries(source)) {
    const normalizedKey = key.toLowerCase().replace(/[^a-z]/g, "");
    const normalizedTarget = targetName.toLowerCase().replace(/[^a-z]/g, "");

    if (normalizedKey === normalizedTarget && Array.isArray(value)) return value;
    if (value && typeof value === "object") {
      const result = getDropdownArray(value, targetName);
      if (result.length) return result;
    }
  }

  return [];
};

const getField = (record, field) => {
  const key = Object.keys(record ?? {}).find(
    (name) => name.toLowerCase() === field.toLowerCase()
  );
  return key === undefined ? undefined : record[key];
};

const DROPDOWN_MASTER_FIELDS = {
  Organization: "rdhR0000IID",
  Entity: "rdhR0000IIID",
  Department: "rdhR0000XIID",
  Designation: "rdhR0000XIIID",
};

const getDropdownLabel = (dropdowns, listName, selectedId) => {
  if (selectedId == null || selectedId === "" || String(selectedId) === "0") {
    return "-";
  }

  const matchedItem = getDropdownArray(dropdowns, listName).find((item) => {
    const itemId =
      getField(item, DROPDOWN_MASTER_FIELDS[listName]) ??
      getField(item, "id") ??
      getField(item, "value") ??
      getField(item, "key");
    return String(itemId) === String(selectedId);
  });

  if (!matchedItem) return String(selectedId);
  const labelKey = Object.keys(matchedItem).find((key) =>
    /name|description|label|text/i.test(key)
  );
  return (
    getField(matchedItem, "label") ??
    getField(matchedItem, "name") ??
    getField(matchedItem, "text") ??
    getField(matchedItem, "description") ??
    (labelKey ? matchedItem[labelKey] : null) ??
    String(selectedId)
  );
};

export const mapEmployeeToTable = (employee, dropdowns, index) => {
  const field = (name) => getField(employee, name);
  const employeeName =
    field("rdhR0000XIVEmployeeName") ||
    [field("firstName"), field("middleName"), field("lastName")]
      .filter(Boolean)
      .join(" ") ||
    "Unnamed Employee";

  const rawEmployeeId =
    field("rdhR0000XIVCardNo") ||
    field("rdhR0000XIVNo") ||
    field("rdhR0000XIVID") ||
    field("employeeId") ||
    field("employeeNo");

  const employeeId =
    rawEmployeeId != null &&
    String(rawEmployeeId).trim() !== "" &&
    String(rawEmployeeId).trim() !== "-"
      ? String(rawEmployeeId).trim()
      : "-";

  const encryptedId = field("rdhR0000XIVId_Encrypted") || "";
  const rawRowId =
    encryptedId || field("rdhR0000XIVID") || field("employeeId");
  const isInactive = [field("isDeactivated"), field("isExit")].some(
    (value) => value === true || value === 1 || value === "1"
  );

  return {
    ...employee,
    id: `${rawRowId && String(rawRowId).trim() !== "-" ? rawRowId : "employee"}-${index}`,
    encryptedId,
    empId: employeeId,
    name: employeeName,
    avatar: field("profilePhoto") || field("photo") || field("employeeImage") || "",
    email: field("companyMailID") || "",
    organization: getDropdownLabel(dropdowns, "Organization", field("rdhR0000IID")),
    entity: getDropdownLabel(dropdowns, "Entity", field("rdhR0000IIID")),
    department: getDropdownLabel(dropdowns, "Department", field("rdhR0000XIID")),
    designation: getDropdownLabel(dropdowns, "Designation", field("rdhR0000XIIID")),
    status: isInactive ? "Inactive" : "Active",
    progress: 0,
    joiningDate: field("joiningDate") || "",
  };
};