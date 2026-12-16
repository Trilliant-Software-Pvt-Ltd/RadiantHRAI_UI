export function hasPermission(permissions, requiredPermission) {
  if (!requiredPermission) return true;
  return Array.isArray(permissions) && permissions.includes(requiredPermission);
}
