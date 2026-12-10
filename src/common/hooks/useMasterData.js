
import { useEffect, useState } from "react";

import {
  getOrganisationList,
  getEntityList,
} from "../services/masterDataApi";

// Shared cache
let masterDataCache = null;
let masterDataPromise = null;

export const useMasterData = () => {
  const [data, setData] = useState(
    masterDataCache || {
      organizationOptions: [],
      entityOptions: [],
    }
  );

  const [loading, setLoading] = useState(!masterDataCache);

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      try {
        if (!masterDataCache) {
          if (!masterDataPromise) {
            masterDataPromise = Promise.all([
              getOrganisationList(),
              getEntityList(),
            ]).then(([orgResponse, entityResponse]) => {

              const orgData =
                orgResponse?.data?.data ??
                orgResponse?.data ??
                orgResponse ?? [];

              const entityData =
                entityResponse?.data?.data ??
                entityResponse?.data ??
                entityResponse ?? [];

              masterDataCache = {
                organizationOptions: (
                  Array.isArray(orgData) ? orgData : []
                ).map((item) => ({
                  value: String(item.RDHR0000IID),
                  label: item.RDHR0000IName,
                })),

                entityOptions: (
                  Array.isArray(entityData) ? entityData : []
                ).map((item) => ({
                  value: String(item.RDHR0000IIID),
                  label: item.RDHR0000IIName,
                })),
              };

              return masterDataCache;
            }).catch((error) => {
              masterDataPromise = null;
              throw error;
            });
          }

          await masterDataPromise;
        }

        if (active) {
          setData(masterDataCache);
        }

      } catch (error) {
        console.error("Master data error:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, []);

  return {
    ...data,
    loading,
  };
};
