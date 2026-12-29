import { apiClient } from '@/core/api/apiClient';
import { mapDropdown } from '@/admin/mappers/common/dropdownMapper';

export async function getDropdown(name, { signal } = {}) {
  const { data } = await apiClient.post(
    '/payroll/Dropdown/GetDropdowns',
    { Names: [name] },
    { signal, withCredentials: false },
  );
  return mapDropdown(data, name);
}
