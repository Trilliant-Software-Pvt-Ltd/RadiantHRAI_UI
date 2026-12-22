import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCompanyByGstin } from '@/admin/services/core-settings/coresettingApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useGstinLookup() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { key } = useLocation();
  const queryKey = tenantQueryKey('gst-company', [key]);
  const { mutate, isPending, error } = useMutation({
    mutationKey: queryKey,
    mutationFn: getCompanyByGstin,
    gcTime: 0,
  });

  function lookup({ gstin }) {
    mutate(gstin, {
      onSuccess(company) {
        window.sessionStorage.removeItem('organizationManualEntry');
        client.setQueryData(queryKey, company);
        navigate('/core-settings/organization/confirm', { state: { lookupKey: key } });
      },
    });
  }

  return { lookup, isPending, error };
}

export function useGstinCompany() {
  const { state } = useLocation();
  return useQuery({
    queryKey: tenantQueryKey('gst-company', [state?.lookupKey]),
    queryFn: skipToken,
  }).data;
}
