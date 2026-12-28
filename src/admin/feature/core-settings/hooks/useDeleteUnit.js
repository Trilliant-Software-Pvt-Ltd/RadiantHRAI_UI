import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteUnit } from '@/admin/services/core-settings/entityApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useDeleteUnit() {
  const client = useQueryClient();
  const recordKeys = ['entity-record', 'subEntity-record', 'cell-record'].map((key) =>
    tenantQueryKey(key),
  );
  const mutation = useMutation({
    mutationKey: tenantQueryKey('delete-unit'),
    mutationFn: deleteUnit,
    retry: false,
    onSuccess: (_, { organizationId }) =>
      Promise.all(
        recordKeys.map((key) =>
          client.invalidateQueries({
            queryKey: [...key, organizationId],
            refetchType: 'none',
          }),
        ),
      ),
  });
  return { remove: mutation.mutateAsync };
}
