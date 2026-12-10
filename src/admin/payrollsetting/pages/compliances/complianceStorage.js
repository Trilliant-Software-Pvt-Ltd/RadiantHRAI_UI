export const STORAGE_KEY = "radianthr.compliance.preview.v1";

export const END_DATE = "2999-12-31";

export const RECORD_EVENT = "radianthr:compliance-saved";

/* =====================================================
   DEMO DATA
===================================================== */

export const DEMO = {
  countries: [
    {
      id: "India",
      label: "India",
    },
  ],

  organizations: [
    {
      id: "trilliant",
      label: "Trilliant Software Pvt Ltd",
      entities: [
        {
          id: "pune",
          label: "Pune",
          state: "Maharashtra",
        },
        {
          id: "mumbai",
          label: "Mumbai",
          state: "Maharashtra",
        },
      ],
    },
  ],

  groups: [
    {
      id: "india",
      label: "India Payroll",
      heads: [
        { id: "basic", label: "Basic" },
        { id: "da", label: "Dearness Allowance" },
        { id: "hra", label: "House Rent Allowance" },
      ],
    },
    {
      id: "staff",
      label: "Staff",
      heads: [
        { id: "basic", label: "Basic" },
        { id: "special", label: "Special Allowance" },
      ],
    },
  ],

  calculations: [
    {
      id: "gross",
      label: "Gross Salary Based",
      formula: "Gross Salary",
    },
    {
      id: "half-gross",
      label: "Half Gross Salary Based",
      formula: "Gross Salary / 2",
    },
    {
      id: "conditional",
      label: "Conditional Allowance Based",
      formula: "Configured conditional allowance formula",
    },
  ],
};

/* =====================================================
   GET COMPLIANCE STATES
===================================================== */

export function getComplianceStates(data) {
  if (data.states) return data.states;

  const states = data.organizations.flatMap(({ entities }) =>
    entities.map(({ state }) => state).filter(Boolean),
  );

  return [...new Set(states)].map((label) => ({
    id: label,
    label,
  }));
}

/* =====================================================
   READ ALL SAVED RECORDS
===================================================== */

export function readRecords(key) {
  try {
    const records = JSON.parse(
      localStorage.getItem(key) || "{}"
    );

    return records &&
      typeof records === "object" &&
      !Array.isArray(records)
      ? records
      : {};
  } catch {
    return {};
  }
}

/* =====================================================
   READ INDIVIDUAL FORM RECORD
===================================================== */

export function readRecord(storageKey, groupId, recordKey) {
  return readRecords(storageKey)[groupId]?.[recordKey] ?? {};
}

/* =====================================================
   SAVE INDIVIDUAL FORM RECORD
===================================================== */

export function writeRecord(
  storageKey,
  groupId,
  recordKey,
  values
) {
  if (groupId == null || groupId === "") {
    throw new Error("Select a payroll group.");
  }

  const current = readRecords(storageKey);

  const updated = {
    ...current,
    [groupId]: {
      ...current[groupId],
      [recordKey]: values,
    },
  };

  localStorage.setItem(
    storageKey,
    JSON.stringify(updated)
  );

  window.dispatchEvent(
    new CustomEvent(RECORD_EVENT, {
      detail: {
        storageKey,
        groupId,
        recordKey,
      },
    })
  );
}