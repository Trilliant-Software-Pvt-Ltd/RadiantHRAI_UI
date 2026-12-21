
import { useState, useEffect, useCallback } from "react";

import {
  getAllOrganization,
} from "../../../services/core-settings/coresettingApi";

export const useOrganizationList = () => {
  const [organizations, setOrganizations] = useState([]);
  const [selectedOrganization, setSelectedOrganization] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchOrganizations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getAllOrganization();

      setOrganizations(response);

      setSelectedOrganization((previous) => {
        if (previous) {
          const existing = response.find(
            (item) =>
              item.RDHR0000IID === previous.RDHR0000IID
          );

          if (existing) return existing;
        }

        return response[0] ?? null;
      });

      console.log("Organization List:", response);

    } catch (err) {
      console.error("Organization List Error:", err);

      setError(
        err?.response?.data?.message ||
        err.message ||
        "Failed to load organizations"
      );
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
    loading,
    error,
    selectOrganization,
    refreshOrganizations: fetchOrganizations,
  };
};
