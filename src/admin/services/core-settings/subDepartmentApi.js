import { apiClient } from '@/core/api/apiClient';
import {
  mapSubDepartmentDetail,
  mapSubDepartmentSaveRequest,
} from '@/admin/mappers/core-settings/subDepartmentMapper';

export async function getSubDepartmentById(encryptedId, departmentId, { signal } = {}) {
  const { data } = await apiClient.get(
    `/core-settings/SubDepartment/GetSubDepartmentByID/${encodeURIComponent(encryptedId)}`,
    { signal, withCredentials: false },
  );
  return mapSubDepartmentDetail(data, encryptedId, departmentId);
}

export async function saveSubDepartment(request) {
  const { data } = await apiClient.post(
    '/core-settings/SubDepartment/CreateSubDepartment',
    mapSubDepartmentSaveRequest(request),
    { withCredentials: false, errorMessageField: 'Message' },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The sub-department save was rejected.',
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error(
      'Sub-department save was not confirmed. Check with your administrator before retrying.',
    );
  }
  return data.Message;
}
