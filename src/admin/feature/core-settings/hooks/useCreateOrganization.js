import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createOrganization } from '@/admin/services/core-settings/coresettingApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useCreateOrganization() {
  const navigate = useNavigate();
  const { mutate, isPending, error } = useMutation({
    mutationKey: tenantQueryKey('create-organization'),
    mutationFn: createOrganization,
    gcTime: 0,
    retry: false,
  });

  function create(company, onSuccess) {
    mutate(company, {
      onSuccess:
        onSuccess ??
        (() =>
          navigate('/core-settings/organization/done', {
            replace: true,
            state: { created: true },
          })),
    });
  }

  return { create, isPending, error };
}
