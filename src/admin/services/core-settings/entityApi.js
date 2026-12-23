
import apiClient from "@/admin/services/apiClient";

import {
  mapCreateEntityRequest,
  mapUpdateEntityRequest,
  mapDeleteEntityRequest,
} from "@/admin/mappers/core-settings/entityMapper";

// CREATE ENTITY
export async function createEntity(entity) {
  const form = mapCreateEntityRequest(entity);
  const { data } = await apiClient.post("/core-settings/Entity/CreateEntity",
    form,
    {
      withCredentials: false,
    }
  );

  return data;
}

// UPDATE ENTITY
export async function updateEntity(entity) {
  const form = mapUpdateEntityRequest(entity);

  const { data } = await apiClient.post(
    "/core-settings/Entity/UpdateEntity",
    form,
    {
      withCredentials: false,
    }
  );

  return data;
}

// DELETE ENTITY
export async function deleteEntity(entityId) {
  const form = mapDeleteEntityRequest(entityId);
  const { data } = await apiClient.post(
    "/core-settings/Entity/DeleteEntity",
    form,
    {
      withCredentials: false,
    }
  );
  return data;
}
