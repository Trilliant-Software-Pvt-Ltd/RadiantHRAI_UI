import { test, expect } from '@playwright/test';

async function expectFieldHeight(field) {
  await expect(field).toBeVisible();
  expect((await field.boundingBox()).height).toBe(40);
}

test('shows the designed login screen without submitting credentials', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Welcome!' })).toBeVisible();
  await expectFieldHeight(page.getByRole('textbox', { name: 'Username' }));
  await expectFieldHeight(page.getByLabel('Password', { exact: true }));
  await page.getByRole('button', { name: 'SIGN IN', exact: true }).click();
  await expect(page.getByText('Enter your username.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
});

test('signs in only after a successful login response', async ({ page }) => {
  await page.route('**/api/auth/login', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'content-type,x-correlation-id',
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
        User: { EmployeeID: 42, EmployeeName: 'Test User' },
      },
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Username' }).fill('test');
  await page.getByLabel('Password', { exact: true }).fill('example');
  await page.getByRole('button', { name: 'SIGN IN', exact: true }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await expect(page.locator('.core-topbar')).toBeVisible();
  await expect(
    page.getByRole('searchbox', { name: 'Search employees, settings, actions' }),
  ).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Core settings sections' })).toBeVisible();
  await expect(page.getByRole('heading', { name: "Let's set up your organization" })).toBeVisible();

  for (const path of [
    '/core-settings/setup',
    '/core-settings/organization/gstin',
    '/core-settings/organization/confirm',
    '/core-settings/organization/done',
  ]) {
    await page.evaluate((nextPath) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await expect(page.locator('.core-rail')).toHaveCount(0);
    await expect(page.locator('.core-topbar')).toBeVisible();
    await expect(page.getByRole('button', { name: /Current organization/ })).toBeVisible();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Account options' })).toContainText('Test User');
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page
    .getByRole('dialog', { name: 'Account options' })
    .getByRole('button', {
      name: 'Sign out',
    })
    .click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/core-settings/setup');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('textbox', { name: 'Username' }).fill('test');
  await page.getByLabel('Password', { exact: true }).fill('example');
  await page.getByRole('button', { name: 'SIGN IN', exact: true }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: /Add organization/ }).click();
  await expect(page).toHaveURL(/\/core-settings\/organization\/gstin$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await page.getByLabel(/GST number/).fill('27ABCDE1234F1Z5');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/core-settings\/organization\/confirm$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await expect(page.getByText(/organization will not be created or saved/)).toBeVisible();
  await page.getByLabel('Organization name', { exact: false }).fill('Preview Organization');
  await page.getByLabel('Short name', { exact: false }).fill('PREV');
  await page.getByLabel('Industry type', { exact: false }).selectOption('information-technology');
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page).toHaveURL(/\/core-settings\/organization\/done$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await expect(
    page.getByText('This screen previews the next step. No organization was created or saved.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Complete company profile' }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Organization structure' })).toBeVisible();

  const setupNavigation = page.getByRole('navigation', { name: 'Core settings sections' });
  for (const section of [
    'Company profile',
    'Entities',
    'Departments',
    'Cells',
    'Designations',
    'Grades',
    'Countries and states',
  ]) {
    await setupNavigation.getByRole('link', { name: new RegExp(`^${section}`) }).click();
    await expect(page.locator('.core-rail')).toBeVisible();
    await expect(page.locator('.core-topbar')).toBeVisible();
    await setupNavigation.getByRole('link', { name: 'Setup overview' }).click();
    await expect(page.locator('.core-rail')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Organization structure' })).toBeVisible();
  }

  await page.setViewportSize({ width: 1440, height: 600 });
  await expect(page.getByRole('heading', { name: 'Organization structure' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Import your structure from a spreadsheet' }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Upload Excel or CSV/ }).click();
  await expect(page.getByRole('status')).toContainText('not available in this preview');
  const topbar = page.locator('.core-topbar');
  const header = await topbar.boundingBox();
  expect(header.x).toBe(0);
  expect(header.width).toBe(1440);

  await page.evaluate(() => window.scrollTo(0, 400));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect.poll(async () => (await topbar.boundingBox()).y).toBe(0);
  const search = page.getByRole('searchbox', { name: 'Search employees, settings, actions' });
  await expect(search).toHaveCSS('border-style', 'none');
  await expectFieldHeight(page.locator('.app-topbar__search'));
  await expect(
    page
      .getByRole('navigation', { name: 'Core settings sections' })
      .locator('a[aria-current="page"]'),
  ).toHaveCount(1);
  await page.getByRole('button', { name: /Current organization/ }).click();
  const organizationMenu = page.getByRole('menu', { name: 'Organizations' });
  await expect(organizationMenu).toBeVisible();
  expect((await organizationMenu.boundingBox()).y).toBeCloseTo((await topbar.boundingBox()).height);
  await page.getByRole('button', { name: /Current organization/ }).click();

  const accountButton = page.getByRole('button', { name: 'Account menu' });
  const accountMenu = page.getByRole('dialog', { name: 'Account options' });
  await accountButton.click();
  await expect(accountButton).toHaveAttribute('aria-expanded', 'true');
  await expect(accountMenu).toContainText('Test User');
  await expect(accountMenu.getByRole('button', { name: 'My profile' })).toBeFocused();
  const desktopAccountBox = await accountMenu.boundingBox();
  expect(desktopAccountBox.width).toBe(300);
  expect(desktopAccountBox.height).toBeGreaterThanOrEqual(380);
  expect(desktopAccountBox.height).toBeLessThanOrEqual(395);
  expect(desktopAccountBox.y).toBeCloseTo((await topbar.boundingBox()).height, 0);
  const firstColor = await accountMenu
    .getByRole('button', { name: 'Navy color theme' })
    .boundingBox();
  const lastColor = await accountMenu
    .getByRole('button', { name: 'Sunset color theme' })
    .boundingBox();
  expect(firstColor.y).toBe(lastColor.y);
  await accountMenu.getByRole('button', { name: 'My profile' }).click();
  await expect(accountMenu.getByRole('status')).toContainText('not available in this preview');
  await accountMenu.getByRole('button', { name: 'Bright blue color theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'bright-blue');
  await expect(
    accountMenu.getByRole('button', { name: 'Bright blue color theme' }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.emulateMedia({ colorScheme: 'dark' });
  await accountMenu.getByRole('button', { name: 'System' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
  expect(await page.evaluate(() => localStorage.getItem('radianthr-color-mode'))).toBe('system');
  expect(await page.evaluate(() => localStorage.getItem('radianthr-color-theme'))).toBe(
    'bright-blue',
  );
  await accountMenu.getByRole('button', { name: 'Light', exact: true }).click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
  await page.keyboard.press('Escape');
  await expect(accountMenu).not.toBeVisible();
  await expect(accountButton).toBeFocused();
  await accountButton.click();
  await search.click();
  await expect(accountMenu).not.toBeVisible();

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await expect(page.locator('.core-shell')).toHaveCSS('background-color', 'rgb(11, 18, 34)');
  await accountButton.click();
  await expect(accountMenu.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
  await expect(page.locator('.core-shell')).toHaveCSS('background-color', 'rgb(245, 247, 251)');
  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(page.locator('.core-shell')).toHaveCSS('background-color', 'rgb(11, 18, 34)');

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 700 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect.poll(async () => (await topbar.boundingBox()).y).toBe(0);
    await expect(search).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    const searchBox = await search.boundingBox();
    expect(searchBox.x).toBeGreaterThanOrEqual(0);
    expect(searchBox.x + searchBox.width).toBeLessThanOrEqual(width);
    await page.getByRole('button', { name: /Current organization/ }).click();
    await expect(organizationMenu).toBeVisible();
    expect((await organizationMenu.boundingBox()).y).toBeCloseTo(
      (await topbar.boundingBox()).height,
    );
    await accountButton.click();
    await expect(organizationMenu).not.toBeVisible();
    await expect(accountMenu).toBeVisible();
    const accountBox = await accountMenu.boundingBox();
    expect(accountBox.x).toBeGreaterThanOrEqual(0);
    expect(accountBox.x + accountBox.width).toBeLessThanOrEqual(width);
    expect(accountBox.y + accountBox.height).toBeLessThanOrEqual(700);
    await page.keyboard.press('Escape');
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page
    .getByRole('navigation', { name: 'Core settings sections' })
    .getByRole('link', { name: /^Entities/ })
    .click();
  await expect(page.getByRole('region', { name: 'Sample setup progress' })).toContainText(
    'Structure builder',
  );
  await expect(page.getByRole('table', { name: 'Sample sub-entities' })).toContainText(
    'Product Engineering',
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  const entityPage = await page.locator('.core-page--entity').boundingBox();
  const addEntity = page.getByRole('button', { name: /Add entity/ });
  await addEntity.click();
  const entityDrawer = page.getByRole('dialog', { name: 'Add entity' });
  await expect(entityDrawer).toBeVisible();
  const entityDrawerBox = await entityDrawer.boundingBox();
  expect(entityDrawerBox.x + entityDrawerBox.width).toBeCloseTo(entityPage.x + entityPage.width, 0);
  expect(entityDrawerBox.y).toBeCloseTo(entityPage.y, 0);
  await page.keyboard.press('Escape');
  await expect(addEntity).toBeFocused();
  await page.setViewportSize({ width: 900, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const narrowEntityPage = await page.locator('.core-page--entity').boundingBox();
  await addEntity.click();
  const narrowDrawer = await entityDrawer.boundingBox();
  expect(narrowDrawer.x + narrowDrawer.width).toBeCloseTo(
    narrowEntityPage.x + narrowEntityPage.width,
    0,
  );
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 320, height: 700 });
  await addEntity.click();
  await expect(entityDrawer).toBeVisible();
  expect((await entityDrawer.boundingBox()).height).toBe(700);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('link', { name: /Departments/ }).click();
  await expect(page.getByRole('region', { name: 'Sample setup progress' })).toContainText(
    'Team mapper',
  );
  await expect(page.getByRole('table', { name: 'Sample sub-departments' })).toContainText(
    'Frontend',
  );
  await expectFieldHeight(
    page.getByRole('searchbox', { name: 'Search departments' }).locator('..'),
  );
  await expectFieldHeight(page.getByRole('textbox', { name: 'Department name', exact: true }));
  await expectFieldHeight(page.getByRole('combobox', { name: 'Head of department' }));
  const addDepartment = page.getByRole('button', { name: /Add department/ });
  await addDepartment.click();
  const drawer = page.getByRole('dialog', { name: 'Add department' });
  await expect(drawer).toBeVisible();
  await expectFieldHeight(drawer.getByRole('textbox', { name: 'Department name', exact: true }));
  await expectFieldHeight(drawer.getByRole('combobox', { name: 'Head of department' }));
  await expect(drawer).toHaveCSS('background-color', 'rgb(18, 27, 46)');
  await expect(drawer.getByRole('button', { name: 'Close panel' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.getByRole('button', { name: 'Save department' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drawer).not.toBeVisible();
  await expect(addDepartment).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'Department name', exact: true })).toHaveValue(
    'Engineering',
  );
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await addDepartment.click();
  await expect(drawer).toBeVisible();
  expect((await drawer.boundingBox()).width).toBeLessThanOrEqual(320);
  await expectFieldHeight(drawer.getByRole('textbox', { name: 'Department name', exact: true }));
  await expectFieldHeight(drawer.getByRole('combobox', { name: 'Head of department' }));
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('link', { name: /Company profile/ }).click();
  await expect(page.getByRole('region', { name: 'Sample setup progress' })).toBeVisible();
  await expect(
    page.getByText('No GST registry lookup was performed. You can edit these fields.'),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Organization name' })).toHaveValue(
    'Northwind Logistics',
  );
  await expectFieldHeight(page.getByLabel('Upload Logo'));
  await expectFieldHeight(page.getByLabel('Upload Company stamp'));
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const sections = page.getByRole('navigation', { name: 'Company profile sections' });
  await sections.getByRole('link', { name: 'Branding' }).click();
  await expect(sections.getByRole('link', { name: 'Branding' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await expect(
    page.getByRole('navigation', { name: 'Core settings sections' }).getByRole('link', {
      name: /Company profile/,
    }),
  ).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', { name: 'Branding' })).toBeInViewport();
  await sections.getByRole('link', { name: 'Address' }).click();
  await expect(sections.getByRole('link', { name: 'Address' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await page.goBack();
  await expect(sections.getByRole('link', { name: 'Branding' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await accountButton.click();
  await accountMenu.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/core-settings/setup');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'bright-blue');
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
});

test('does not grant access when the login response lacks a session', async ({ page }) => {
  await page.route('**/api/auth/login', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST',
          'Access-Control-Allow-Headers': 'content-type,x-correlation-id',
        },
      });
      return;
    }

    await route.fulfill({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: { Status: 200, User: { EmployeeID: 42, EmployeeName: 'Test User' } },
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: 'Username' }).fill('test');
  await page.getByLabel('Password', { exact: true }).fill('example');
  await page.getByRole('button', { name: 'SIGN IN', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('unexpected response');
  await page.goto('/core-settings/setup');
  await expect(page).toHaveURL(/\/login$/);
});
