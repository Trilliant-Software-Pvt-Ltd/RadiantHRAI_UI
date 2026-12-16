import { useAuthStore } from '@/core/auth/authStore';
import { useMenuStore } from '@/core/authorization/menuStore';
import { useTenantStore } from '@/core/tenant/tenantStore';

let queryClient = null;
let lastCleanupGeneration = null;

export function registerSessionQueryClient(client) {
  queryClient = client;
}

export function clearSessionState({ resetAuth = true } = {}) {
  const auth = useAuthStore.getState();
  if (lastCleanupGeneration === auth.sessionGeneration) return;
  lastCleanupGeneration = auth.sessionGeneration;

  queryClient?.cancelQueries();
  queryClient?.clear();
  useMenuStore.getState().clearMenu();
  useTenantStore.getState().clearTenant();
  if (resetAuth) auth.setUnauthenticated();
}

export function initializeSecureSession() {
  const auth = useAuthStore.getState();
  auth.setInitializing();
  // No session restoration is performed until an approved backend contract is verified.
  auth.setUnauthenticated();
}

export function logoutSession() {
  clearSessionState({ resetAuth: true });
}
