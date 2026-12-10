
import coreSettingsClient from "../../api/axiosClientModule";

// Organization API
export const getOrganisationList = async () => {
  return await coreSettingsClient.get(
    "/Organization/GetOrganisationList",
    { module: "coreSettings" }
  );
};

// All Entities API
export const getEntityList = async () => {
  return await coreSettingsClient.get(
    "/Entity/GetEntityList",
    { module: "coreSettings" }
  );
};

// Get Entities By Organization ID
export const getEntitiesByOrganizationId = async (
  organizationId,
  employeeId
) => {
  return await coreSettingsClient.get(
    "/common/dropdowns/EntitiesByID",
    {
      module: "coreSettings",
      params: {
        organizationId,
        employeeId,
      },
    }
  );
};
