import { Navigate, Outlet } from 'react-router-dom';
import { AUTH_STATES, useAuthStore } from '@/core/auth/authStore';

export function MfaGuard() {
  const state = useAuthStore((store) => store.state);
  if (state === AUTH_STATES.MFA_REQUIRED) return <Navigate to="/mfa" replace />;
  if (state === AUTH_STATES.MFA_ENROLLMENT_REQUIRED) return <Navigate to="/mfa/enroll" replace />;
  return <Outlet />;
}
