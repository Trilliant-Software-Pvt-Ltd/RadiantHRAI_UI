import { useQuery } from '@tanstack/react-query';
import { getDropdown } from '@/admin/services/common/dropdownApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function dropdownQueryKey(name) {
  return tenantQueryKey('designation-dropdown', [name]);
}

export function useDropdown(name) {
  return useQuery({
    queryKey: dropdownQueryKey(name),
    queryFn: ({ signal }) => getDropdown(name, { signal }),
    retry: false,
  });
}
