import { apiClient } from '@/core/api/apiClient';
import { mapSubMenus } from '@/admin/mappers/authorization/menuMapper';

export async function getSubMenus(roleId, menuId, { signal } = {}) {
  const { data } = await apiClient.get(`/authorization/Menu/GetMenuByID/${menuId}`, {
    params: { RoleId: roleId },
    signal,
    withCredentials: false,
  });
  return mapSubMenus(data);
}
