import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getSubDepartmentById,
  saveSubDepartment,
} from '@/admin/services/core-settings/subDepartmentApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { storeSelectedDepartment } from '@/admin/feature/core-settings/hooks/useDepartmentList';

export function useSubDepartmentDetail(encryptedId, departmentId) {
  return useQuery({
    queryKey: tenantQueryKey('sub-department-detail', [encryptedId, departmentId]),
    queryFn: ({ signal }) => getSubDepartmentById(encryptedId, departmentId, { signal }),
    staleTime: 0,
    retry: false,
  });
}

export function useSaveSubDepartment(department) {
  const departmentId = department.numericId;
  const client = useQueryClient();
  const detailKey = tenantQueryKey('department-detail', [department.id]);
  return useMutation({
    mutationKey: tenantQueryKey('save-sub-department', [departmentId]),
    mutationFn: ({ values, encryptedId, deactivated }) => {
      storeSelectedDepartment(department);
      return saveSubDepartment({
        departmentId,
        encryptedId,
        deactivated,
        values,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      });
    },
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey: detailKey }),
  });
}
