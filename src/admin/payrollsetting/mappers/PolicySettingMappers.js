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

export const mapPayrollGroupListPayload = ({
  configuration,
  employeeId,
}) => {
  return (configuration.names ?? [])
    .filter((name) => String(name).trim())
    .map((name) =>
      mapPayrollGroupPayload({
        name,
        organizationId: configuration.organizationId,
        entityId: configuration.entityId,
        employeeId,
      })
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
