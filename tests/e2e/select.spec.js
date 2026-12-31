import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { mockSubMenus, navigationUser } from './navigationMocks';

test('entity mapping dropdown stays above content and below sticky navigation', async ({
  page,
}) => {
  await page.setContent(`
    <style>body { margin: 0; } main { min-height: 1800px; }</style>
    <header class="core-topbar">Application header</header>
    <nav class="core-subnav" aria-label="Authorization">Entity Mapping</nav>
    <main>
      <div style="height: 120px"></div>
      <form class="entity-mapping__filters">
        <div class="entity-mapping__filter">
          <div class="field">
            <label class="field__label" for="user-filter">User</label>
            <div class="advanced-select">
              <button id="user-filter" class="field__control advanced-select__trigger" type="button">All Users</button>
              <div class="advanced-select__panel">
                <div class="advanced-select__search-box">
                  <input class="advanced-select__search" aria-label="Search User" placeholder="Search..." />
                </div>
                <div class="advanced-select__options">
                  <div class="advanced-select__option">All Users</div>
                  <div class="advanced-select__option">Under 100 Users</div>
                  <div class="advanced-select__option">100+ Users</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>
      <section class="ui-card" style="height: 500px">Entity mappings</section>
    </main>
  `);
  for (const path of [
    ['src', 'shared', 'styles', 'tokens.css'],
    ['src', 'shared', 'styles', 'components.css'],
    ['src', 'shared', 'components', 'forms', 'select.css'],
    ['src', 'admin', 'feature', 'core-settings', 'components', 'core-settings.css'],
    ['src', 'admin', 'feature', 'authorization', 'components', 'role-access.css'],
  ]) {
    await page.addStyleTag({ path: resolve(...path) });
  }

  const search = page.getByRole('textbox', { name: 'Search User' });
  const searchBox = await search.boundingBox();
  const option = page.locator('.advanced-select__option').last();
  expect(
    await option.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return element.contains(
        document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
      );
    }),
  ).toBe(true);

  for (const [y, navigation] of [
    [30, '.core-topbar'],
    [80, '.core-subnav'],
  ]) {
    await page.evaluate((offset) => window.scrollTo(0, offset), searchBox.y - y);
    expect(
      await search.evaluate((element, selector) => {
        const box = element.getBoundingClientRect();
        return Boolean(
          document
            .elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
            ?.closest(selector),
        );
      }, navigation),
    ).toBe(true);
  }
});

test('searchable department select works inside the drawer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockSubMenus(page);
  await page.route('**/api/auth/session', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET',
          'Access-Control-Allow-Headers': 'content-type,x-correlation-id,x-radiant-session',
        },
      });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test', ...navigationUser },
      },
    });
  });

  await page.goto('/core-settings/company-profile');
  const industry = page.getByRole('combobox', { name: /Industry type/ });
  await expect(industry).toHaveCount(1);
  await expect(industry).toHaveCSS('height', '40px');
  const industryBox = await industry.boundingBox();
  const dateBox = await page.getByLabel('Established date').boundingBox();
  expect(industryBox.x).toBeGreaterThan(dateBox.x);
  expect(Math.abs(industryBox.y - dateBox.y)).toBeLessThan(2);
  await industry.click();
  await page.getByRole('option', { name: 'Other', exact: true }).click();
  await expect(industry).toContainText('Other');
  await industry.click();
  const industrySearch = page.getByRole('combobox', { name: 'Search Industry type' });
  await expect(industrySearch).toBeFocused();
  await expect(industrySearch).toHaveCSS('box-shadow', 'none');
  await expect(industrySearch.locator('..')).not.toHaveCSS('box-shadow', 'none');
  await industrySearch.fill('manufact');
  await expect(page.getByRole('option', { name: 'Manufacturing' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'Other', exact: true })).toHaveCount(0);
  await page.getByRole('option', { name: 'Manufacturing' }).click();
  await expect(industry).toContainText('Manufacturing');
  await page.getByRole('link', { name: 'Departments', exact: true }).click();
  await page.getByRole('button', { name: /Add department/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Add department' });
  const select = drawer.getByRole('combobox', { name: 'Head of department', exact: true });
  await expect(select).toHaveCSS('height', '40px');
  await select.click();
  const search = drawer.getByRole('combobox', { name: 'Search Head of department' });
  await search.fill('ananya');
  await expect(drawer.getByRole('option', { name: /Ananya Rao/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeVisible();
  await expect(select).toBeFocused();
  await select.click();
  await search.fill('ananya');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toContainText('Ananya Rao');
  await page.keyboard.press('Escape');
  await expect(drawer).not.toBeVisible();
});

test('department fields keep shared header spacing without adding drawer padding', async ({
  page,
}) => {
  const department = {
    RDHR0000XIID_Encrypted: 'spacing-department',
    RDHR0000XIId: 9,
    RDHR0000XIID: '9',
    RDHR0000XIName: 'Spacing department',
    DepartmentCode: 'SPACE',
    HeadOfDepartment: null,
    IsDeactivated: false,
    SubDepartments: [],
  };
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers':
        'authorization,content-type,x-correlation-id,x-radiant-session',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
    } else if (path === '/api/auth/session') {
      await route.fulfill({
        headers,
        json: {
          Status: 200,
          Token: 'test-token',
          User: { EmployeeID: 42, EmployeeName: 'Test', ...navigationUser },
        },
      });
    } else if (path === '/api/core-settings/Department/GetAllDepartment') {
      await route.fulfill({ headers, json: [department] });
    } else if (path === '/api/core-settings/Department/GetDepartmentByID/spacing-department') {
      await route.fulfill({ headers, json: department });
    } else if (path === '/api/core-settings/Entity/GetAllEntity') {
      await route.fulfill({ headers, json: [] });
    } else {
      await route.continue();
    }
  });
  await mockSubMenus(page);
  await page.goto('/core-settings/departments');
  const actions = page.getByRole('group', { name: 'Spacing department actions' });
  await actions.locator('..').hover();
  await actions.getByRole('button', { name: 'Edit department' }).click();
  const form = page.locator('.core-catalog-editor');
  const fields = form.locator('fieldset');
  await expect(form.getByLabel('Department name', { exact: false })).toHaveValue(
    'Spacing department',
  );
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(fields).toHaveCSS('padding-top', '14px');
    await expect
      .poll(() =>
        form.evaluate((element) => {
          const header = element.querySelector('.core-panel__header').getBoundingClientRect();
          const label = element.querySelector('fieldset label').getBoundingClientRect();
          return label.top - header.bottom;
        }),
      )
      .toBeCloseTo(14, 0);
  }
  await page.getByRole('button', { name: /Add department/ }).click();
  const drawer = page.getByRole('dialog', { name: 'Add department' });
  await expect(drawer.locator('fieldset')).toHaveCSS('padding-top', '0px');
});
