import { apiClient } from '@/core/api/apiClient';
import { useAuthStore } from '@/core/auth/authStore';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';

import {
  mapCreateEntityRequest,
  mapUpdateEntityRequest,
  mapDeleteEntityRequest,
  validateCreateEntityResponse,
  mapEntityRecord,
} from '@/admin/mappers/core-settings/entityMapper';

export async function getEntityById({ encryptedId, organizationId, recordId, signal }) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('The entity has no encrypted ID in the organization structure.');
  }
  const { data } = await apiClient.get(
    `/core-settings/Entity/GetEntityByID/${encodeURIComponent(encryptedId)}`,
    { withCredentials: false, signal },
  );
  return mapEntityRecord(data, { organizationId, recordId });
}

// CREATE ENTITY
export async function createEntity(entity) {
  const form = mapCreateEntityRequest({
    ...entity,
    ...getSessionAuditFields(useAuthStore.getState().user),
  });
  const { data } = await apiClient.post('/core-settings/Entity/CreateEntity', form, {
    withCredentials: false,
  });

  return validateCreateEntityResponse(data);
}

// UPDATE ENTITY
export async function updateEntity(entity) {
  const form = mapUpdateEntityRequest({
    ...entity,
    ...getSessionAuditFields(useAuthStore.getState().user),
  });

  const { data } = await apiClient.post('/core-settings/Entity/CreateEntity', form, {
    withCredentials: false,
  });

  return validateCreateEntityResponse(data);
}

// DELETE ENTITY
export async function deleteEntity(entityId) {
  const form = mapDeleteEntityRequest(entityId);
  const { data } = await apiClient.post('/core-settings/Entity/DeleteEntity', form, {
    withCredentials: false,
  });
  return data;
}
