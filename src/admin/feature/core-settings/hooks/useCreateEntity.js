import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { createEntity } from '@/admin/services/core-settings/entityApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useCreateEntity() {
  const inFlight = useRef(false);
  const client = useQueryClient();
  const mutation = useMutation({
    mutationKey: tenantQueryKey('create-entity'),
    mutationFn: createEntity,
    retry: false,
    gcTime: 0,
    onSuccess: (_title, entity) => {
      if (entity.encryptedId) {
        return client.invalidateQueries({
          queryKey: tenantQueryKey('entity-record', [entity.organizationId, entity.recordId]),
        });
      }
    },
  });

  function beginSave() {
    if (inFlight.current) return false;
    inFlight.current = true;
    return true;
  }

  function endSave() {
    inFlight.current = false;
  }

  return { create: mutation.mutateAsync, beginSave, endSave };
}
