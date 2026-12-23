import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCompanyByGstin } from '@/admin/services/core-settings/coresettingApi';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useGstinLookup(gstin) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { key } = useLocation();
  const { data, isFetching, error, refetch } = useQuery({
    queryKey: tenantQueryKey('gst-lookup', [key, gstin]),
    queryFn: gstin ? () => getCompanyByGstin(gstin) : skipToken,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });
  const company = !isFetching && !error ? data : undefined;

  function confirm() {
    if (!company) return;
    window.sessionStorage.removeItem('organizationManualEntry');
    client.setQueryData(tenantQueryKey('gst-company', [key]), {
      ...company,
      gstNumber: company.gstNumber || gstin,
    });
    navigate('/core-settings/organization/confirm', { state: { lookupKey: key } });
  }

  return { company, confirm, isFetching, error, refetch };
}

export function useGstinCompany() {
  const { state } = useLocation();
  return useQuery({
    queryKey: tenantQueryKey('gst-company', [state?.lookupKey]),
    queryFn: skipToken,
  }).data;
}

export function useCreatedGstinProfile() {
  return useQuery({
    queryKey: tenantQueryKey('created-gst-profile'),
    queryFn: skipToken,
    gcTime: Infinity,
  }).data;
}
