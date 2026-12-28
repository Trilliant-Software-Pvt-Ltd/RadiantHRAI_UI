import { useMutation, useQuery } from '@tanstack/react-query';
import {
  createDesignation,
  getDesignationDropdown,
} from '@/admin/services/core-settings/designationApi';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useDesignationDropdown(name) {
  return useQuery({
    queryKey: tenantQueryKey('designation-dropdown', [name]),
    queryFn: ({ signal }) => getDesignationDropdown(name, { signal }),
    retry: false,
  });
}

export function useCreateDesignation() {
  return useMutation({
    mutationKey: tenantQueryKey('create-designation'),
    mutationFn: (values) =>
      createDesignation({
        values,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      }),
    retry: false,
  });
}
