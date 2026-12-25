import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAllDepartments,
  getDepartmentEntities,
  saveDepartment,
} from '@/admin/services/core-settings/departmentApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { logApplicationError } from '@/core/logging/logger';

export function storeSelectedDepartment(department) {
  try {
    window.localStorage.setItem(
      JSON.stringify(tenantQueryKey('selected-department')),
      JSON.stringify({
        RDHR0000XIID_Encrypted: department.id,
        RDHR0000XIId: department.numericId,
      }),
    );
  } catch {
    logApplicationError({
      code: 'DEPARTMENT_SELECTION_STORAGE_FAILED',
      operation: 'storeSelectedDepartment',
    });
    throw new Error(
      'The selected department could not be stored. Enable local storage and try again.',
    );
  }
}

export function useDepartmentList() {
  return useQuery({
    queryKey: tenantQueryKey('departments'),
    queryFn: ({ signal }) => getAllDepartments({ signal }),
    retry: false,
  });
}

export function useDepartmentEntities() {
  return useQuery({
    queryKey: tenantQueryKey('department-entities'),
    queryFn: ({ signal }) => getDepartmentEntities({ signal }),
    retry: false,
  });
}

export function useSaveDepartment() {
  const client = useQueryClient();
  const queryKey = tenantQueryKey('departments');
  return useMutation({
    mutationKey: tenantQueryKey('save-department'),
    mutationFn: (request) =>
      saveDepartment({
        ...request,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      }),
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
}
