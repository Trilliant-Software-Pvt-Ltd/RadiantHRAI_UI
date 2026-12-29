import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getAllDepartments,
  getDepartmentById,
  getDepartmentEntities,
  saveDepartment,
  deleteDepartment,
} from '@/admin/services/core-settings/departmentApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { logApplicationError } from '@/core/logging/logger';
import { dropdownQueryKey } from '@/admin/feature/common/hooks/useDropdown';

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

export function clearStoredDepartment(encryptedId) {
  try {
    const key = JSON.stringify(tenantQueryKey('selected-department'));
    const stored = window.localStorage.getItem(key);
    if (stored && JSON.parse(stored)?.RDHR0000XIID_Encrypted === encryptedId) {
      window.localStorage.removeItem(key);
    }
  } catch {
    logApplicationError({
      code: 'DEPARTMENT_SELECTION_STORAGE_FAILED',
      operation: 'clearStoredDepartment',
    });
    throw new Error('The saved department selection could not be cleared.');
  }
}

export function useDepartmentList() {
  return useQuery({
    queryKey: tenantQueryKey('departments'),
    queryFn: ({ signal }) => getAllDepartments({ signal }),
    retry: false,
  });
}

export function useDepartmentDetail(encryptedId) {
  return useQuery({
    queryKey: tenantQueryKey('department-detail', [encryptedId]),
    queryFn: ({ signal }) => getDepartmentById(encryptedId, { signal }),
    enabled: Boolean(encryptedId),
    staleTime: 0,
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
  const detailKey = tenantQueryKey('department-detail');
  return useMutation({
    mutationKey: tenantQueryKey('save-department'),
    mutationFn: (request) =>
      saveDepartment({
        ...request,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      }),
    retry: false,
    onSuccess: (_, request) =>
      Promise.all([
        client.invalidateQueries({ queryKey }),
        ...(request.encryptedId
          ? [client.invalidateQueries({ queryKey: [...detailKey, request.encryptedId] })]
          : []),
      ]),
  });
}

export function useDeleteDepartment() {
  const client = useQueryClient();
  const queryKey = tenantQueryKey('departments');
  const detailKey = tenantQueryKey('department-detail');
  const dropdownKey = dropdownQueryKey('Department');
  return useMutation({
    mutationKey: tenantQueryKey('delete-department'),
    mutationFn: deleteDepartment,
    retry: false,
    onSuccess: (_, encryptedId) =>
      Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({
          queryKey: [...detailKey, encryptedId],
          exact: true,
          refetchType: 'none',
        }),
        client.invalidateQueries({
          queryKey: dropdownKey,
        }),
      ]),
  });
}
