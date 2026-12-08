
import coreSettingsClient from "../../../api/axiosClientModule";

/* =========================================================
   GET ALL SHIFT GROUPS
========================================================= */

export const getAllShiftGroup = async () => {
  const response = await coreSettingsClient.get(
    "/settings/ShiftGroup/GetAllShiftGroup",
    {
      module: "attendance",
    }
  );

  return response.data;
};

/* =========================================================
   GET SHIFT GROUP BY ENCRYPTED ID
========================================================= */

export const getShiftGroupById = async (encryptedId) => {
  if (!encryptedId) {
    throw new Error("Encrypted Shift Group ID is required.");
  }

  const response = await coreSettingsClient.get(
    `/settings/ShiftGroup/GetShiftGroupByID/${encodeURIComponent(
      encryptedId
    )}`,
    {
      module: "attendance",
    }
  );

  return response.data;
};

/* =========================================================
   CREATE SHIFT GROUP
========================================================= */

export const createShiftGroup = async (payload) => {
  if (!payload) {
    throw new Error("Shift Group payload is required.");
  }

  const response = await coreSettingsClient.post(
    "/settings/ShiftGroup/CreateShiftGroup",
    payload,
    {
      module: "attendance",
    }
  );

  return response.data;
};

/* =========================================================
   UPDATE SHIFT GROUP
========================================================= */

export const updateShiftGroup = async (encryptedId, dto) => {
  if (!encryptedId) {
    throw new Error("Encrypted Shift Group ID is required.");
  }

  if (!dto) {
    throw new Error("Shift Group update payload is required.");
  }

  const requestBody = {
    EncryptedId: encryptedId,
    Dto: dto,
  };

  const response = await coreSettingsClient.patch(
    `/settings/ShiftGroup/UpdateShiftGroup/${encodeURIComponent(
      encryptedId
    )}`,
    requestBody,
    {
      module: "attendance",
    }
  );

  return response.data;
};

/* =========================================================
   DELETE SHIFT GROUP
========================================================= */

export const deleteShiftGroup = async (encryptedId) => {
  if (!encryptedId) {
    throw new Error("Encrypted Shift Group ID is required.");
  }

  const response = await coreSettingsClient.patch(
    `/settings/ShiftGroup/DeleteShiftGroup/${encodeURIComponent(
      encryptedId
    )}`,
    null,
    {
      module: "attendance",
    }
  );

  return response.data;
};

/* =========================================================
  GET SHIFTS BY GROUP TYPE
========================================================= */
export const getShiftsByGroupType = async (groupType) => {
  if (!groupType) {
    throw new Error("Group Type is required.");
  }

  const response = await coreSettingsClient.get(
    `/settings/ShiftGroup/GetShiftListByWorkMode/${encodeURIComponent(groupType)}`,
    {
      module: "attendance",
    }
  );

  return response.data;
};
