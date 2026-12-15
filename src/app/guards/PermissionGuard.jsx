import { Navigate, Outlet } from 'react-router-dom';
import { hasPermission } from '@/core/authorization/permissionService';

export function PermissionGuard({ permissions = [], requiredPermission }) {
  return hasPermission(permissions, requiredPermission) ? (
    <Outlet />
  ) : (
    <Navigate to="/unauthorized" replace />
  );
}
