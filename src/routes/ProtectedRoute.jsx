import { Navigate, useLocation } from "react-router-dom";

import useAuthStore from "../auth/store/authStore";

const ProtectedRoute = ({ children, allowedRoles, allowedPermissions = [] }) => {
    const location = useLocation();

    const {
        isAuthenticated,
        user,
        selectedRolePermission,
    } = useAuthStore();

    /* =========================================================
       NOT AUTHENTICATED
    ========================================================= */

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{ from: location }}
            />
        );
    }

    if (Array.isArray(allowedRoles) && allowedRoles.length) {
        const actualRole =
            user?.role ||
            user?.RoleName ||
            user?.Role ||
            "";

        if (
            actualRole &&
            !allowedRoles.some(
                (role) =>
                    String(role).toLowerCase() ===
                    String(actualRole).toLowerCase(),
            )
        ) {
            return <Navigate to="/dashboard" replace />;
        }
    }

    if (Array.isArray(allowedPermissions) && allowedPermissions.length) {
        const permissions =
            user?.Permissions ||
            user?.permissions ||
            selectedRolePermission ||
            [];

        const permissionNames = Array.isArray(permissions)
            ? permissions.map((permission) =>
                typeof permission === "string"
                    ? permission
                    : permission?.Name || permission?.name || permission?.PermissionName,
            )
            : [];

        const permitted = allowedPermissions.some((permission) =>
            permissionNames.includes(permission),
        );

        if (!permitted) {
            return <Navigate to="/dashboard" replace />;
        }
    }

    return children;
};

export default ProtectedRoute;