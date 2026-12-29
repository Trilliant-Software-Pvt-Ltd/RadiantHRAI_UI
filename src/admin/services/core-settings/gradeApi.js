import { apiClient } from '@/core/api/apiClient';
import { mapGrades, mapGradeSaveRequest } from '@/admin/mappers/core-settings/gradeMapper';

export async function getAllGrades({ signal } = {}) {
  const { data } = await apiClient.get('/core-settings/Grade/GetAllGrade', {
    signal,
    withCredentials: false,
  });
  return mapGrades(data);
}

export async function saveGrade(request) {
  const { data } = await apiClient.post(
    '/core-settings/Grade/CreateGrade',
    mapGradeSaveRequest(request),
    { withCredentials: false, errorMessageField: 'Message' },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The grade save was rejected.',
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error('Grade save was not confirmed. Check the list before retrying.');
  }
  return data.Message;
}

export async function deleteGrade(encryptedId) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('Select a grade with a valid encrypted ID before deleting.');
  }
  const { data } = await apiClient.patch(
    `/core-settings/Grade/DeleteGrade/${encodeURIComponent(encryptedId)}`,
    undefined,
    { withCredentials: false },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The grade deletion was rejected.',
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error('Grade deletion was not confirmed. Check the list before retrying.');
  }
  return data.Message;
}
