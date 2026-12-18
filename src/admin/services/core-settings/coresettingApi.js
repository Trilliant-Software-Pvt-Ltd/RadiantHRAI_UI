import { apiClient } from '@/core/api/apiClient';
import {
  mapCreateOrganizationRequest,
  mapGstinCompany,
  validateCreateOrganizationResponse,
} from '@/admin/mappers/core-settings/coresettingMapper';

export async function getCompanyByGstin(gstin) {
  const { data } = await apiClient.get('/core-settings/GST/GetCompanyByGSTIN', {
    params: { gstin },
    withCredentials: false,
  });
  return mapGstinCompany(data, gstin);
}

export async function createOrganization(company) {
  const form = mapCreateOrganizationRequest(company);
  const { data } = await apiClient.post('/core-settings/Organization/CreateOrganization', form, {
    withCredentials: false,
  });
  validateCreateOrganizationResponse(data);
}
