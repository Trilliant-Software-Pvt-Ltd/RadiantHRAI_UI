export function mapSubDepartmentDetail(record, encryptedId, departmentId) {
  if (
    !record ||
    record.RDHR0000XVID_Encrypted !== encryptedId ||
    record.RDHR0000XIId !== departmentId ||
    typeof record.RDHR0000XVName !== 'string' ||
    !record.RDHR0000XVName.trim() ||
    (record.IsDeactivated != null && typeof record.IsDeactivated !== 'boolean')
  ) {
    throw new Error('Invalid sub-department details response.');
  }
  return {
    id: encryptedId,
    name: record.RDHR0000XVName,
    deactivated: record.IsDeactivated ?? null,
  };
}

export function mapSubDepartmentSaveRequest({
  departmentId,
  encryptedId,
  deactivated,
  values,
  audit,
}) {
  if (!Number.isSafeInteger(departmentId) || departmentId <= 0) {
    throw new Error(
      'The selected department is missing a valid numeric ID. Refresh the department list.',
    );
  }
  if (encryptedId != null && (typeof encryptedId !== 'string' || !encryptedId.trim())) {
    throw new Error('Select a sub-department with a valid encrypted ID before updating.');
  }
  if (encryptedId != null && deactivated != null && typeof deactivated !== 'boolean') {
    throw new Error('Invalid sub-department status.');
  }
  return {
    ...(encryptedId != null ? { RDHR0000XVID_Encrypted: encryptedId } : {}),
    ...(encryptedId == null
      ? { IsDeactivated: false }
      : deactivated == null
        ? {}
        : { IsDeactivated: deactivated }),
    CreatedByUser: audit.createdByUser,
    CreatedDate: new Date().toISOString(),
    SourceID: audit.sourceId,
    RDHR0000XVName: values.name,
    RDHR0000XIId: departmentId,
  };
}
