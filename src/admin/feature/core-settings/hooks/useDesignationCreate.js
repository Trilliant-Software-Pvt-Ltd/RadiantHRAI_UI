import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createDesignation,
  deleteDesignation,
  getAllDesignations,
  getDesignationDropdown,
} from '@/admin/services/core-settings/designationApi';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useDesignationList() {
  return useQuery({
    queryKey: tenantQueryKey('designations'),
    queryFn: ({ signal }) => getAllDesignations({ signal }),
    retry: false,
  });
}

export function useDesignationDropdown(name) {
  return useQuery({
    queryKey: tenantQueryKey('designation-dropdown', [name]),
    queryFn: ({ signal }) => getDesignationDropdown(name, { signal }),
    retry: false,
  });
}

export function useCreateDesignation() {
  const client = useQueryClient();
  const queryKey = tenantQueryKey('designations');
  return useMutation({
    mutationKey: tenantQueryKey('create-designation'),
    mutationFn: ({ values, designation }) =>
      createDesignation({
        values,
        designation,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      }),
    retry: false,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: tenantQueryKey('grades') }),
      ]),
  });
}

export function useDeleteDesignation() {
  const client = useQueryClient();
  const queryKey = tenantQueryKey('designations');
  return useMutation({
    mutationKey: tenantQueryKey('delete-designation'),
    mutationFn: deleteDesignation,
    retry: false,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: tenantQueryKey('grades') }),
      ]),
  });
}
