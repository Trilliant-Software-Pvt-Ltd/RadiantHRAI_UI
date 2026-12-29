import { useMutation, useQuery } from '@tanstack/react-query';
import {
  getAccessModules,
  getAccessScreens,
  updateFormAccess,
} from '@/admin/services/authorization/moduleAccessApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { useAuthStore } from '@/core/auth/authStore';
import { useTenantStore } from '@/core/tenant/tenantStore';

function useScope() {
  useAuthStore((state) => state.user);
  useAuthStore((state) => state.sessionGeneration);
  useTenantStore((state) => state.tenantId);
}

export function useRoleModules(roleId, enabled) {
  useScope();
  const validRole = Number.isSafeInteger(roleId) && roleId > 0;
  return useQuery({
    queryKey: tenantQueryKey('role-modules', [roleId]),
    queryFn: ({ signal }) => getAccessModules(roleId, { signal }),
    enabled: enabled && validRole,
    retry: false,
  });
}

export function useRoleModuleScreens(roleId, moduleId, enabled) {
  useScope();
  const validRole = Number.isSafeInteger(roleId) && roleId > 0;
  const validModule = Number.isSafeInteger(moduleId) && moduleId > 0;
  return useQuery({
    queryKey: tenantQueryKey('role-module-screens', [roleId, moduleId]),
    queryFn: ({ signal }) => getAccessScreens(roleId, moduleId, { signal }),
    enabled: enabled && validRole && validModule,
    retry: false,
  });
}

export function useSaveModuleAccess() {
  return useMutation({ mutationFn: updateFormAccess, retry: false });
}
