// AttendancePolicyApi.js

import coreSettingsClient from "../../../api/axiosClientModule";

import {
  mapAttendancePolicyPayload,
} from "../mapper/AttendancePolicyMapper";

// API base path
const API = "/settings/AttendancePolicy";

// Common error message
export const getApiErrorMessage = (error) => {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.Message ||
    error?.response?.data?.title ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

// Extract API response
const unwrap = (response) => {
  return response?.data ?? response;
};

// =====================================================
// GET ALL ATTENDANCE POLICIES
// =====================================================

export const getAttendancePolicyList = async () => {
  const response = await coreSettingsClient.get(
    `${API}/GetAllAttendancePolicy`,
    {
      module: "attendance",
    }
  );

  const data = unwrap(response);

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.data)) return data.data;

  if (Array.isArray(data?.Data)) return data.Data;

  if (Array.isArray(data?.result)) return data.result;

  if (Array.isArray(data?.Result)) return data.Result;

  return [];
};

// =====================================================
// GET ATTENDANCE POLICY BY ENCRYPTED ID
// =====================================================

export const getAttendancePolicyById = async (
  encryptedId
) => {
  if (!encryptedId) {
    throw new Error("Encrypted policy ID is missing.");
  }

  const response = await coreSettingsClient.get(
    `${API}/GetAttendancePolicyByID/${encodeURIComponent(
      encryptedId
    )}`,
    {
      module: "attendance",
    }
  );

  return unwrap(response);
};

// =====================================================
// CREATE ATTENDANCE POLICY
// =====================================================

export const createAttendancePolicy = async (
  form
) => {
  const payload = mapAttendancePolicyPayload(form);

  const response = await coreSettingsClient.post(
    `${API}/CreateAttendancePolicy`,
    payload,
    {
      module: "attendance",
    }
  );

  return unwrap(response);
};

// =====================================================
// UPDATE ATTENDANCE POLICY
// =====================================================

export const updateAttendancePolicy = async (
  encryptedId,
  form
) => {
  if (!encryptedId) {
    throw new Error("Encrypted policy ID is missing.");
  }

  // Convert form data into API DTO
  const dto = mapAttendancePolicyPayload(form);

  // API expects EncryptedId and Dto
  const requestBody = {
    EncryptedId: encryptedId,
    Dto: dto,
  };

  const response = await coreSettingsClient.patch(
    `${API}/UpdateAttendancePolicy/${encodeURIComponent(
      encryptedId
    )}`,
    requestBody,
    {
      module: "attendance",
    }
  );

  return unwrap(response);
};

// =====================================================
// DELETE ATTENDANCE POLICY
// =====================================================

export const deleteAttendancePolicy = async (
  encryptedId
) => {
  if (!encryptedId) {
    throw new Error("Encrypted policy ID is missing.");
  }

  const response = await coreSettingsClient.patch(
    `${API}/DeleteAttendancePolicy/${encodeURIComponent(
      encryptedId
    )}`,
    {},
    {
      module: "attendance",
    }
  );

  return unwrap(response);
};

// =====================================================
// ORGANIZATION DROPDOWN API
// =====================================================

export const getOrganisationList = async () => {
  const response = await coreSettingsClient.get(
    "/Organization/GetOrganisationList",
    {
      module: "coreSettings",
    }
  );

  return unwrap(response);
};

// =====================================================
// ENTITY DROPDOWN API
// =====================================================

export const getEntityList = async () => {
  const response = await coreSettingsClient.get(
    "/Entity/GetEntityList",
    {
      module: "coreSettings",
    }
  );

  return unwrap(response);
};