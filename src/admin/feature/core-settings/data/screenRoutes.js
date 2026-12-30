const appRoutes = new Set([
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
]);

// Temporary: remove once the backend returns app routes in ScreenName.
const legacyScreenNames = Object.fromEntries(
  [
    ['core-settings', 'setup-overview', 'setup'],
    ['core-settings', 'organization-profile', 'company-profile'],
    ['core-settings', 'entities', 'entities'],
    ['core-settings', 'department', 'departments'],
    ['core-settings', 'grades', 'grades'],
    ['core-settings', 'designations', 'designations'],
    ['core-settings', 'countries-states', 'countries-states'],
    ['authorization', 'role-access', 'roles'],
    ['authorization', 'entity-mapping', 'entity-mapping'],
  ].map(([section, screen, route]) => [
    `/admin/feature/${section}/pages/${screen}`,
    `/${section}/${route}`,
  ]),
);

export function getScreenRoute(screenName) {
  if (appRoutes.has(screenName)) return screenName;
  return legacyScreenNames[screenName] ?? null;
}
