export function mapDesignationDropdown(data, name) {
  const records = data?.Data?.[name];
  if (data?.Success !== true || !Array.isArray(records)) {
    throw new Error(
      typeof data?.Message === 'string' && data.Message.trim()
        ? data.Message
        : `Unable to load ${name.toLowerCase()} options.`,
    );
  }
  const ids = new Set();
  return records.map((record) => {
    if (
      !Number.isSafeInteger(record?.Id) ||
      record.Id <= 0 ||
      ids.has(record.Id) ||
      typeof record.Name !== 'string' ||
      !record.Name.trim()
    ) {
      throw new Error(`Invalid ${name.toLowerCase()} options response.`);
    }
    ids.add(record.Id);
    return { value: String(record.Id), label: record.Name };
  });
}

export function mapDesignationCreateRequest(values, audit) {
  const eligibilityValue = (value) => (values.eligibilityEnabled ? value : null);
  return {
    RDHR0000XIIID_Encrypted: null,
    IsDeactivated: false,
    CreatedByUser: audit.createdByUser,
    CreatedDate: new Date().toISOString(),
    SourceID: audit.sourceId,
    RDHR0000XIIName: values.name,
    RecruitmentApplicable: values.eligibilityEnabled,
    MinimumAge: eligibilityValue(values.minimumAge),
    MaximumAge: eligibilityValue(values.maximumAge),
    MinimumExperience: eligibilityValue(values.minimumExperience),
    MaximumExperience: eligibilityValue(values.maximumExperience),
    MinimumBudget: eligibilityValue(values.hiringBudgetMinimum),
    MaximumBudget: eligibilityValue(values.hiringBudgetMaximum),
    ReferralBonus: eligibilityValue(values.referralBonus),
    ReferralLimit: eligibilityValue(values.referralLimit),
    RDHR0000XIID: Number(values.department),
    RDHR0000XVIIID: Number(values.level),
    Code: values.code,
    MinSalaryRange: values.minimum,
    MaxSalaryRange: values.maximum,
    KeyResponsibilities: values.responsibilities,
  };
}
