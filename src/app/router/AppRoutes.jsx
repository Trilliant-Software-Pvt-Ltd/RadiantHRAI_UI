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
const RoleAndAccess = lazy(() => import('@/admin/feature/authorization/roleAndAccess'));
const AuthorizationMappingPage = lazy(
  () => import('@/admin/feature/authorization/AuthorizationMappingPage'),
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
const DepartmentsPage = lazy(() =>
  import('@/admin/feature/core-settings/pages/SetupCatalogPages').then((module) => ({
    default: module.DepartmentsPage,
  })),
);
const DesignationsPage = lazy(() =>
  import('@/admin/feature/core-settings/pages/SetupCatalogPages').then((module) => ({
    default: module.DesignationsPage,
  })),
);
const CountriesStatesPage = lazy(() =>
  import('@/admin/feature/core-settings/pages/SetupCatalogPages').then((module) => ({
    default: module.CountriesStatesPage,
  })),
);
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
            <Route path="/dashboard" element={<Navigate to="/core-settings/setup" replace />} />
          </Route>
          <Route element={<EmployeeLayout />}>
            <Route path="/me" element={<Navigate to="/core-settings/setup" replace />} />
          </Route>
          <Route element={<CoreSettingsLayout />}>
            <Route path="/authorization/roles" element={<RoleAndAccess />} />
            <Route
              path="/authorization/entity-mapping"
              element={<AuthorizationMappingPage mappingType="entity" />}
            />
            <Route
              path="/authorization/employee-mapping"
              element={<AuthorizationMappingPage mappingType="employee" />}
            />
            <Route path="/settings/appearance" element={<AppearancePage />} />
            <Route path="/menu-builder" element={<MenuBuilderPage />} />
            <Route path="/core-settings" element={<Navigate to="/core-settings/setup" replace />} />
            <Route path="/core-settings/setup" element={<SetupOverviewRoute />} />
            <Route path="/core-settings/company-profile" element={<CompanyProfilePage />} />
            <Route path="/core-settings/entities" element={<EntitiesPage />} />
            <Route path="/core-settings/departments" element={<DepartmentsPage />} />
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
