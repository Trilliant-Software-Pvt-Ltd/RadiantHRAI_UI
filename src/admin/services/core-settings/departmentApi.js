import { apiClient } from '@/core/api/apiClient';
import {
  mapDepartments,
  mapDepartmentEntities,
  mapDepartmentSaveRequest,
} from '@/admin/mappers/core-settings/departmentMapper';

export async function getAllDepartments({ signal } = {}) {
  const { data } = await apiClient.get('/core-settings/Department/GetAllDepartment', {
    signal,
    withCredentials: false,
  });
  return mapDepartments(data);
}

export async function getDepartmentEntities({ signal } = {}) {
  const { data } = await apiClient.get('/core-settings/Entity/GetAllEntity', {
    signal,
    withCredentials: false,
  });
  return mapDepartmentEntities(data);
}

export async function saveDepartment(request) {
  const { data } = await apiClient.post(
    '/core-settings/Department/CreateDepartment',
    mapDepartmentSaveRequest(request),
    { withCredentials: false },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The department save was rejected.',
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error('Department save was not confirmed. Check the list before retrying.');
  }
}
