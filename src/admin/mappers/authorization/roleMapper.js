export function mapRoles(data) {
  if (!Array.isArray(data)) throw new Error('Invalid role list response.');
  const ids = new Set();
  return data.map((record) => {
    if (
      !Number.isSafeInteger(record?.RDHR0000LIVID) ||
      record.RDHR0000LIVID <= 0 ||
      ids.has(record.RDHR0000LIVID) ||
      typeof record.RDHR0000LIVName !== 'string' ||
      !record.RDHR0000LIVName.trim() ||
      typeof record.RDHR0000LIVDescription !== 'string' ||
      !Number.isSafeInteger(record.EmployeeCount) ||
      record.EmployeeCount < 0 ||
      typeof record.IsDeactivated !== 'boolean' ||
      typeof record.RDHR0000LIVPermission !== 'boolean'
    ) {
      throw new Error('Invalid role list response.');
    }
    ids.add(record.RDHR0000LIVID);
    return {
      id: record.RDHR0000LIVID,
      name: record.RDHR0000LIVName,
      description: record.RDHR0000LIVDescription,
      employeeCount: record.EmployeeCount,
      active: !record.IsDeactivated,
      permissionEnabled: record.RDHR0000LIVPermission,
    };
  });
}

export function mapCreateRoleRequest({ values, audit }) {
  return {
    CreatedByUser: audit.createdByUser,
    SourceID: audit.sourceId,
    RDHR0000LIVName: values.name,
    RDHR0000LIVDescription: values.description,
    RDHR0000LIVPermission: values.active,
  };
}

export function mapUpdateRoleRequest({ roleId, values, audit }) {
  return {
    RoleId: roleId,
    Dto: mapCreateRoleRequest({ values, audit }),
  };
}

export function mapRoleUsers(data) {
  if (!Array.isArray(data)) throw new Error('Invalid employee list response.');
  const ids = new Set();
  return data.map((record) => {
    if (
      !Number.isSafeInteger(record?.EmployeeId) ||
      record.EmployeeId <= 0 ||
      ids.has(record.EmployeeId) ||
      typeof record.EmployeeName !== 'string' ||
      !record.EmployeeName.trim() ||
      ![0, 1].includes(record.IsAssigned)
    ) {
      throw new Error('Invalid employee list response.');
    }
    ids.add(record.EmployeeId);
    return {
      id: record.EmployeeId,
      name: record.EmployeeName,
      roleName: typeof record.RoleName === 'string' ? record.RoleName : '',
      assigned: record.IsAssigned === 1,
    };
  });
}

export function mapAssignEmployeesRequest({ roleId, employeeIds }) {
  return { RoleID: roleId, EmployeeIDs: employeeIds };
}

export function mapRolePermissionRequest({ roleId, permission }) {
  if (typeof permission !== 'boolean') throw new Error('Select a valid role permission.');
  return { RoleID: roleId, Permission: permission };
}
