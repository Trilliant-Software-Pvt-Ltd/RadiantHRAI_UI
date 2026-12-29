import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getEntityById } from '@/admin/services/core-settings/entityApi';
import { getSubEntityById } from '@/admin/services/core-settings/subentityApi';
import { getCellById } from '@/admin/services/core-settings/cellApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { logApplicationError } from '@/core/logging/logger';
import { useToast } from '@/shared/components/feedback/useToast';

const loaders = { entity: getEntityById, subEntity: getSubEntityById, cell: getCellById };
const forms = { Entity: 'entity', 'Sub-entity': 'subEntity', Cell: 'cell' };

function getUnitRequest(organizationId, node, { entityId, subEntityId } = {}) {
  const kind = forms[node?.kind] ?? 'entity';
  const label = node?.kind?.toLowerCase() ?? 'entity';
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
  return {
    valid,
    label,
    queryKey,
    storageKey: `radiant:${kind}-edit:${JSON.stringify(queryKey)}`,
    queryFn: ({ signal }) =>
      loaders[kind]({
        encryptedId: node.encryptedId,
        recordId: node.recordId,
        organizationId,
        entityId,
        subEntityId,
        signal,
      }),
  };
}

function readEditRecord(storageKey, record, label) {
  let stored;
  try {
    stored = JSON.parse(window.localStorage.getItem(storageKey));
  } catch {
    throw new Error(`Could not read ${label} details from browser storage. Reload before editing.`);
  }
  if (JSON.stringify(stored) !== JSON.stringify(record)) {
    throw new Error(
      `Stored ${label} details no longer match. Collapse and reopen the ${label} before editing.`,
    );
  }
  return stored;
}

export function useUnitRecord(organizationId, node, { entityId, subEntityId } = {}) {
  const { showToast } = useToast();
  const client = useQueryClient();
  const request = getUnitRequest(organizationId, node, { entityId, subEntityId });
  const { valid, label, queryKey, storageKey } = request;
  const title = node?.kind ?? 'Entity';
  const query = useQuery({
    queryKey,
    queryFn: valid ? request.queryFn : skipToken,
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
    return readEditRecord(storageKey, record, label);
  }

  async function loadRecordForEdit(targetOrganizationId, targetNode, scope) {
    const target = getUnitRequest(targetOrganizationId, targetNode, scope);
    if (!target.valid) {
      throw new Error(
        `This ${target.label} is missing a valid ID or encrypted ID in the organization structure.`,
      );
    }
    return client.fetchQuery({
      queryKey: target.queryKey,
      queryFn: target.queryFn,
      staleTime: Infinity,
      retry: false,
    });
  }

  function prepareRecordForEdit(targetOrganizationId, targetNode, recordToEdit, scope) {
    const target = getUnitRequest(targetOrganizationId, targetNode, scope);
    try {
      window.localStorage.setItem(target.storageKey, JSON.stringify(recordToEdit));
    } catch {
      throw new Error(
        `${targetNode.kind} details could not be stored for editing. Browser storage may be full or disabled.`,
      );
    }
    return readEditRecord(target.storageKey, recordToEdit, target.label);
  }

  return {
    record,
    getRecordForEdit,
    loadRecordForEdit,
    prepareRecordForEdit,
    loading: query.isFetching,
    error:
      node && !valid
        ? `This ${label} is missing a valid ID or encrypted ID in the organization structure.`
        : (query.error?.message ?? null),
    refresh: query.refetch,
  };
}
