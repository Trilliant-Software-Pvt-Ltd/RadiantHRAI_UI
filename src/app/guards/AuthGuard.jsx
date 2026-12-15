import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AUTH_STATES, useAuthStore } from '@/core/auth/authStore';

export function AuthGuard() {
  const state = useAuthStore((store) => store.state);
  const location = useLocation();

  if (state === AUTH_STATES.INITIALIZING) {
    return (
      <div className="app-loading" role="status">
        Loading RadiantHRAI...
      </div>
    );
  }
  if (state !== AUTH_STATES.AUTHENTICATED) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
