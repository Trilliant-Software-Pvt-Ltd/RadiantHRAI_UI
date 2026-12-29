import { useMutation, useQuery } from '@tanstack/react-query';
import {
  createRole,
  deleteRole,
  getRoles,
  updateRole,
} from '@/admin/services/authorization/roleApi';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useRoleList() {
  return useQuery({
    queryKey: tenantQueryKey('roles'),
    queryFn: ({ signal }) => getRoles({ signal }),
    retry: false,
  });
}

export function useCreateRole() {
  return useMutation({
    mutationKey: tenantQueryKey('create-role'),
    mutationFn: (values) =>
      createRole({ values, audit: getSessionAuditFields(useAuthStore.getState().user) }),
    retry: false,
  });
}

export function useUpdateRole() {
  return useMutation({
    mutationKey: tenantQueryKey('update-role'),
    mutationFn: ({ roleId, values }) =>
      updateRole({ roleId, values, audit: getSessionAuditFields(useAuthStore.getState().user) }),
    retry: false,
  });
}

export function useDeleteRole() {
  return useMutation({
    mutationKey: tenantQueryKey('delete-role'),
    mutationFn: deleteRole,
    retry: false,
  });
}
