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

export function mapDesignationList(data) {
  if (!Array.isArray(data)) throw new Error('Invalid designation list response.');
  const ids = new Set();
  const numericFields = [
    'MinimumAge',
    'MaximumAge',
    'MinimumExperience',
    'MaximumExperience',
    'MinimumBudget',
    'MaximumBudget',
    'ReferralBonus',
    'ReferralLimit',
    'MinSalaryRange',
    'MaxSalaryRange',
  ];
  return data.map((record) => {
    const id = record?.RDHR0000XIIID_Encrypted;
    const gradeId = record?.RDHR0000XVIIID;
    const departmentId = record?.RDHR0000XIID;
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      ids.has(id) ||
      typeof record.RDHR0000XIIName !== 'string' ||
      !record.RDHR0000XIIName.trim() ||
      (gradeId != null && (!Number.isSafeInteger(gradeId) || gradeId <= 0)) ||
      (departmentId != null && (!Number.isSafeInteger(departmentId) || departmentId <= 0)) ||
      typeof record.RecruitmentApplicable !== 'boolean' ||
      (record.IsDeactivated != null && typeof record.IsDeactivated !== 'boolean') ||
      ['RDHR0000XVIIName', 'Code', 'KeyResponsibilities'].some(
        (field) => record[field] != null && typeof record[field] !== 'string',
      ) ||
      numericFields.some(
        (field) =>
          record[field] != null &&
          (typeof record[field] !== 'number' || !Number.isFinite(record[field])),
      )
    ) {
      throw new Error('Invalid designation list response.');
    }
    ids.add(id);
    return {
      id,
      name: record.RDHR0000XIIName,
      gradeId: gradeId ?? null,
      gradeName: record.RDHR0000XVIIName ?? null,
      departmentId: departmentId ?? null,
      code: record.Code ?? '',
      minimum: record.MinSalaryRange ?? null,
      maximum: record.MaxSalaryRange ?? null,
      responsibilities: record.KeyResponsibilities ?? null,
      eligibilityEnabled: record.RecruitmentApplicable,
      minimumAge: record.MinimumAge ?? null,
      maximumAge: record.MaximumAge ?? null,
      minimumExperience: record.MinimumExperience ?? null,
      maximumExperience: record.MaximumExperience ?? null,
      hiringBudgetMinimum: record.MinimumBudget ?? null,
      hiringBudgetMaximum: record.MaximumBudget ?? null,
      referralBonus: record.ReferralBonus ?? null,
      referralLimit: record.ReferralLimit ?? null,
      isDeactivated: record.IsDeactivated ?? null,
    };
  });
}

export function mapDesignationCreateRequest(values, audit, designation) {
  const eligibilityValue = (field) =>
    values.eligibilityEnabled
      ? values[field]
      : designation?.eligibilityEnabled === false
        ? designation[field]
        : null;
  return {
    RDHR0000XIIID_Encrypted: designation?.id ?? null,
    IsDeactivated: designation ? designation.isDeactivated : false,
    CreatedByUser: audit.createdByUser,
    CreatedDate: new Date().toISOString(),
    SourceID: audit.sourceId,
    RDHR0000XIIName: values.name,
    RecruitmentApplicable: values.eligibilityEnabled,
    MinimumAge: eligibilityValue('minimumAge'),
    MaximumAge: eligibilityValue('maximumAge'),
    MinimumExperience: eligibilityValue('minimumExperience'),
    MaximumExperience: eligibilityValue('maximumExperience'),
    MinimumBudget: eligibilityValue('hiringBudgetMinimum'),
    MaximumBudget: eligibilityValue('hiringBudgetMaximum'),
    ReferralBonus: eligibilityValue('referralBonus'),
    ReferralLimit: eligibilityValue('referralLimit'),
    RDHR0000XIID: values.department ? Number(values.department) : null,
    RDHR0000XVIIID: values.level ? Number(values.level) : null,
    Code: values.code || null,
    MinSalaryRange: values.minimum,
    MaxSalaryRange: values.maximum,
    KeyResponsibilities:
      designation && designation.responsibilities === null && !values.responsibilities
        ? null
        : values.responsibilities,
  };
}
