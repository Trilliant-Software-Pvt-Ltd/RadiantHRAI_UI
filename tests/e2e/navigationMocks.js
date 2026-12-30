export const navigationUser = {
  RoleID: 1,
  Menus: [
    { ID: 1, MenuName: 'Core Setting', Icon: null },
    { ID: 2, MenuName: 'Authorization', Icon: null },
  ],
};

const subMenus = {
  1: [
    ['Setup overview', '/core-settings/setup'],
    ['Organization profile', '/core-settings/company-profile'],
    ['Entities', '/core-settings/entities'],
    ['Departments', '/core-settings/departments'],
    ['Grades', '/core-settings/grades'],
    ['Designations', '/core-settings/designations'],
    ['Countries and states', '/core-settings/countries-states'],
  ],
  2: [
    ['Role and Access', '/authorization/roles'],
    ['Entity Mapping', '/authorization/entity-mapping'],
    ['Employee Mapping', '/authorization/employee-mapping'],
  ],
};

export async function mockSubMenus(page) {
  await page.route('**/api/authorization/Menu/GetMenuByID/*', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'authorization,content-type,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const menuId = Number(new URL(route.request().url()).pathname.split('/').at(-1));
    return route.fulfill({
      headers,
      json: (subMenus[menuId] ?? []).map(([ScreenTitle, ScreenName], index) => ({
        ScreenID: menuId * 100 + index,
        ScreenTitle,
        ScreenName,
        ScreenSequence: index,
        FormType: 'Form',
        IsAssigned: true,
      })),
    });
  });
}
