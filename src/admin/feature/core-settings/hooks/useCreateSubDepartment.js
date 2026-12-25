import { useMutation } from '@tanstack/react-query';
import { createSubDepartment } from '@/admin/services/core-settings/subDepartmentApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { storeSelectedDepartment } from '@/admin/feature/core-settings/hooks/useDepartmentList';

export function useCreateSubDepartment(department) {
  const departmentId = department.numericId;
  return useMutation({
    mutationKey: tenantQueryKey('create-sub-department', [departmentId]),
    mutationFn: (values) => {
      storeSelectedDepartment(department);
      return createSubDepartment({
        departmentId,
        values,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      });
    },
    retry: false,
  });
}
