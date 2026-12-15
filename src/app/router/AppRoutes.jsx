import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthGuard } from '@/app/guards/AuthGuard';
import { MfaGuard } from '@/app/guards/MfaGuard';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const MfaPage = lazy(() => import('@/features/auth/pages/MfaPage'));
const AdminLayout = lazy(() => import('@/workspaces/admin/AdminLayout'));
const EmployeeLayout = lazy(() => import('@/workspaces/employee/EmployeeLayout'));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const UnauthorizedPage = lazy(() => import('@/shared/components/feedback/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('@/shared/components/feedback/NotFoundPage'));

export function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="app-loading" role="status">
          Loading...
        </div>
      }
    >
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<MfaGuard />}>
          <Route path="/mfa" element={<MfaPage />} />
          <Route path="/mfa/enroll" element={<MfaPage />} />
        </Route>
        <Route element={<AuthGuard />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route element={<EmployeeLayout />}>
            <Route path="/me" element={<DashboardPage />} />
          </Route>
        </Route>
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
