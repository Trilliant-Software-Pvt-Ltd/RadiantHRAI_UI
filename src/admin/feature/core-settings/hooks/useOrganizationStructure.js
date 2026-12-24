import { useQuery } from '@tanstack/react-query';
import { getOrganizationStructure } from '@/admin/services/core-settings/coresettingApi';
import { mapOrganizationStructure } from '@/admin/mappers/core-settings/coresettingMapper';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

const emptyStructure = [];

export function useOrganizationStructure(encryptedId) {
  const enabled =
    encryptedId === undefined || (typeof encryptedId === 'string' && Boolean(encryptedId.trim()));
  const query = useQuery({
    queryKey: tenantQueryKey(
      'organization-structure',
      encryptedId === undefined ? ['all'] : ['organization', encryptedId],
    ),
    queryFn: ({ signal }) => getOrganizationStructure(encryptedId, { signal }),
    select: mapOrganizationStructure,
    enabled,
    staleTime: 0,
    retry: false,
  });

  async function refreshOrganizationStructure() {
    if (!enabled) return null;
    const result = await query.refetch();
    return result.isError ? null : result.data;
  }

  return {
    organizationUnits: !enabled || query.isError ? emptyStructure : (query.data ?? emptyStructure),
    loading: query.isFetching,
    error: !enabled
      ? 'Select an organization with an encrypted ID to load its units.'
      : (query.error?.message ?? null),
    refreshOrganizationStructure,
  };
}
