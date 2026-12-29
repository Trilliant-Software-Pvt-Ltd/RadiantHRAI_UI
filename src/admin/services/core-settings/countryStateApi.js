import { apiClient } from '@/core/api/apiClient';


import {
  mapCountries,
  mapCountryDetails,
  mapSaveCountryRequest,
  mapStates,
  mapStateDetails,
  mapCountryOptions,
  mapSaveStateRequest,
} from '@/admin/mappers/core-settings/countryStateMapper';

import { useAuthStore } from '@/core/auth/authStore';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';

export async function getAllCountries({ signal } = {}) {
  const { data } = await apiClient.get(
    '/core-settings/Country/GetAllCountrys',
    {
      signal,
      withCredentials: false,
    },
  );

  return mapCountries(data);
}

//Get by id
export async function getCountryById(encryptedId, { signal } = {}) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('A valid country ID is required.');
  }

  const { data } = await apiClient.get(
    `/core-settings/Country/GetCountryByID/${encodeURIComponent(encryptedId)}`,
    {
      signal,
      withCredentials: false,
    },
  );

  return mapCountryDetails(data);
}

// Create / Update country
export async function saveCountry(country, encryptedId = '') {
  const user = useAuthStore.getState().user;

  const countryWithAudit = {
    ...country,
    ...getSessionAuditFields(user),
  };

  const payload = mapSaveCountryRequest(countryWithAudit, encryptedId);

  const { data } = await apiClient.post(
    '/core-settings/Country/CreateCountry',
    payload,
    {
      withCredentials: false,
    },
  );

  return data;
}

//state list
export async function getAllStates({ signal } = {}) {
  const { data } = await apiClient.get(
    '/core-settings/State/GetAllState',
    {
      signal,
      withCredentials: false,
    },
  );

  return mapStates(data);
}

// Get State by ID
export async function getStateById(encryptedId, { signal } = {}) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('A valid state ID is required.');
  }

  const { data } = await apiClient.get(
    `/core-settings/State/GetStateByID/${encodeURIComponent(encryptedId)}`,
    {
      signal,
      withCredentials: false,
    },
  );

  return mapStateDetails(data);
}

//country dropdown
export async function getCountryOptions({ signal } = {}) {
  const { data } = await apiClient.get(
    '/core-settings/Country/GetCountryList',
    { signal, withCredentials: false },
  );

  return mapCountryOptions(data);
}

// Create / Update State
export async function saveState(state, encryptedId = '') {
  const user = useAuthStore.getState().user;

  const stateWithAudit = {
    ...state,
    ...getSessionAuditFields(user),
  };

  const payload = mapSaveStateRequest(stateWithAudit, encryptedId);

  console.log('Selected country ID:', state.countryId);
  console.log('Mapped country ID:', payload.RDHR0000XId);
  console.log('Complete API payload:', payload);

  const { data } = await apiClient.post(
    '/core-settings/State/CreateState',
    payload,
    { withCredentials: false },
  );

  return data;
}

//DELETE COUNTRY AND STATE

export async function deleteCountry(encryptedId) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('A valid country ID is required.');
  }

  const { data } = await apiClient.patch(
    `/core-settings/Country/DeleteCountry/${encodeURIComponent(encryptedId)}`,
    null,
    { withCredentials: false },
  );

  return data;
}

export async function deleteState(encryptedId) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('A valid state ID is required.');
  }

  const { data } = await apiClient.patch(
    `/core-settings/State/DeleteState/${encodeURIComponent(encryptedId)}`,
    null,
    { withCredentials: false },
  );

  return data;
}

