import { apiClient } from '@/core/api/apiClient';
import { useAuthStore } from '@/core/auth/authStore';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import {
  mapSubEntityRecord,
  mapSaveSubEntityRequest,
} from '@/admin/mappers/core-settings/subentityMapper';
import { validateChildUnitSaveResponse } from '@/admin/mappers/core-settings/coresettingMapper';

export async function getSubEntityById({ encryptedId, signal, ...scope }) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('The sub-entity has no encrypted ID in the organization structure.');
  }
  const { data } = await apiClient.get(
    `/core-settings/SubEntity/GetSubEntityByID/${encodeURIComponent(encryptedId)}`,
    { withCredentials: false, signal },
  );
  return mapSubEntityRecord(data, scope);
}

export async function saveSubEntity(unit) {
  const { data } = await apiClient.post(
    '/core-settings/SubEntity/CreateSubEntity',
    mapSaveSubEntityRequest({
      ...unit,
      ...getSessionAuditFields(useAuthStore.getState().user),
    }),
    { withCredentials: false },
  );
  return validateChildUnitSaveResponse(data);
}
