import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSubMenus } from '@/admin/services/authorization/menuApi';
import { getScreenRoute } from '@/admin/feature/core-settings/data/screenRoutes';
import { getSessionNavigation } from '@/core/auth/sessionProfile';
import { useAuthStore } from '@/core/auth/authStore';
import { useTenantStore } from '@/core/tenant/tenantStore';
import { tenantQueryKey } from '@/core/tenant/queryKeys';

// "Core Setting" and "/core-settings/..." both become "coresetting".
export const menuSlug = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/s$/, '');

const subMenuQuery = (roleId, menuId) => ({
  queryKey: tenantQueryKey('sub-menus', [roleId, menuId]),
  queryFn: ({ signal }) => getSubMenus(roleId, menuId, { signal }),
  retry: false,
});

export function useNavigationMenu() {
  const user = useAuthStore((state) => state.user);
  useAuthStore((state) => state.sessionGeneration);
  useTenantStore((state) => state.tenantId);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [selection, setSelection] = useState(null);
  const latestRequest = useRef(0);
  const { roleId, menus } = getSessionNavigation(user);

  const routeSlug = menuSlug(pathname.split('/')[1] ?? '');
  const selectedMenu =
    selection?.pathname === pathname ? menus.find((menu) => menu.id === selection.id) : undefined;
  const currentMenu = selectedMenu ?? menus.find((menu) => menuSlug(menu.name) === routeSlug);
  const menuId = (currentMenu ?? menus[0])?.id;

  const query = useQuery({
    ...subMenuQuery(roleId, menuId),
    enabled: Boolean(roleId && menuId),
  });

  const openMenu = async (menu) => {
    const request = ++latestRequest.current;
    setSelection({ id: menu.id, pathname });
    if (!roleId) return;
    let items;
    try {
      items = await client.fetchQuery(subMenuQuery(roleId, menu.id));
    } catch {
      return; // The observed query shows the error and offers a retry.
    }
    const to = items.map((item) => getScreenRoute(item.screenName)).find(Boolean);
    if (to && request === latestRequest.current) {
      setSelection({ id: menu.id, pathname: to });
      navigate(to);
    }
  };

  return {
    menus,
    activeMenuId: currentMenu?.id,
    openMenu,
    items: (query.data ?? []).map((item) => {
      const to = getScreenRoute(item.screenName);
      return { id: item.id, label: item.label, to, match: to?.split('/').pop() };
    }),
    loading: query.isLoading,
    error: query.error,
    unavailable: !roleId || !menus.length,
    retry: () => query.refetch(),
  };
}
