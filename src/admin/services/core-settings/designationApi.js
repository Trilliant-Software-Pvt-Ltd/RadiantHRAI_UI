import { apiClient } from '@/core/api/apiClient';
import {
  mapDesignationCreateRequest,
  mapDesignationDropdown,
  mapDesignationList,
} from '@/admin/mappers/core-settings/designationMapper';

export async function getAllDesignations({ signal } = {}) {
  const { data } = await apiClient.get('/core-settings/Designation/GetAllDesignation', {
    signal,
    withCredentials: false,
  });
  return mapDesignationList(data);
}

export async function getDesignationDropdown(name, { signal } = {}) {
  const { data } = await apiClient.post(
    '/payroll/Dropdown/GetDropdowns',
    { Names: [name] },
    { signal, withCredentials: false },
  );
  return mapDesignationDropdown(data, name);
}

export async function createDesignation({ values, audit, designation }) {
  const { data } = await apiClient.post(
    '/core-settings/Designation/CreateDesignation',
    mapDesignationCreateRequest(values, audit, designation),
    { withCredentials: false },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The designation save was rejected.',
    );
  }

  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error('Designation save was not confirmed. Check before retrying.');
  }
}

export async function deleteDesignation(encryptedId) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('The designation has no valid encrypted ID.');
  }
  const { data } = await apiClient.patch(
    `/core-settings/Designation/DeleteDesignation/${encodeURIComponent(encryptedId)}`,
    undefined,
    { withCredentials: false },
  );
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : 'The designation deletion was rejected.',
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error('Designation deletion was not confirmed. Check before retrying.');
  }
}
