import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveSubEntity } from '@/admin/services/core-settings/subentityApi';
import { saveCell } from '@/admin/services/core-settings/cellApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useSaveChildUnit() {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationKey: tenantQueryKey('save-child-unit'),
    mutationFn: ({ kind, unit }) => {
      if (kind === 'subEntity') return saveSubEntity(unit);
      if (kind === 'cell') return saveCell(unit);
      throw new Error('Unsupported unit type.');
    },
    retry: false,
    gcTime: 0,
    onSuccess: (_message, { kind, unit }) => {
      if (unit.encryptedId) {
        return client.invalidateQueries({
          queryKey: tenantQueryKey(`${kind}-record`, [unit.organizationId, unit.recordId]),
        });
      }
    },
  });
  return { save: mutation.mutateAsync };
}
