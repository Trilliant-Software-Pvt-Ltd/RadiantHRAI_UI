import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getOrganizationProfile,
  updateOrganization,
} from '@/admin/services/core-settings/coresettingApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useOrganizationProfile(selectedOrganization, enabled) {
  const encryptedId = selectedOrganization?.encryptedId;
  return useQuery({
    queryKey: tenantQueryKey('organization-profile', [encryptedId, selectedOrganization?.id]),
    queryFn: ({ signal }) => getOrganizationProfile(selectedOrganization, { signal }),
    enabled: enabled && typeof encryptedId === 'string' && Boolean(encryptedId.trim()),
    retry: false,
    gcTime: 0,
  });
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateOrganization,
    mutationKey: tenantQueryKey('update-organization'),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: tenantQueryKey('organization-structure') }),
  });
}
