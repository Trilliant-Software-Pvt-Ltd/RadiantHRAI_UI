import { apiClient } from '@/core/api/apiClient';
import { useAuthStore } from '@/core/auth/authStore';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';

import {
  mapCreateEntityRequest,
  mapUpdateEntityRequest,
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

const deleteRoutes = {
  Entity: '/core-settings/Entity/DeleteEntity',
  'Sub-entity': '/core-settings/SubEntity/DeleteSubEntity',
  Cell: '/core-settings/Cell/DeleteCell',
};

export async function deleteUnit({ kind, encryptedId }) {
  const route = deleteRoutes[kind];
  if (!route) throw new Error('Unsupported unit type for deletion.');
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error(`The ${kind.toLowerCase()} has no valid encrypted ID.`);
  }
  const { data } = await apiClient.patch(`${route}/${encodeURIComponent(encryptedId)}`, undefined, {
    withCredentials: false,
  });
  if (data?.Icon === 'error') {
    throw new Error(
      typeof data.Message === 'string' && data.Message.trim()
        ? data.Message
        : `${kind} deletion was rejected.`,
    );
  }
  if (data?.Icon !== 'success' || typeof data.Message !== 'string' || !data.Message.trim()) {
    throw new Error(`${kind} deletion was not confirmed. Check the unit list before retrying.`);
  }
}
