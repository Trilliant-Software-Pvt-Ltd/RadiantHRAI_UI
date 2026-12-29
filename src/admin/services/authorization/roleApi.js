import { apiClient } from '@/core/api/apiClient';
import {
  mapCreateRoleRequest,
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
