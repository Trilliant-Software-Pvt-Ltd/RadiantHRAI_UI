// ================= Payroll Group Payload Mapping =================

export const mapPayrollGroupPayload = ({
  name,
  organizationId,
  entityId,
  employeeId,
}) => {
  return {
    IsDeactivated: false,
    CreatedByUser: String(employeeId ?? "admin"),
    SourceID: "WEB",
    RDHR0000CLIVID_Encrypted: "",
    RDHR0000CLIVName: String(name ?? "").trim(),
    RDHR0000IID: Number(organizationId),
    RDHR0000IIID: Number(entityId),
  };
};

export const mapPayrollGroupListPayload = ({ configuration, employeeId }) => {
  return (configuration.names ?? [])
    .filter((name) => String(name).trim())
    .map((name) =>
      mapPayrollGroupPayload({
        name,
        organizationId: configuration.organizationId,
        entityId: configuration.entityId,
        employeeId,
      }),
    );
};

// ================= Financial Year Payload Mapping =================

const toApiDate = (value) => {
  if (!value) return null;

  return `${value}T00:00:00.000Z`;
};

export const mapFinancialYearPayload = ({
  financial,
  organizationId,
  entityId,
  employeeId,
}) => ({
  RDHR0000LIIID_Encrypted: "",
  IsDeactivated: false,
  CreatedByUser: String(employeeId ?? "admin"),
  SourceID: "WEB",

  RDHR0000IID: Number(organizationId),
  RDHR0000IIID: Number(entityId),

  RDHR0000LIIYear: String(financial.basis ?? ""),
  RDHR0000LIIFromDate: toApiDate(financial.from),
  RDHR0000LIIToDate: toApiDate(financial.to),

  TaxYear: String(financial.taxYear ?? ""),
  TAXFromDate: toApiDate(financial.taxFrom),
  TAXToDate: toApiDate(financial.taxTo),

  TaxAssessmentYear: String(financial.assessmentYear ?? ""),

  PayrollYear: String(financial.payrollYear ?? ""),
  PayrollFromDate: toApiDate(financial.payrollFrom),
  PayrollToDate: toApiDate(financial.payrollTo),
});



// ============================================================
// PAYROLL HEAD PAYLOAD MAPPING
// ============================================================

const normalizeHead = (row = {}) => {
  const calculation = row.calculation || "Fixed";

  return {
    isApplicable: true,
    percentage: calculation === "Formula",
    formula: String(row.formula ?? "").trim(),
    name: String(row.details ?? row.head ?? "").trim(),
  };
};

const mapSelectedPartARows = (dto, sectionRows = []) => {
  sectionRows
    .filter((row) => row.selected === true)
    .forEach((row) => {
      const head = String(row.head ?? "").trim();

      if (!head.startsWith("ErnPayRate_")) {
        console.warn(`Skipping Part A pay head: ${head}`);
        return;
      }

      const suffix = head.substring("ErnPayRate_".length);

      if (!suffix) return;

      const apiField = `RatePartA_${suffix}`;
      const normalized = normalizeHead(row);

      dto[apiField] = normalized.name;

      dto[`${apiField}_IsApplicable`] =
        normalized.isApplicable;

      dto[`${apiField}_Percentage`] =
        normalized.percentage;

      dto[`RatePartA_Formula_${suffix}`] =
        normalized.formula;
    });
};

export const mapPayrollHeadRatePartAPayload = ({
  groupId,
  rows = {},
}) => {
  if (!groupId) {
    throw new Error("Payroll Group ID is required.");
  }

  const dto = {
    RDHR0000CLIVID: Number(groupId),
  };

  mapSelectedPartARows(
    dto,
    Array.isArray(rows.headsA) ? rows.headsA : []
  );

  return {
    RDHR0000CLIVID: Number(groupId),
    Dto: dto,
  };
};



// ============================================================
// PAYROLL HEAD PART B PAYLOAD MAPPING
// ============================================================

const normalizeHeadPartB = (row = {}) => {
  const calculation = row.calculation || "Fixed";

  return {
    isApplicable: true,
    percentage: calculation === "Formula",
    formula: String(row.formula ?? "").trim(),
    name: String(row.details ?? row.head ?? "").trim(),
  };
};

const mapSelectedPartBRows = (dto, sectionRows = []) => {
  sectionRows
    .filter((row) => row.selected === true)
    .forEach((row) => {
      const head = String(row.head ?? "").trim();

      if (!head.startsWith("DedPayRate_")) { 
        console.warn(`Skipping Part B pay head: ${head}`);
        return;
      }

      const suffix = head.substring("DedPayRate_".length);

      if (!/^[A-J]$/.test(suffix)) {
        console.warn(`Invalid Part B pay head suffix: ${suffix}`);
        return;
      }

      const apiField = `RatePartB_${suffix}`;
      const normalized = normalizeHeadPartB(row);

      dto[apiField] = normalized.name;
      dto[`${apiField}_IsApplicable`] = normalized.isApplicable;
      dto[`${apiField}_Percentage`] = normalized.percentage;
      dto[`RatePartB_Formula_${suffix}`] = normalized.formula;
    });
};

export const mapPayrollHeadRatePartBPayload = ({
  groupId,
  rows = {},
}) => {
  if (!groupId) {
    throw new Error("Payroll Group ID is required.");
  }

  const dto = {
    RDHR0000CLIVID: Number(groupId),
  };

  mapSelectedPartBRows(
    dto,
    Array.isArray(rows.headsB) ? rows.headsB : []
  );

  return {
    RDHR0000CLIVID: Number(groupId),
    Dto: dto,
  };
};





