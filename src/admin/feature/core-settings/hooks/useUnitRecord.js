import { skipToken, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getEntityById } from '@/admin/services/core-settings/entityApi';
import { getSubEntityById } from '@/admin/services/core-settings/subentityApi';
import { getCellById } from '@/admin/services/core-settings/cellApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { logApplicationError } from '@/core/logging/logger';
import { useToast } from '@/shared/components/feedback/useToast';

const loaders = { entity: getEntityById, subEntity: getSubEntityById, cell: getCellById };
const forms = { Entity: 'entity', 'Sub-entity': 'subEntity', Cell: 'cell' };

export function useUnitRecord(organizationId, node, { entityId, subEntityId } = {}) {
  const { showToast } = useToast();
  const kind = forms[node?.kind] ?? 'entity';
  const label = node?.kind?.toLowerCase() ?? 'entity';
  const title = node?.kind ?? 'Entity';
  const valid =
    node &&
    typeof node.encryptedId === 'string' &&
    Boolean(node.encryptedId.trim()) &&
    typeof node.recordId === 'number' &&
    Number.isFinite(node.recordId) &&
    typeof organizationId === 'number' &&
    Number.isFinite(organizationId) &&
    (kind === 'entity' || (typeof entityId === 'number' && Number.isFinite(entityId))) &&
    (kind !== 'cell' || (typeof subEntityId === 'number' && Number.isFinite(subEntityId)));
  const queryKey = tenantQueryKey(`${kind}-record`, [organizationId, node?.recordId]);
  const storageKey = `radiant:${kind}-edit:${JSON.stringify(queryKey)}`;
  const query = useQuery({
    queryKey,
    queryFn: valid
      ? ({ signal }) =>
          loaders[kind]({
            encryptedId: node.encryptedId,
            recordId: node.recordId,
            organizationId,
            entityId,
            subEntityId,
            signal,
          })
      : skipToken,
    staleTime: Infinity,
    retry: false,
  });
  const record = valid && !query.isError ? (query.data ?? null) : null;

  useEffect(() => {
    if (!record || query.isFetching) return undefined;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(record));
    } catch {
      showToast({
        type: 'error',
        title: `${title} details could not be stored for editing.`,
        description: 'Browser storage may be full or disabled. Viewing is still available.',
      });
    }
    return () => {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        logApplicationError({
          operation: 'clearUnitEditStorage',
          code: 'UNIT_STORAGE_CLEANUP_FAILED',
        });
      }
    };
  }, [record, query.isFetching, storageKey, showToast, title]);

  function getRecordForEdit() {
    if (!record || query.isFetching || query.isError) {
      throw new Error(`Load this ${label} successfully before editing.`);
    }
    let stored;
    try {
      stored = JSON.parse(window.localStorage.getItem(storageKey));
    } catch {
      throw new Error(
        `Could not read ${label} details from browser storage. Reload before editing.`,
      );
    }
    if (JSON.stringify(stored) !== JSON.stringify(record)) {
      throw new Error(
        `Stored ${label} details no longer match. Collapse and reopen the ${label} before editing.`,
      );
    }
    return stored;
  }

  return {
    record,
    getRecordForEdit,
    loading: query.isFetching,
    error:
      node && !valid
        ? `This ${label} is missing a valid ID or encrypted ID in the organization structure.`
        : (query.error?.message ?? null),
    refresh: query.refetch,
  };
}
