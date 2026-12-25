import { apiClient } from '@/core/api/apiClient';
import {
  mapCreateScreenRequest,
  mapModules,
  mapScreens,
  validateCreateScreenResponse,
} from '@/admin/mappers/menu-builder/menuBuilderMapper';

export async function getModules({ signal } = {}) {
  const { data } = await apiClient.get('/authorization/Menu/GetAllModulesList', { signal });
  return mapModules(data);
}

export async function getScreens({ signal } = {}) {
  const { data } = await apiClient.get('/screen-config/ScreenConfig/GetAllScreenConfig', {
    signal,
  });
  return mapScreens(data);
}

export async function createScreen(values) {
  const { data } = await apiClient.post(
    '/screen-config/ScreenConfig/CreateScreenConfig',
    mapCreateScreenRequest(values),
  );
  validateCreateScreenResponse(data);
}
