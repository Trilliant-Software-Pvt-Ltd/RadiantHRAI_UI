import { apiClient } from '@/core/api/apiClient';
import {
  mapAccessModules,
  mapAccessScreens,
  mapUpdateAccessRequest,
} from '@/admin/mappers/authorization/moduleAccessMapper';

export async function getAccessModules(roleId, { signal } = {}) {
  const { data } = await apiClient.get(`/authorization/Menu/GetAllModules/${roleId}`, {
    signal,
    withCredentials: false,
  });
  return mapAccessModules(data);
}

export async function getAccessScreens(roleId, moduleId, { signal } = {}) {
  const { data } = await apiClient.get(`/authorization/Menu/GetScreenByID/${moduleId}`, {
    params: { RoleId: roleId },
    signal,
    withCredentials: false,
  });
  return mapAccessScreens(data);
}

export async function updateFormAccess(request) {
  const { data } = await apiClient.patch(
    '/authorization/Menu/UpdateFormAccess',
    mapUpdateAccessRequest(request),
    { withCredentials: false },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The access change was rejected.',
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error('The access save was not confirmed. Refresh before retrying.');
  }
  return data.Message;
}
