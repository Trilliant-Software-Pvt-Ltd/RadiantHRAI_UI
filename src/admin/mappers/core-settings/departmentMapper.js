export function mapDepartments(data) {
  if (!Array.isArray(data)) throw new Error('Invalid department list response.');
  const ids = new Set();
  return data.map((record) => {
    if (
      !record ||
      typeof record.RDHR0000XIID_Encrypted !== 'string' ||
      !record.RDHR0000XIID_Encrypted.trim() ||
      ids.has(record.RDHR0000XIID_Encrypted) ||
      typeof record.RDHR0000XIName !== 'string' ||
      !record.RDHR0000XIName.trim() ||
      (record.IsDeactivated != null && typeof record.IsDeactivated !== 'boolean') ||
      (record.RDHR0000XIId != null &&
        (!Number.isSafeInteger(record.RDHR0000XIId) || record.RDHR0000XIId <= 0)) ||
      (record.DepartmentCode != null && typeof record.DepartmentCode !== 'string') ||
      (record.CostCenter != null && typeof record.CostCenter !== 'string') ||
      (record.RDHR0000IIID != null &&
        (!Number.isSafeInteger(record.RDHR0000IIID) || record.RDHR0000IIID < 0)) ||
      (record.HeadOfDepartment != null &&
        (typeof record.HeadOfDepartment !== 'number' || !Number.isFinite(record.HeadOfDepartment)))
    ) {
      throw new Error('Invalid department list response.');
    }
    ids.add(record.RDHR0000XIID_Encrypted);
    return {
      id: record.RDHR0000XIID_Encrypted,
      numericId: record.RDHR0000XIId ?? null,
      name: record.RDHR0000XIName,
      code: record.DepartmentCode ?? '',
      costCenter: record.CostCenter ?? '',
      headId: record.HeadOfDepartment ?? null,
      deactivated: record.IsDeactivated ?? null,
      entityId: record.RDHR0000IIID ?? null,
    };
  });
}

export function mapDepartmentDetail(record, encryptedId) {
  const rawId = record?.RDHR0000XIID;
  const numericId = typeof rawId === 'string' && /^\d+$/.test(rawId) ? Number(rawId) : rawId;
  if (
    !record ||
    record.RDHR0000XIID_Encrypted !== encryptedId ||
    !Number.isSafeInteger(numericId) ||
    numericId <= 0 ||
    typeof record.RDHR0000XIName !== 'string' ||
    !record.RDHR0000XIName.trim() ||
    (record.IsDeactivated != null && typeof record.IsDeactivated !== 'boolean') ||
    (record.DepartmentCode != null && typeof record.DepartmentCode !== 'string') ||
    (record.CostCenter != null && typeof record.CostCenter !== 'string') ||
    (record.HeadOfDepartment != null &&
      (typeof record.HeadOfDepartment !== 'number' || !Number.isFinite(record.HeadOfDepartment))) ||
    !Array.isArray(record.SubDepartments)
  ) {
    throw new Error('Invalid department details response.');
  }
  const ids = new Set();
  const subDepartments = record.SubDepartments.map((subDepartment) => {
    const id = subDepartment?.RDHR0000XVID_Encrypted;
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      ids.has(id) ||
      typeof subDepartment.RDHR0000XVName !== 'string' ||
      !subDepartment.RDHR0000XVName.trim() ||
      subDepartment.RDHR0000XIId !== numericId
    ) {
      throw new Error('Invalid department details response.');
    }
    ids.add(id);
    return { id, name: subDepartment.RDHR0000XVName, people: 0 };
  });
  return {
    id: encryptedId,
    numericId,
    name: record.RDHR0000XIName,
    code: record.DepartmentCode ?? '',
    costCenter: record.CostCenter ?? '',
    headId: record.HeadOfDepartment ?? null,
    deactivated: record.IsDeactivated ?? null,
    subDepartments,
  };
}

export function mapDepartmentEntities(data) {
  if (!Array.isArray(data)) throw new Error('Invalid entity dropdown response.');
  const ids = new Set();
  return data.map((record) => {
    if (
      !record ||
      !Number.isSafeInteger(record.RDHR0000IIID) ||
      record.RDHR0000IIID <= 0 ||
      ids.has(record.RDHR0000IIID) ||
      typeof record.RDHR0000IIName !== 'string' ||
      !record.RDHR0000IIName.trim()
    ) {
      throw new Error('Invalid entity dropdown response.');
    }
    ids.add(record.RDHR0000IIID);
    return { value: String(record.RDHR0000IIID), label: record.RDHR0000IIName };
  });
}

export function mapDepartmentSaveRequest({ encryptedId, deactivated, values, audit }) {
  if (encryptedId != null && (typeof encryptedId !== 'string' || !encryptedId.trim())) {
    throw new Error('Select a department with an encrypted ID before updating.');
  }
  return {
    ...(encryptedId != null ? { RDHR0000XIID_Encrypted: encryptedId } : {}),
    ...(deactivated != null ? { IsDeactivated: deactivated } : {}),
    RDHR0000XIName: values.name,
    DepartmentCode: values.code,
    CostCenter: values.costCenter,
    HeadOfDepartment: values.headId,
    CreatedByUser: audit.createdByUser,
    CreatedDate: new Date().toISOString(),
    SourceID: audit.sourceId,
  };
}
