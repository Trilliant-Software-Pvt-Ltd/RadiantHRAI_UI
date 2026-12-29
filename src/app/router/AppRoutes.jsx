import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthGuard } from '@/app/guards/AuthGuard';
import { MfaGuard } from '@/app/guards/MfaGuard';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const AppearancePage = lazy(() => import('@/features/appearance/pages/AppearancePage'));
const MfaPage = lazy(() => import('@/features/auth/pages/MfaPage'));
const AdminLayout = lazy(() => import('@/workspaces/admin/AdminLayout'));
const EmployeeLayout = lazy(() => import('@/workspaces/employee/EmployeeLayout'));
const CoreSettingsLayout = lazy(
  () => import('@/admin/feature/core-settings/components/CoreSettingsLayout'),
);
const RoleAndAccessPage = lazy(
  () => import('@/admin/feature/authorization/pages/RoleAndAccessPage'),
);
const EntityMappingPage = lazy(
  () => import('@/admin/feature/authorization/pages/EntityMappingPage'),
);
const EmployeeMappingPage = lazy(
  () => import('@/admin/feature/authorization/pages/EmployeeMappingPage'),
);
const SetupOverviewRoute = lazy(() =>
  import('@/admin/feature/core-settings/pages/OrganizationSetupPages').then((module) => ({
    default: module.SetupOverviewRoute,
  })),
);
const SetupCompletePage = lazy(
  () => import('@/admin/feature/core-settings/pages/SetupCompletePage'),
);
const CompanyProfilePage = lazy(
  () => import('@/admin/feature/core-settings/pages/CompanyProfilePage'),
);
const EntitiesPage = lazy(() => import('@/admin/feature/core-settings/pages/EntitiesPage'));
const MenuBuilderPage = lazy(() => import('@/admin/feature/menu-builder/MenuBuilderPage'));
const FirstLoginPage = lazy(() =>
  import('@/admin/feature/core-settings/pages/OrganizationSetupPages').then((module) => ({
    default: module.FirstLoginPage,
  })),
);
const GstinStepPage = lazy(() =>
  import('@/admin/feature/core-settings/pages/OrganizationSetupPages').then((module) => ({
    default: module.GstinStepPage,
  })),
);
const ConfirmOrganizationPage = lazy(() =>
  import('@/admin/feature/core-settings/pages/OrganizationSetupPages').then((module) => ({
    default: module.ConfirmOrganizationPage,
  })),
);
const OrganizationDonePage = lazy(() =>
  import('@/admin/feature/core-settings/pages/OrganizationSetupPages').then((module) => ({
    default: module.OrganizationDonePage,
  })),
);
const DepartmentsPage = lazy(() => import('@/admin/feature/core-settings/pages/DepartmentPage'));
const GradesPage = lazy(() => import('@/admin/feature/core-settings/pages/GradesPage'));
const DesignationsPage = lazy(() => import('@/admin/feature/core-settings/pages/DesignationPage'));
const CountriesStatesPage = lazy(
  () => import('@/admin/feature/core-settings/pages/CountriesAndState'),
);
const UnauthorizedPage = lazy(() => import('@/shared/components/feedback/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('@/shared/components/feedback/NotFoundPage'));
const AttendanceSetupPage = lazy(
  () => import('@/admin/feature/attendance/pages/AttendanceSetupPage'),
);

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
            <Route path="/dashboard" element={<Navigate to="/core-settings/setup" replace />} />
          </Route>
          <Route element={<EmployeeLayout />}>
            <Route path="/me" element={<Navigate to="/core-settings/setup" replace />} />
          </Route>
          <Route element={<CoreSettingsLayout />}>
            <Route path="/authorization/roles" element={<RoleAndAccessPage />} />
            <Route path="/authorization/entity-mapping" element={<EntityMappingPage />} />
            <Route path="/authorization/employee-mapping" element={<EmployeeMappingPage />} />
            <Route path="/settings/appearance" element={<AppearancePage />} />
            <Route path="/menu-builder" element={<MenuBuilderPage />} />
            <Route
              path="/attendance"
              element={<Navigate to="/attendance/configuration" replace />}
            />
            <Route path="/attendance/configuration" element={<AttendanceSetupPage />} />
            <Route path="/core-settings" element={<Navigate to="/core-settings/setup" replace />} />
            <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            <Route path="/core-settings/entities" element={<EntitiesPage />} />
            <Route path="/core-settings/departments" element={<DepartmentsPage />} />
            <Route path="/core-settings/grades" element={<GradesPage />} />
            <Route path="/core-settings/designations" element={<DesignationsPage />} />
            <Route path="/core-settings/countries-states" element={<CountriesStatesPage />} />
            <Route path="/core-settings/complete" element={<SetupCompletePage />} />
            <Route path="/core-settings/first-login" element={<FirstLoginPage />} />
            <Route path="/core-settings/organization/gstin" element={<GstinStepPage />} />
            <Route
              path="/core-settings/organization/confirm"
              element={<ConfirmOrganizationPage />}
            />
            <Route path="/core-settings/organization/done" element={<OrganizationDonePage />} />
          </Route>
        </Route>
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/" element={<Navigate to="/core-settings/setup" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
