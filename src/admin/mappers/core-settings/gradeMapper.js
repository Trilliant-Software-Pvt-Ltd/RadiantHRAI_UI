export function mapGrades(data) {
  if (!Array.isArray(data)) throw new Error('Invalid grade list response.');
  const ids = new Set();
  return data.map((record) => {
    const rawCount = record?.DesignationCount;
    if (
      !record ||
      typeof record.RDHR0000XVIIID_Encrypted !== 'string' ||
      !record.RDHR0000XVIIID_Encrypted.trim() ||
      ids.has(record.RDHR0000XVIIID_Encrypted) ||
      typeof record.RDHR0000XVIIName !== 'string' ||
      !record.RDHR0000XVIIName.trim() ||
      typeof record.RDHR0000XVIIDescription !== 'string' ||
      (rawCount != null &&
        (typeof rawCount !== 'string' ||
          !/^\d+$/.test(rawCount) ||
          !Number.isSafeInteger(Number(rawCount))))
    ) {
      throw new Error('Invalid grade list response.');
    }

    ids.add(record.RDHR0000XVIIID_Encrypted);
    return {
      id: record.RDHR0000XVIIID_Encrypted,
      name: record.RDHR0000XVIIName,
      description: record.RDHR0000XVIIDescription,
      designationCount: rawCount == null ? null : Number(rawCount),
    };
  });
}

export function mapGradeSaveRequest({ encryptedId, values, audit }) {
  if (encryptedId !== null && (typeof encryptedId !== 'string' || !encryptedId.trim())) {
    throw new Error('Select a grade with a valid encrypted ID before updating.');
  }
  return {
    RDHR0000XVIIID_Encrypted: encryptedId,
    IsDeactivated: false,
    CreatedByUser: audit.createdByUser,
    CreatedDate: new Date().toISOString(),
    SourceID: audit.sourceId,
    RDHR0000XVIIName: values.name,
    RDHR0000XVIIDescription: values.description,
  };
}
