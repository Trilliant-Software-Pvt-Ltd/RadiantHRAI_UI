import { apiClient } from '@/core/api/apiClient';
import { useAuthStore } from '@/core/auth/authStore';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { mapCellRecord, mapSaveCellRequest } from '@/admin/mappers/core-settings/cellMapper';
import { validateChildUnitSaveResponse } from '@/admin/mappers/core-settings/coresettingMapper';

export async function getCellById({ encryptedId, signal, ...scope }) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('The cell has no encrypted ID in the organization structure.');
  }
  const { data } = await apiClient.get(
    `/core-settings/Cell/GetCellByID/${encodeURIComponent(encryptedId)}`,
    { withCredentials: false, signal },
  );
  return mapCellRecord(data, scope);
}

export async function saveCell(unit) {
  const { data } = await apiClient.post(
    '/core-settings/Cell/CreateCell',
    mapSaveCellRequest({
      ...unit,
      ...getSessionAuditFields(useAuthStore.getState().user),
    }),
    {
      withCredentials: false,
      ...(unit.encryptedId != null ? { params: { encryptedId: unit.encryptedId } } : {}),
    },
  );
  return validateChildUnitSaveResponse(data);
}
