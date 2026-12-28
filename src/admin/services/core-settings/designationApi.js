import { apiClient } from '@/core/api/apiClient';
import {
  mapDesignationCreateRequest,
  mapDesignationDropdown,
} from '@/admin/mappers/core-settings/designationMapper';

export async function getDesignationDropdown(name, { signal } = {}) {
  const { data } = await apiClient.post(
    '/payroll/Dropdown/GetDropdowns',
    { Names: [name] },
    { signal, withCredentials: false },
  );
  return mapDesignationDropdown(data, name);
}

export async function createDesignation({ values, audit }) {
  const { data } = await apiClient.post(
    '/core-settings/Designation/CreateDesignation',
    mapDesignationCreateRequest(values, audit),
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
