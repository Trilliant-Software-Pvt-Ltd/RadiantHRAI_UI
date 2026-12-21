import { useState, useEffect, useCallback } from "react";

import {
  getOrganizationStructure,
} from "../../../services/core-settings/coresettingApi";

import {
  mapOrganizationStructure,
} from "../../../mappers/core-settings/coresettingMapper";

export const useOrganizationStructure = () => {
  const [organizationUnits, setOrganizationUnits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchOrganizationStructure = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await getOrganizationStructure();

      const mappedData = mapOrganizationStructure(response);

      setOrganizationUnits(mappedData);

      console.log("Organization Structure:", mappedData);

    } catch (err) {
      console.error(err);

      setError(
        err?.response?.data?.message ||
        err.message ||
        "Failed to load organization structure"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrganizationStructure();
  }, [fetchOrganizationStructure]);

  return {
    organizationUnits,
    loading,
    error,
    refreshOrganizationStructure: fetchOrganizationStructure,
  };
};