
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import {
  getAllCountries,
  getCountryById,
  saveCountry,
  getAllStates,
  getStateById,
  getCountryOptions,
  saveState,
  deleteCountry,
deleteState,
} from '@/admin/services/core-settings/countryStateApi';

import { tenantQueryKey } from '@/core/tenant/queryKeys';

export function useCountryList() {
  return useQuery({
    queryKey: tenantQueryKey('countries'),

    queryFn: ({ signal }) =>
      getAllCountries({ signal }),

    retry: false,
  });
}

//get by id
export function useCountryById(encryptedId) {
  return useQuery({
    queryKey: tenantQueryKey('country', [encryptedId]),

    queryFn: ({ signal }) =>
      getCountryById(encryptedId, { signal }),

    enabled: Boolean(encryptedId),

    retry: false,
  });
}


// Create / Update country
export function useSaveCountry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ country, encryptedId = '' }) =>
      saveCountry(country, encryptedId),

    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: tenantQueryKey('countries'),
      });

      if (variables.encryptedId) {
        queryClient.invalidateQueries({
          queryKey: tenantQueryKey('country', [variables.encryptedId]),
        });
      }

      queryClient.invalidateQueries({
        queryKey: tenantQueryKey('country-options'),
      });
    },

    retry: false,
  });
}

// State list
export function useStateList() {
  return useQuery({
    queryKey: tenantQueryKey('states'),

    queryFn: ({ signal }) =>
      getAllStates({ signal }),

    retry: false,
  });
}

// State Get By ID
export function useStateById(encryptedId) {
  return useQuery({
    queryKey: tenantQueryKey('state', [encryptedId]),

    queryFn: ({ signal }) =>
      getStateById(encryptedId, { signal }),

    enabled: Boolean(encryptedId),

    retry: false,
  });
}

// Country dropdown options for State form
export function useCountryOptions() {
  return useQuery({
    queryKey: tenantQueryKey('country-options'),
    queryFn: ({ signal }) => getCountryOptions({ signal }),
    retry: false,
  });
}

// Create / Update State
export function useSaveState() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ state, encryptedId = '' }) =>
      saveState(state, encryptedId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: tenantQueryKey('states'),
      });
    },
    retry: false,
  });
}




// Delete Country
export function useDeleteCountry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (encryptedId) => deleteCountry(encryptedId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: tenantQueryKey('countries'),
      });

      queryClient.invalidateQueries({
        queryKey: tenantQueryKey('country-options'),
      });
    },

    retry: false,
  });
}

// Delete State
export function useDeleteState() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (encryptedId) => deleteState(encryptedId),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: tenantQueryKey('states'),
      });
    },

    retry: false,
  });
}
