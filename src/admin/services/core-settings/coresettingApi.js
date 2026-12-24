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

export const getOrganizationStructure = async () => {
  try {
    const { data } = await apiClient.get("core-settings/SetupOverview/GetOrganizationStructure",
      {withCredentials: false,}
    );

    return data?.organizations ?? [];
  } catch (error) {
    console.error("Get Organization Structure API Error:", error);
    throw error;
  }
};




export const getAllOrganization = async () => {
  try {
    const { data } = await apiClient.get(
      "/core-settings/Organization/GetAllOrganization",
      {
        withCredentials: false,
      }
    );

    if (!Array.isArray(data)) {
      throw new Error('Invalid organization list response.');
    }
    return data;

  } catch (error) {
    console.error("Get All Organization API Error:", error);
    throw error;
  }
};


