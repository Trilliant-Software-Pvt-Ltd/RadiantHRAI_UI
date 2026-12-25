import { apiClient } from '@/core/api/apiClient';
import { mapSubDepartmentCreateRequest } from '@/admin/mappers/core-settings/subDepartmentMapper';

export async function createSubDepartment(request) {
  const { data } = await apiClient.post(
    '/core-settings/SubDepartment/CreateSubDepartment',
    mapSubDepartmentCreateRequest(request),
    { withCredentials: false },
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
}
