
import coreSettingsClient from "../../../api/axiosClientModule";

// IMPORT PAYLOAD MAPPERS
import {
  mapPunchMissingPayload,
  mapWorkFromHomePayload,
  mapOutDoorPayload,
} from "../mapper/AttendancePolicyMapper";

// ERROR MESSAGE
export const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.response?.data?.Message ||
  error?.response?.data?.title ||
  error?.message ||
  "Something went wrong. Please try again.";

// Alias for existing component import
export const getApiErrorMessage = getErrorMessage;

// CREATE PUNCH MISSING
export const createPunchMissingApi = async (formData) => {
  const payload = mapPunchMissingPayload(formData);

  const response = await coreSettingsClient.post(
    "/settings/PunchMissing/CreatePunchMissing",
    payload,
    { module: "attendance" }
  );

  return response.data;
};

// CREATE WORK FROM HOME
export const createWorkFromHomeApi = async (formData) => {
  const payload = mapWorkFromHomePayload(formData);

  const response = await coreSettingsClient.post(
    "/settings/WorkFromHome/CreateWorkFromHome",
    payload,
    { module: "attendance" }
  );

  return response.data;
};

// CREATE OUTDOOR
export const createOutDoorApi = async (formData) => {
  const payload = mapOutDoorPayload(formData);

  const response = await coreSettingsClient.post(
    "/settings/OutDoor/CreateOutDoor",
    payload,
    { module: "attendance" }
  );

  return response.data;
};

// SAVE ALL THREE POLICIES
export const createAttendancePolicyApi = async (formData) => {
  const punchMissing = await createPunchMissingApi(formData);

  const workFromHome = await createWorkFromHomeApi(formData);

  const outDoor = await createOutDoorApi(formData);

  return {
    success: true,
    punchMissing,
    workFromHome,
    outDoor,
  };
};


export const getAttendancePolicyList = async () => {
  return await coreSettingsClient.get(
    // "/settings/Attendance/GetOrganisationList",
     "/Organization/GetOrganisationList",
    { module: "coreSettings" }
  );
};


// ORGANIZATION LIST
export const getOrganisationList = async () => {
  const response = await coreSettingsClient.get(
    "/Organization/GetOrganisationList"
  );

  return response.data;
};

// ENTITY LIST
export const getEntityList = async () => {
  const response = await coreSettingsClient.get(
    "/Entity/GetEntityList"
  );

  return response.data;
};
