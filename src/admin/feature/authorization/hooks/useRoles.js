import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  assignRoleEmployees,
  createRole,
  deleteRole,
  getRoleUsers,
  getRoles,
  updateRole,
  updateRolePermission,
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

export function useRoleUsers(roleId, enabled) {
  return useQuery({
    queryKey: tenantQueryKey('role-users', [roleId]),
    queryFn: ({ signal }) => getRoleUsers(roleId, { signal }),
    enabled: enabled && Number.isSafeInteger(roleId) && roleId > 0,
    retry: false,
  });
}

export function useAssignRoleEmployees() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: tenantQueryKey('assign-role-employees'),
    mutationFn: assignRoleEmployees,
    retry: false,
    onSuccess: (_message, { employeeIds, queryKey }) => {
      const assigned = new Set(employeeIds);
      client.setQueryData(queryKey, (users) =>
        users?.map((user) => ({ ...user, assigned: assigned.has(user.id) })),
      );
    },
  });
}

export function useRefreshRoleUsers() {
  const client = useQueryClient();
  // Saving one role can move employees out of others, so every role's list is stale.
  return (queryKey) =>
    client.invalidateQueries({ queryKey: queryKey.slice(0, -1) }, { throwOnError: true });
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

export function useUpdateRolePermission() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: tenantQueryKey('update-role-permission'),
    mutationFn: updateRolePermission,
    retry: false,
    onSuccess: (_message, { roleId, permission, queryKey }) => {
      client.setQueryData(queryKey, (roles) =>
        roles?.map((role) =>
          role.id === roleId ? { ...role, permissionEnabled: permission } : role,
        ),
      );
    },
  });
}
