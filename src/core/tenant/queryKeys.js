import { useTenantStore } from '@/core/tenant/tenantStore';
import { useAuthStore } from '@/core/auth/authStore';

export function tenantQueryKey(feature, parts = []) {
  const tenantId = useTenantStore.getState().tenantId || 'no-tenant';
  const auth = useAuthStore.getState();
  const userId = auth.user?.id || auth.user?.employeeId || 'no-user';
  return [auth.sessionGeneration, tenantId, userId, feature, ...parts];
}
