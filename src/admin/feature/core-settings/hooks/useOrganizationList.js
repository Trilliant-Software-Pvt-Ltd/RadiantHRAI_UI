import { useState, useEffect, useCallback } from 'react';

import { getOrganisationList } from '@/admin/services/core-settings/coresettingApi';
import { mapOrganizationSelection } from '@/admin/mappers/core-settings/coresettingMapper';

export const useOrganizationList = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrganization, setSelectedOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrganizations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getOrganisationList();

      setOrganizations(response);

      setSelectedOrganization((previous) => {
        const encryptedId = mapOrganizationSelection(previous)?.encryptedId;
        if (encryptedId) {
          const existing = response.find(
            (item) => mapOrganizationSelection(item).encryptedId === encryptedId,
          );
          if (existing) return existing;
        }
        if (previous?.RDHR0000IID != null) {
          const existing = response.find((item) => item.RDHR0000IID === previous.RDHR0000IID);

          if (existing) return existing;
        }

        return response[0] ?? null;
      });
    } catch (err) {
      console.error('Organization List Error:', err);

      setError(err?.response?.data?.message || err.message || 'Failed to load organizations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrganizations();
  }, [fetchOrganizations]);

  const selectOrganization = useCallback((organization) => {
    setSelectedOrganization(organization);
  }, []);

  return {
    organizations,
    selectedOrganization,
    selectedOrganizationDetails: mapOrganizationSelection(selectedOrganization),
    loading,
    error,
    selectOrganization,
    refreshOrganizations: fetchOrganizations,
  };
};
