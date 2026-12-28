import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteGrade, getAllGrades, saveGrade } from '@/admin/services/core-settings/gradeApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';

export function useGradeList() {
  return useQuery({
    queryKey: tenantQueryKey('grades'),
    queryFn: ({ signal }) => getAllGrades({ signal }),
    retry: false,
  });
}

export function useSaveGrade() {
  const client = useQueryClient();
  const queryKey = tenantQueryKey('grades');
  return useMutation({
    mutationKey: tenantQueryKey('save-grade'),
    mutationFn: (request) =>
      saveGrade({
        ...request,
        audit: getSessionAuditFields(useAuthStore.getState().user),
      }),
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
}

export function useDeleteGrade() {
  const client = useQueryClient();
  const queryKey = tenantQueryKey('grades');
  return useMutation({
    mutationKey: tenantQueryKey('delete-grade'),
    mutationFn: deleteGrade,
    retry: false,
    onSuccess: () => client.invalidateQueries({ queryKey }),
  });
}
