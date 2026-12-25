import { useMutation, useQuery } from '@tanstack/react-query';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { createScreen, getModules, getScreens } from '@/admin/services/menu-builder/menuBuilderApi';

export function useMenuBuilder() {
  const modules = useQuery({
    queryKey: tenantQueryKey('menu-builder-modules'),
    queryFn: getModules,
    retry: false,
  });
  const screens = useQuery({
    queryKey: tenantQueryKey('menu-builder-screens'),
    queryFn: getScreens,
    retry: false,
  });
  const create = useMutation({
    mutationFn: createScreen,
    retry: false,
  });

  return { modules, screens, create };
}
