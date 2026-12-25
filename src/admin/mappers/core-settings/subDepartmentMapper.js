export function mapSubDepartmentCreateRequest({ departmentId, values, audit }) {
  if (!Number.isSafeInteger(departmentId) || departmentId <= 0) {
    throw new Error(
      'The selected department is missing a valid numeric ID. Refresh the department list.',
    );
  }
  return {
    IsDeactivated: false,
    CreatedByUser: audit.createdByUser,
    CreatedDate: new Date().toISOString(),
    SourceID: audit.sourceId,
    RDHR0000XVName: values.name,
    RDHR0000XIId: departmentId,
  };
}
