import { apiClient } from '@/core/api/apiClient';
import {
  mapCreateOrganizationRequest,
  mapGstinCompany,
  mapOrganizationProfile,
  mapUpdateOrganizationRequest,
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

export async function getOrganizationProfile(selectedOrganization, { signal } = {}) {
  const encryptedId = selectedOrganization?.encryptedId;
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('Select an organization with an encrypted ID.');
  }
  const { data } = await apiClient.get(
    `/core-settings/Organization/GetOrganizationByID/${encodeURIComponent(encryptedId)}`,
    { withCredentials: false, signal },
  );
  return mapOrganizationProfile(data, selectedOrganization);
}

export async function updateOrganization({ encryptedId, values, dirtyFields }) {
  const form = mapUpdateOrganizationRequest(encryptedId, values, dirtyFields);
  const { data } = await apiClient.post('/core-settings/Organization/CreateOrganization', form, {
    withCredentials: false,
  });
  validateCreateOrganizationResponse(data, 'update');
}

export const getOrganizationStructure = async (encryptedId, { signal } = {}) => {
  try {
    let url = 'core-settings/SetupOverview/GetOrganizationStructure';
    if (encryptedId !== undefined) {
      if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
        throw new Error('Select an organization with an encrypted ID.');
      }
      url += `/${encodeURIComponent(encryptedId)}`;
    }
    const { data } = await apiClient.get(url, {
      withCredentials: false,
      ...(signal ? { signal } : {}),
    });

    if (!Array.isArray(data?.organizations)) {
      throw new Error('Invalid organization structure response.');
    }
    return data.organizations;
  } catch (error) {
    if (error?.code !== 'REQUEST_CANCELLED') {
      console.error('Get Organization Structure API Error:', error);
    }
    throw error;
  }
};

export const getAllOrganization = async () => {
  try {
    const { data } = await apiClient.get('/core-settings/Organization/GetAllOrganization', {
      withCredentials: false,
    });

    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Get All Organization API Error:', error);
    throw error;
  }
};

export async function getOrganisationList() {
  const { data } = await apiClient.get('/core-settings/Organization/GetOrganisationList', {
    withCredentials: false,
  });
  if (!Array.isArray(data)) {
    throw new Error('Invalid organization dropdown response.');
  }
  return data;
}