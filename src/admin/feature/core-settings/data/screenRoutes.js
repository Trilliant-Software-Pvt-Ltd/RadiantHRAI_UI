const appRoutes = [
  '/core-settings/setup',
  '/core-settings/company-profile',
  '/core-settings/entities',
  '/core-settings/departments',
  '/core-settings/grades',
  '/core-settings/designations',
  '/core-settings/countries-states',
  '/authorization/roles',
  '/authorization/entity-mapping',
  '/authorization/employee-mapping',
  '/attendance/configuration',
  '/menu-builder',
];

// Backend screen names that differ from the app route by more than spelling.
const screenAliases = {
  '/core-settings/setup-overview': '/core-settings/setup',
  '/core-settings/organization-profile': '/core-settings/company-profile',
  '/authorization/role-access': '/authorization/roles',
};

// Ignores case, hyphens and plurals, e.g. "Department" matches "departments".
const routeKey = (path) =>
  path
    .toLowerCase()
    .split('/')
    .map((segment) => segment.replace(/[^a-z]/g, '').replace(/s$/, ''))
    .join('/');

const routesByKey = new Map([
  ...appRoutes.map((route) => [routeKey(route), route]),
  ...Object.entries(screenAliases).map(([screen, route]) => [routeKey(screen), route]),
]);

export function getScreenRoute(screenName) {
  if (typeof screenName !== 'string') return null;
  // "/admin/feature/<section>/pages/<screen>" is the backend's form of "/<section>/<screen>".
  const path = screenName
    .trim()
    .replace(/^\/admin\/feature(?=\/)/i, '')
    .replace(/\/pages(?=\/)/i, '');
  return routesByKey.get(routeKey(path)) ?? null;
}
