import { AUTH_STATES, useAuthStore } from '@/core/auth/authStore';
import { logApplicationError } from '@/core/logging/logger';
import { useMenuStore } from '@/core/authorization/menuStore';
import { useTenantStore } from '@/core/tenant/tenantStore';

let queryClient = null;
let lastCleanupGeneration = null;
let initialization = null;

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

export function initializeSecureSession(restoreSession) {
  const auth = useAuthStore.getState();
  if (auth.state !== AUTH_STATES.INITIALIZING) return;
  if (initialization) return initialization;

  const isCurrent = () => {
    const current = useAuthStore.getState();
    return (
      current.state === AUTH_STATES.INITIALIZING &&
      current.sessionGeneration === auth.sessionGeneration
    );
  };
  initialization = restoreSession()
    .then(
      ({ user, accessToken }) => {
        if (isCurrent()) auth.setAuthenticated(user, accessToken, { restore: true });
      },
      (error) => {
        if (!isCurrent()) return;
        if (error.status !== 401) {
          logApplicationError({
            operation: 'restoreSession',
            status: error.status,
            code: error.code,
          });
        }
        auth.setUnauthenticated();
      },
    )
    .finally(() => {
      initialization = null;
    });
  return initialization;
}
