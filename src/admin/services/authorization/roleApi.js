import { apiClient } from '@/core/api/apiClient';
import {
  mapAssignEmployeesRequest,
  mapCreateRoleRequest,
  mapRolePermissionRequest,
  mapRoleUsers,
  mapRoles,
  mapUpdateRoleRequest,
} from '@/admin/mappers/authorization/roleMapper';

function validateRoleId(roleId) {
  if (!Number.isSafeInteger(roleId) || roleId <= 0) {
    throw new Error('Select a role with a valid ID.');
  }
}

function validateRoleResponse(data, action) {
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : `The role ${action} was rejected.`,
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error(`Role ${action} was not confirmed. Check the role list before retrying.`);
  }
}

export async function getRoles({ signal } = {}) {
  const { data } = await apiClient.get('/authorization/Menu/GetAllRole', {
    signal,
    withCredentials: false,
  });
  return mapRoles(data);
}

export async function createRole(request) {
  const { data } = await apiClient.post(
    '/authorization/Role/CreateRole',
    mapCreateRoleRequest(request),
    { withCredentials: false },
  );
  validateRoleResponse(data, 'creation');
}

export async function updateRole(request) {
  validateRoleId(request.roleId);
  const { data } = await apiClient.patch(
    `/authorization/Role/UpdateRole/${request.roleId}`,
    mapUpdateRoleRequest(request),
    { withCredentials: false },
  );
  validateRoleResponse(data, 'update');
}

export async function deleteRole(roleId) {
  validateRoleId(roleId);
  const { data } = await apiClient.patch(`/authorization/Role/DeleteRole/${roleId}`, undefined, {
    withCredentials: false,
  });
  validateRoleResponse(data, 'deletion');
}

export async function getRoleUsers(roleId, { signal } = {}) {
  validateRoleId(roleId);
  const { data } = await apiClient.get(`/authorization/UserAssigment/GetUsers/${roleId}`, {
    signal,
    withCredentials: false,
  });
  return mapRoleUsers(data);
}

export async function assignRoleEmployees(request) {
  validateRoleId(request.roleId);
  const { data } = await apiClient.patch(
    `/authorization/UserAssigment/AssignEmployees/${request.roleId}`,
    mapAssignEmployeesRequest(request),
    { withCredentials: false },
  );
  validateRoleResponse(data, 'employee assignment');
  return data.Message;
}

export async function updateRolePermission(request) {
  validateRoleId(request.roleId);
  const { data } = await apiClient.patch(
    `/authorization/UserAssigment/UpdatePermissions/${request.roleId}`,
    mapRolePermissionRequest(request),
    { withCredentials: false },
  );
  validateRoleResponse(data, 'permission update');
  return data.Message;
}
