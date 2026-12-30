import { test, expect } from '@playwright/test';
import { mockSubMenus, navigationUser } from './navigationMocks';

test.beforeEach(async ({ page }) => {
  await mockSubMenus(page);
  await page.route('**/api/auth/session', (route) => route.fulfill({ status: 401 }));
  await page.route('**/api/auth/logout', (route) => route.fulfill({ status: 204 }));
});

async function expectFieldHeight(field) {
  await expect(field).toBeVisible();
  expect((await field.boundingBox()).height).toBe(40);
}

async function expectSearchFocusRing(search) {
  await search.focus();
  await expect(search).toBeFocused();
  await expect.poll(() => search.evaluate((input) => input.matches(':focus-visible'))).toBe(true);
  await expect(search).toHaveCSS('box-shadow', 'none');
  await expect(search.locator('..')).not.toHaveCSS('box-shadow', 'none');
}

async function expectSubnavToStayBelowTopbar(page) {
  const topbar = page.locator('.core-topbar');
  const subnav = page.getByRole('navigation', { name: 'Core settings sections' });

  await expect
    .poll(async () => {
      const topbarBox = await topbar.boundingBox();
      const offset = await page
        .locator('.core-shell')
        .evaluate((shell) =>
          Number.parseFloat(getComputedStyle(shell).getPropertyValue('--core-topbar-height')),
        );
      return Math.round(offset - topbarBox.height);
    })
    .toBe(0);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect
    .poll(async () => {
      const topbarBox = await topbar.boundingBox();
      const subnavBox = await subnav.boundingBox();
      return Math.round(subnavBox.y - topbarBox.y - topbarBox.height);
    })
    .toBe(0);
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function expectOverlayOpening(page, overlay, open) {
  const start = Date.now();
  await open();
  await expect(overlay).toBeAttached();
  await page.waitForTimeout(500);
  const opacity = Number(await overlay.evaluate((element) => getComputedStyle(element).opacity));
  expect(opacity).toBeGreaterThan(0);
  expect(opacity).toBeLessThan(0.999);
  await expect(overlay).toHaveCSS('opacity', '1');
  expect(Date.now() - start).toBeGreaterThanOrEqual(850);
  expect(Date.now() - start).toBeLessThan(2000);
}

async function expectOverlayClosing(page, overlay, close) {
  const start = Date.now();
  await close();
  await expect(overlay).toHaveAttribute('inert', '');
  await expect(overlay).toHaveCSS('pointer-events', 'none');
  await page.waitForTimeout(500);
  await expect(overlay).toHaveCount(1);
  await expect(overlay).toHaveCount(0);
  expect(Date.now() - start).toBeGreaterThanOrEqual(850);
  expect(Date.now() - start).toBeLessThan(2000);
}

for (const reducedMotion of ['no-preference', 'reduce']) {
  test(`keeps animated navigation and drawer interactions accessible (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    if (reducedMotion === 'reduce') await page.setViewportSize({ width: 390, height: 844 });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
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
          User: { EmployeeID: 42, EmployeeName: 'Test', ...navigationUser },
        },
      });
    });

    await page.goto('/login');
    await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
    await page.getByLabel(/^Password/).fill('example');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to workspace' }).click();
    const accountButton = page.getByRole('button', { name: 'Account menu' });
    if (reducedMotion === 'no-preference') {
      const accountPanel = page.locator('.account-menu__panel');
      await expectOverlayOpening(page, accountPanel, () => accountButton.click());
      await expect(page.getByRole('button', { name: 'My profile' })).toBeFocused();
      await expectOverlayClosing(page, accountPanel, () => page.keyboard.press('Escape'));
    } else {
      await accountButton.click();
      await expect(page.getByRole('button', { name: 'My profile' })).toBeFocused();
      await page.keyboard.press('Escape');
    }
    await expect(accountButton).toBeFocused();
    await accountButton.click();
    await page.getByRole('button', { name: 'More appearance settings' }).click();

    if (reducedMotion === 'no-preference') {
      const organizationButton = page.getByRole('button', { name: /Current organization/ });
      const organizationPanel = page.locator('.core-org-menu');
      await expectOverlayOpening(page, organizationPanel, () => organizationButton.click());
      await expectOverlayClosing(page, organizationPanel, () => page.keyboard.press('Escape'));
    }

    await page.getByRole('link', { name: 'Entities', exact: true }).click();
    await page.getByRole('button', { name: 'Expand Kharadi' }).click();
    await expect(page.getByRole('button', { name: 'Shared Services' })).toBeVisible();
    await page.getByRole('button', { name: 'Collapse Kharadi' }).click();
    await expect(page.getByRole('button', { name: 'Shared Services' })).toHaveCount(0);

    await page.getByRole('link', { name: 'Departments', exact: true }).click();
    const add = page.getByRole('button', { name: /Add department/ });
    const drawer = page.getByRole('dialog', { name: 'Add department' });
    if (reducedMotion === 'no-preference') {
      const backdrop = page.locator('.drawer-backdrop');
      await expectOverlayOpening(page, backdrop, () => add.click());
      await expect(drawer.getByRole('button', { name: 'Close panel' })).toBeFocused();
      await expectOverlayClosing(page, backdrop, () => page.keyboard.press('Escape'));
    } else {
      await add.click();
      await expect(drawer.getByRole('button', { name: 'Close panel' })).toBeFocused();
      await page.keyboard.press('Escape');
    }
    await expect(drawer).toHaveCount(0);
    await expect(add).toBeFocused();
    expect(
      await page
        .locator('.drawer-backdrop')
        .evaluateAll((elements) =>
          elements.every(
            (element) => element.inert && getComputedStyle(element).pointerEvents === 'none',
          ),
        ),
    ).toBe(true);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await add.click();
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveCSS('transform', 'none');
    await page.keyboard.press('Escape');
    await expect(page.locator('.drawer-backdrop')).toHaveCount(0);

    await page.emulateMedia({ reducedMotion });
    const opacitySamples = await page.evaluate(async () => {
      document.querySelector('.core-subnav a[href="/core-settings/entities"]').click();
      const values = [];
      const start = performance.now();
      while (performance.now() - start < 400) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (location.pathname === '/core-settings/entities') {
          values.push(Number(getComputedStyle(document.querySelector('.core-content')).opacity));
        }
      }
      return values;
    });
    expect(opacitySamples.length).toBeGreaterThan(1);
    if (reducedMotion === 'reduce') {
      expect(Math.min(...opacitySamples)).toBe(1);
    } else {
      expect(Math.min(...opacitySamples)).toBeLessThan(0.5);
      expect(opacitySamples.at(-1)).toBeCloseTo(1, 2);
    }
    expect(errors).toEqual([]);
  });
}

test('illustration panel follows the light and dark themes', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('radianthr-color-mode', 'light'));
  await page.goto('/login');
  const visual = page.locator('.login-visual');
  const logo = page.getByRole('img', { name: 'Trilliant Software Pvt. Ltd.' });
  await expect(logo).toHaveAttribute('src', '/trilliant-logo-light.png');
  await expect.poll(() => logo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(visual).toHaveCSS('background-color', 'rgb(234, 240, 252)');
  await expect(page.locator('.login-visual__footer')).toHaveCSS('color', 'rgb(74, 94, 128)');

  await page.getByRole('button', { name: 'Switch to dark mode' }).click();
  await expect(logo).toHaveAttribute('src', '/trilliant-logo.png');
  await expect.poll(() => logo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(visual).toHaveCSS('background-color', 'rgb(16, 28, 61)');
  await expect(page.locator('.login-visual__footer')).toHaveCSS('color', 'rgb(145, 161, 194)');

  await page.getByRole('button', { name: 'Switch to light mode' }).click();
  await expect(logo).toHaveAttribute('src', '/trilliant-logo-light.png');
  await expect(visual).toHaveCSS('background-color', 'rgb(234, 240, 252)');
});

test('shows the designed login screen without submitting credentials', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  const logo = page.getByRole('img', { name: 'Trilliant Software Pvt. Ltd.' });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  const illustration = page.locator('.login-visual__image');
  await expect(illustration).toBeVisible();
  expect(await illustration.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  await expectFieldHeight(
    page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }),
  );
  await expectFieldHeight(page.getByLabel(/^Password/));
  await expect(page.getByRole('button', { name: 'Show password' }).locator('svg path')).toHaveCount(
    1,
  );
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel(/^Password/)).toHaveAttribute('type', 'text');
  await expect(page.getByRole('button', { name: 'Hide password' }).locator('svg path')).toHaveCount(
    2,
  );
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(page.getByLabel(/^Password/)).toHaveAttribute('type', 'password');
  await expect(page.getByLabel(/Keep me signed in/)).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Microsoft', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter your username.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(
    page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('switches between mobile and organization sign-in without submitting an unverified mobile login', async ({
  page,
}) => {
  const posts = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(request.url());
  });
  await page.goto('/login');
  await page.getByRole('button', { name: 'Mobile', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Mobile', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  const mobile = page.getByRole('textbox', { name: 'Mobile' });
  await expect(mobile).toHaveAttribute('type', 'tel');
  await expect(mobile).toHaveAttribute('inputmode', 'numeric');
  await mobile.pressSequentially('a1b2');
  await expect(mobile).toHaveValue('12');
  await mobile.fill('9a8-7');
  await expect(mobile).toHaveValue('987');
  await mobile.clear();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByText('Enter your mobile number.')).toBeVisible();
  await mobile.fill('9876543210');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Mobile sign-in is not available yet.');
  expect(posts).toEqual([]);

  await page.getByRole('button', { name: 'Organization SSO', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }),
  ).toHaveValue('');
  await page
    .getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ })
    .fill('person@example.test');
  await expect(
    page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }),
  ).toHaveValue('person@example.test');
  await expect(page.getByRole('button', { name: 'Organization SSO', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('status')).toHaveCount(0);
});

test('fits desktop login, validation errors and popup errors without scrolling', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1366, height: 600 },
    { width: 1024, height: 600 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page.getByText('Enter your username.')).toBeVisible();
    await expect(page.getByText('Enter your password.')).toBeVisible();
    await page.getByRole('button', { name: 'Microsoft', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Microsoft sign-in could not be completed');

    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
      viewport.height,
    );
    const header = await page.locator('.login-panel__header').boundingBox();
    const content = await page.locator('.login-panel__content').boundingBox();
    expect(content.y).toBeGreaterThanOrEqual(header.y + header.height);
    expect(content.y + content.height).toBeLessThanOrEqual(viewport.height);
  }
});

test('previews password recovery without sending email or verifying a code', async ({ page }) => {
  const posts = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(request.url());
  });
  await page.goto('/login');
  await page
    .getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ })
    .fill('person@example.test');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Work email' })).toHaveValue(
    'person@example.test',
  );
  await page.getByRole('textbox', { name: 'Work email' }).fill('not-an-email');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText('Enter a valid work email.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Work email' }).fill('person@example.test');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Password recovery' })).toBeVisible();
  await expect(page.getByText('Preview only')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Preview code verification' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Change email' }).click();
  await expect(page.getByRole('textbox', { name: 'Work email' })).toHaveValue(
    'person@example.test',
  );
  await page.getByRole('button', { name: /Back to sign in/ }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  expect(posts).toEqual([]);
});

test('previews authenticator 2FA separately without authenticating', async ({ page }) => {
  const posts = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(request.url());
  });
  await page.goto('/login');
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('login-id');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Preview 2FA', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Two-factor authentication' })).toBeVisible();
  await expect(page.getByText(/Google Authenticator or Microsoft Authenticator/)).toBeVisible();
  await expect(page.getByRole('note')).toContainText('Do not enter a real authenticator code');
  await page.getByRole('button', { name: 'Verify and continue' }).click();
  await expect(page.getByText('Enter a 6-digit code.')).toBeVisible();
  await page.getByLabel(/^Authenticator code/).fill('123456');
  await expect(page.locator('.login-recovery__slots span').last()).toHaveClass(
    'login-recovery__slot--active',
  );
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 720 });
    const slots = page.locator('.login-recovery__slots span');
    await expect(slots).toHaveText(['1', '2', '3', '4', '5', '6']);
    const inputBox = await page.getByLabel(/^Authenticator code/).boundingBox();
    const buttonBox = await page.getByRole('button', { name: 'Verify and continue' }).boundingBox();
    expect(buttonBox.x).toBeCloseTo(inputBox.x, 1);
    expect(buttonBox.width).toBeCloseTo(inputBox.width, 1);
    const panelBox = await page.locator('.login-panel').boundingBox();
    const contentBox = await page.locator('.login-panel__content').boundingBox();
    expect(contentBox.y + contentBox.height / 2).toBeCloseTo(panelBox.y + panelBox.height / 2, 1);
    for (const element of [
      page.getByRole('button', { name: 'Verify and continue' }),
      page.getByRole('button', { name: 'Back to sign in', exact: true }),
      page.getByRole('navigation', { name: 'Support information' }),
    ]) {
      const box = await element.boundingBox();
      expect(box.x + box.width / 2).toBeCloseTo(panelBox.x + panelBox.width / 2, 1);
    }
    await expect(page.getByLabel(/^Authenticator code/)).toHaveCSS('box-shadow', 'none');
    let highlighted = 0;
    for (let index = 0; index < 6; index += 1) {
      await expect(slots.nth(index)).toBeVisible();
      const box = await slots.nth(index).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(inputBox.x);
      expect(box.x + box.width).toBeLessThanOrEqual(inputBox.x + inputBox.width + 0.1);
      if (
        (await slots.nth(index).evaluate((slot) => getComputedStyle(slot).boxShadow)) !== 'none'
      ) {
        highlighted += 1;
      }
    }
    expect(highlighted).toBe(1);
  }
  await page.getByLabel(/^Authenticator code/).press('Backspace');
  await expect(page.locator('.login-recovery__slots span').last()).toBeEmpty();
  await page.getByLabel(/^Authenticator code/).fill('123456');
  const fourthSlot = await page.locator('.login-recovery__slots span').nth(3).boundingBox();
  await page.mouse.click(fourthSlot.x + fourthSlot.width / 2, fourthSlot.y + fourthSlot.height / 2);
  await expect(page.locator('.login-recovery__slots span').nth(3)).toHaveClass(
    'login-recovery__slot--active',
  );
  await page.getByLabel(/^Authenticator code/).press('Backspace');
  await expect(page.getByLabel(/^Authenticator code/)).toHaveValue('12456');
  await page.getByLabel(/^Authenticator code/).fill('123456');
  await page.getByRole('button', { name: 'Verify and continue' }).click();
  await expect(page.getByRole('status')).toContainText('no access was granted');
  await expect(page.getByLabel(/^Authenticator code/)).toBeEmpty();
  await page.getByRole('button', { name: /Back to sign in/ }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByLabel(/^Password/)).toBeEmpty();
  expect(posts).toEqual([]);
  await page.goto('/core-settings/setup');
  await expect(page).toHaveURL(/\/login$/);
});

test('keeps the session on browser back to login and restores a protected route', async ({
  page,
}) => {
  await page.route('**/api/auth/login', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'content-type,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({
      headers,
      json: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test', ...navigationUser },
      },
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to workspace' }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);

  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await expect(page).toHaveURL(/\/settings\/appearance$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/settings\/appearance$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await expect(page).toHaveURL(/\/settings\/appearance$/);

  await page.route('**/api/auth/session', (route) => {
    expect(route.request().headers()['x-radiant-session']).toBe('1');
    return route.fulfill({
      json: { Status: 200, Token: 'test-token', User: { EmployeeID: 42, EmployeeName: 'Test' } },
    });
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Appearance', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/settings\/appearance$/);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(
    'test-token',
  );
});

test('requires server confirmation to sign out and blocks restoration afterward', async ({
  page,
}) => {
  let signedOut = false;
  const session = {
    Status: 200,
    Token: 'test-token',
    User: { EmployeeID: 42, EmployeeName: 'Test' },
  };
  await page.route('**/api/auth/session', (route) =>
    route.fulfill(signedOut ? { status: 401 } : { json: session }),
  );
  await page.route('**/api/auth/logout', (route) => {
    expect(route.request().method()).toBe('POST');
    expect(route.request().headers()['x-radiant-session']).toBe('1');
    signedOut = true;
    return route.fulfill({ status: 204 });
  });
  await page.route('**/api/auth/logout', (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto('/settings/appearance');
  const signOut = async () => {
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
  };
  await signOut();
  await expect(page.getByText(/Sign-out failed/)).toBeVisible();
  await signOut();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/settings/appearance');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('opens Authorization from initial setup and keeps the route protected', async ({ page }) => {
  await page.route('**/api/authorization/Menu/GetAllRole', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({
      headers,
      json: [
        {
          RDHR0000LIVID: 1,
          RDHR0000LIVName: 'HR Manager',
          RDHR0000LIVDescription: 'Manage HR access',
          EmployeeCount: 0,
          IsDeactivated: false,
          RDHR0000LIVPermission: true,
        },
      ],
    });
  });
  await page.route('**/api/authorization/UserAssigment/GetUsers/1', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({
      headers,
      json: [
        { EmployeeId: 1, EmployeeName: 'Alex Morgan', RoleName: 'HR Manager', IsAssigned: 1 },
        { EmployeeId: 2, EmployeeName: 'Taylor Reed', RoleName: 'Employee', IsAssigned: 0 },
      ],
    });
  });
  await page.route('**/api/auth/login', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'content-type,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({
      headers,
      json: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test', ...navigationUser },
      },
    });
  });

  await page.goto('/authorization/roles');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to workspace' }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await expect(page.getByRole('heading', { name: "Let's set up your organization" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Role and Access preview' })).toHaveCount(0);

  const navigation = page.getByRole('navigation', { name: 'Application areas' });
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await navigation.getByRole('button', { name: 'Authorization' }).click();
  await expect(page).toHaveURL(/\/authorization\/roles$/);
  await expect(page.getByRole('heading', { name: 'Role and Access', exact: true })).toBeVisible();
  await expect(page.getByRole('note')).toContainText('do not affect actual access');
  await expect(navigation.getByRole('button', { name: 'Authorization' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('navigation', { name: 'Core settings sections' })).toHaveCount(0);

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  await page.setViewportSize({ width: 1440, height: 900 });
  const roleSearch = page.getByRole('searchbox', { name: 'Search roles' });
  await expectSearchFocusRing(roleSearch);
  await roleSearch.fill('HR Manager');
  await expect(page.getByRole('button', { name: /^HR Manager/ })).toBeVisible();
  await page.getByRole('tab', { name: /User Assignment/ }).click();
  const employeeSearch = page.getByRole('searchbox', { name: 'Search employees' });
  await expectSearchFocusRing(employeeSearch);
  await employeeSearch.fill('Taylor');
  await expect(page.getByRole('checkbox', { name: 'Taylor Reed' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Alex Morgan' })).toHaveCount(0);
});

test('opens appearance settings and applies personal preferences', async ({ page }) => {
  await mockOrganizationCreation(page);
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
        User: { EmployeeID: 42, EmployeeName: 'Test User', ...navigationUser },
      },
    });
  });
  await page.goto('/settings/appearance');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to workspace' }).click();
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await expect(page).toHaveURL(/\/settings\/appearance$/);
  await expect(page.getByRole('heading', { name: 'Appearance', exact: true })).toBeVisible();
  await expect(page.locator('.core-topbar')).toBeVisible();
  const settingsIcon = page.getByRole('button', { name: 'Settings', exact: true }).locator('svg');
  await expect(settingsIcon).toBeVisible();
  await expect(settingsIcon).toHaveAttribute('aria-hidden', 'true');
  await expect(settingsIcon).toHaveCSS('width', '18px');
  await expect(settingsIcon).toHaveCSS('height', '18px');
  await expect(page.getByRole('navigation', { name: 'Application areas' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Core settings sections' })).toBeVisible();
  await expectSubnavToStayBelowTopbar(page);
  await page.getByRole('radio', { name: /^Light/ }).check();
  const controlSizes = await page.evaluate(() => {
    const size = (element) => {
      const { width, height } = element.getBoundingClientRect();
      return [width, height];
    };
    return {
      radio: size(document.querySelector('input[name="appearance-mode"]')),
      checkbox: size(document.querySelector('.appearance-preview__row .choice-field__input')),
      toggle: size(document.querySelector('.appearance-preview__row .toggle-field__track')),
      chipHeight: size(document.querySelector('.appearance-preview__row .status-chip'))[1],
    };
  });
  expect(controlSizes).toEqual({
    radio: [16, 16],
    checkbox: [16, 16],
    toggle: [34, 20],
    chipHeight: 22,
  });
  const previewCheckbox = page.getByRole('checkbox', { name: 'Same as registered' });
  const previewToggle = page.getByRole('switch', { name: 'Auto-generate codes' });
  await expect(previewCheckbox).toHaveCSS('background-color', 'rgb(42, 82, 190)');
  await expect(page.locator('.appearance-preview__row .toggle-field__track')).toHaveCSS(
    'background-color',
    'rgb(42, 82, 190)',
  );
  await previewCheckbox.uncheck();
  await page.getByText('Auto-generate codes', { exact: true }).click();
  await expect(previewToggle).not.toBeChecked();
  await expect(previewCheckbox).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('.appearance-preview__row .toggle-field__track')).toHaveCSS(
    'background-color',
    'rgb(211, 218, 230)',
  );
  await expect(page.locator('.appearance-preview__row .status-chip--success')).toHaveCSS(
    'background-color',
    'rgb(229, 246, 238)',
  );
  await page.getByRole('radio', { name: /^Dark/ }).check();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme-transition', 'true');
  expect(
    await page.locator('body').evaluate((element) => getComputedStyle(element).transitionDuration),
  ).toContain('0.22s');
  await expect(page.locator('.appearance-preview__row .status-chip--success')).toHaveCSS(
    'color',
    'rgb(131, 224, 174)',
  );
  await page.getByRole('radio', { name: /^Teal/ }).check();
  await expect(page.locator('html')).toHaveAttribute('data-color-theme', 'teal');
  await page.getByText('Increase contrast', { exact: true }).click();
  await page.getByText('Reduce motion', { exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-increase-contrast', 'true');
  await expect(page.locator('html')).toHaveAttribute('data-reduce-motion', 'true');
  expect(
    await page.evaluate(() => [
      localStorage.getItem('radianthr-color-mode'),
      localStorage.getItem('radianthr-color-theme'),
      localStorage.getItem('radianthr-increase-contrast'),
      localStorage.getItem('radianthr-reduce-motion'),
    ]),
  ).toEqual(['dark', 'teal', 'true', 'true']);
  await expect(page.getByRole('button', { name: 'Reset to organization default' })).toBeDisabled();
  await expect(page.getByRole('combobox', { name: 'Default mode' })).toBeDisabled();
  await page.getByRole('button', { name: 'Save and continue' }).click();
  await expect(page.getByRole('status')).toContainText('Preview only');
  await page.setViewportSize({ width: 320, height: 700 });
  await expectSubnavToStayBelowTopbar(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('button', { name: 'Back to previous page' }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await expect(page.getByRole('radio', { name: /^Dark/ })).toBeChecked();
  await expect(page.getByRole('radio', { name: /^Teal/ })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Increase contrast' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Reduce motion' })).toBeChecked();
  await page.getByRole('radio', { name: /^Light/ }).check();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByRole('radio', { name: /^Match system/ }).check();
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.locator('html')).toHaveAttribute('data-color-mode', 'light');
  await page
    .getByRole('navigation', { name: 'Core settings sections' })
    .getByRole('link', { name: 'Entities' })
    .click();
  await expect(page).toHaveURL(/\/core-settings\/entities$/);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await page.getByRole('button', { name: 'Back to previous page' }).click();
  await expect(page).toHaveURL(/\/core-settings\/entities$/);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await page
    .getByRole('navigation', { name: 'Application areas' })
    .getByRole('button', { name: 'Core Setting' })
    .click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  const initialSetupNavigation = page.getByRole('navigation', { name: 'Core settings sections' });
  for (const section of [
    'Organization profile',
    'Entities',
    'Departments',
    'Designations',
    'Countries and states',
  ]) {
    await expect(initialSetupNavigation.getByRole('button', { name: section })).toBeDisabled();
  }
  await page.setViewportSize({ width: 800, height: 900 });
  await page.getByRole('button', { name: 'Add organization' }).click();
  await page.getByRole('button', { name: 'No GSTIN? Enter details manually' }).click();
  await expect(page).toHaveURL(/\/core-settings\/company-profile$/);
  const checkConfirmAlignment = async () => {
    for (const [first, second] of [
      ['Organization name', 'Short name'],
      ['Industry type', 'Established date'],
    ]) {
      const [firstBox, secondBox] = await Promise.all([
        page.getByLabel(first, { exact: false }).boundingBox(),
        page.getByLabel(second, { exact: false }).boundingBox(),
      ]);
      expect(Math.abs(firstBox.y - secondBox.y)).toBeLessThan(1);
    }
  };
  await checkConfirmAlignment();
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page.getByLabel('Industry type', { exact: false })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await checkConfirmAlignment();
  await page.setViewportSize({ width: 1280, height: 900 });
  await checkConfirmAlignment();
  await page.getByLabel('Organization name', { exact: false }).fill('Preview Organization');
  await page.getByLabel('Short name', { exact: false }).fill('PREV');
  await page.getByLabel('Industry type', { exact: false }).click();
  await page.getByRole('option', { name: 'Information Technology and Services' }).click();
  await page.getByLabel(/Address line 1/).fill('Example Road');
  await page.getByLabel(/PIN code/).fill('411001');
  await page.getByLabel(/City/).fill('Pune');
  await page.getByLabel(/^State/).fill('Maharashtra');
  await page.getByLabel(/^Country/).fill('India');
  await page.getByRole('button', { name: 'Create organization' }).click();
  const doneCard = page.locator('.core-wizard-card--success');
  const doneProgress = page.getByRole('navigation', { name: 'Step 3 of 3' });
  await expect(doneProgress.locator('.is-complete')).toHaveCount(2);
  await expect(doneProgress.locator('[aria-current="step"]')).toContainText('Done');
  await expect(doneCard.locator('.core-done-mark')).toHaveCSS(
    'background-color',
    'rgb(229, 246, 238)',
  );
  expect((await doneCard.boundingBox()).width).toBe(740);
  await expect(doneCard.getByRole('heading')).toHaveText('Organization created successfully');
  await expect(page.getByText(/not saved in this preview|No organization was created/)).toHaveCount(
    0,
  );
  await page.setViewportSize({ width: 320, height: 900 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole('button', { name: 'Go to setup overview' }).click();
  await page
    .getByRole('navigation', { name: 'Core settings sections' })
    .getByRole('link', { name: 'Designations' })
    .click();
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [label, helper] of [
      ['Age', 'Must be 18 or older. Leave blank for no limit.'],
      ['Hiring budget per position', 'Must sit inside the salary range.'],
    ]) {
      const minimum = page.getByLabel(`${label} minimum`);
      const maximum = page.getByLabel(`${label} maximum`);
      const helperText = page.getByText(helper, { exact: true });
      await expect(helperText).toHaveCount(1);
      const [minimumBox, maximumBox, helperBox] = await Promise.all([
        minimum.boundingBox(),
        maximum.boundingBox(),
        helperText.boundingBox(),
      ]);
      expect(helperBox.y).toBeGreaterThanOrEqual(
        Math.max(minimumBox.y + minimumBox.height, maximumBox.y + maximumBox.height),
      );
    }
  }
  await page
    .getByRole('navigation', { name: 'Core settings sections' })
    .getByRole('link', { name: 'Departments' })
    .click();
  const subDepartments = page.locator('.core-department-subdepartments');
  const positions = await subDepartments.evaluate((panel) => {
    const cells = panel.querySelectorAll('tbody tr:first-child td');
    const inputs = panel.querySelectorAll('.core-subdepartment-add input');
    return [0, 1].map((index) => {
      const cell = cells[index];
      return {
        cellStart:
          cell.getBoundingClientRect().left + parseFloat(getComputedStyle(cell).paddingLeft),
        inputStart: inputs[index].getBoundingClientRect().left,
      };
    });
  });
  for (const position of positions) {
    expect(Math.abs(position.cellStart - position.inputStart)).toBeLessThan(1);
  }
  await expect(subDepartments.getByRole('cell', { name: 'Frontend', exact: true })).toHaveCSS(
    'font-weight',
    '600',
  );
  await page.setViewportSize({ width: 320, height: 900 });
  await expect(subDepartments.getByLabel('New sub-department name')).toBeVisible();
  await expect(subDepartments.getByLabel('Search employee')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

async function openGradesList(
  page,
  organization = { RDHR0000IID: 1, RDHR0000IName: 'First organization' },
) {
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test', SourceID: 'WEB', ...navigationUser },
      },
    }),
  );
  await page.route('**/core-settings/Organization/GetAllOrganization', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
    };
    return route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : {
            status: 200,
            headers,
            json: [organization],
          },
    );
  });
  const grade = {
    RDHR0000XVIIID_Encrypted: 'grade-1',
    RDHR0000XVIIName: 'L5 · Lead',
    RDHR0000XVIIDescription: 'Lead grade',
    IsDeactivated: null,
    DesignationCount: '2',
  };
  let gradeDeleted = false;
  await page.route('**/core-settings/Grade/GetAllGrade', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
    };
    return route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : {
            status: 200,
            headers,
            json: gradeDeleted ? [] : [grade],
          },
    );
  });
  await page.route('**/core-settings/Grade/CreateGrade', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id,content-type',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const body = route.request().postDataJSON();
    grade.RDHR0000XVIIName = body.RDHR0000XVIIName;
    grade.RDHR0000XVIIDescription = body.RDHR0000XVIIDescription;
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record created successfully', Icon: 'success' },
    });
  });
  await page.route('**/core-settings/Grade/DeleteGrade/*', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    gradeDeleted = true;
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record deleted successfully', Icon: 'success' },
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to workspace' }).click();
  await page.getByRole('link', { name: 'Grades', exact: true }).click();
}

test('edits an entity and deletes each structure type from tree icons', async ({ page }) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
  };
  const company = {
    RDHR0000IID: 1,
    organizationName: 'First organization',
    entities: [
      {
        entityId: 101,
        entityName: 'Entity A',
        RDHR0000IIID_Encrypted: 'entity-1',
        subEntities: [
          {
            subEntityId: 201,
            subEntityName: 'Sub A',
            RDHR0000IIIID_Encrypted: 'sub-1',
            cells: [{ cellId: 301, cellName: 'Cell A', RDHR0000IVID_Encrypted: 'cell-1' }],
          },
        ],
      },
    ],
  };
  await page.route('**/core-settings/SetupOverview/GetOrganizationStructure/*', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : { status: 200, headers, json: { organizations: [company] } },
    ),
  );
  await page.route('**/core-settings/Entity/GetEntityByID/*', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : {
            status: 200,
            headers,
            json: {
              RDHR0000IIID_Encrypted: 'entity-1',
              RDHR0000IIID: 101,
              RDHR0000IID: 1,
              RDHR0000IName: 'First organization',
              RDHR0000IIName: 'Entity detail',
              RDHR0000IIShortName: 'ENT',
              RDHR0000IIAddress: 'Address',
              PhoneNo: '1234567890',
              Email: 'entity@example.test',
              CreatedDate: '2026-01-02T03:04:05',
              CreatedByUser: null,
              SourceID: null,
              IsActive: true,
              IsDeactivated: false,
              LogoSameAsOrganization: true,
              Logo: null,
              Stamp: null,
            },
          },
    ),
  );
  const deletions = [];
  await page.route('**/core-settings/*/Delete*/*', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(route.request().method()).toBe('PATCH');
    const url = route.request().url();
    deletions.push(url.split('/').slice(-2).join('/'));
    if (url.includes('/Cell/')) company.entities[0].subEntities[0].cells = [];
    else if (url.includes('/SubEntity/')) company.entities[0].subEntities = [];
    else company.entities = [];
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record deleted successfully', Icon: 'success' },
    });
  });
  await openGradesList(page, {
    RDHR0000IID: 1,
    RDHR0000IName: 'First organization',
    RDHR0000IID_Encrypted: 'organization-1',
  });
  await page.getByRole('link', { name: /^Entities/ }).click();
  const tree = page.locator('.core-entity-tree');
  await tree.getByRole('button', { name: 'Entity A', exact: true }).hover();
  await tree.getByRole('button', { name: 'Edit Entity A' }).click();
  await expect(page.getByLabel('Entity name', { exact: false })).toHaveValue('Entity detail');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await tree.getByRole('button', { name: 'Expand Sub A' }).click();
  for (const [name, kind] of [
    ['Cell A', 'Cell'],
    ['Sub A', 'Sub-entity'],
    ['Entity A', 'Entity'],
  ]) {
    await tree.getByRole('button', { name, exact: true }).hover();
    await tree.getByRole('button', { name: `Delete ${name}` }).click();
    await page
      .getByRole('dialog', { name: `Delete ${name}?` })
      .getByRole('button', { name: 'Yes, delete' })
      .click();
    await expect(page.getByText(`${kind} deleted`, { exact: true })).toBeVisible();
    await expect(tree.getByRole('button', { name, exact: true })).toHaveCount(0);
  }
  expect(deletions).toEqual([
    'DeleteCell/cell-1',
    'DeleteSubEntity/sub-1',
    'DeleteEntity/entity-1',
  ]);
});

test('loads department details, edits sub-departments and deletes a department', async ({
  page,
}) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization,x-correlation-id,content-type',
  };
  const records = [
    { RDHR0000XIID_Encrypted: 'dept-1', RDHR0000XIName: 'Engineering', IsDeactivated: false },
    { RDHR0000XIID_Encrypted: 'dept-2', RDHR0000XIName: 'Operations', IsDeactivated: false },
  ];
  const subDepartments = [
    {
      RDHR0000XVID_Encrypted: 'sub-1',
      RDHR0000XVName: 'Support',
      RDHR0000XIId: 12,
      IsDeactivated: true,
    },
  ];
  await page.route('**/core-settings/Department/GetAllDepartment', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : { status: 200, headers, json: records },
    ),
  );
  let deletedId;
  await page.route('**/core-settings/Department/DeleteDepartment/*', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(route.request().method()).toBe('PATCH');
    deletedId = route.request().url().split('/').pop();
    const index = records.findIndex((item) => item.RDHR0000XIID_Encrypted === deletedId);
    if (index >= 0) records.splice(index, 1);
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record deleted successfully', Icon: 'success' },
    });
  });
  await page.route('**/core-settings/Entity/GetAllEntity', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : { status: 200, headers, json: [] },
    ),
  );
  await page.route('**/core-settings/Department/GetDepartmentByID/*', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const id = route.request().url().split('/').pop();
    const record = records.find((item) => item.RDHR0000XIID_Encrypted === id);
    return route.fulfill({
      status: 200,
      headers,
      json: {
        ...record,
        RDHR0000XIID: id === 'dept-1' ? '9' : '12',
        SubDepartments: id === 'dept-1' ? [] : subDepartments,
      },
    });
  });
  await page.route('**/core-settings/SubDepartment/GetSubDepartmentByID/*', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const id = route.request().url().split('/').pop();
    return route.fulfill({
      status: 200,
      headers,
      json: subDepartments.find((item) => item.RDHR0000XVID_Encrypted === id),
    });
  });
  let saved;
  await page.route('**/core-settings/SubDepartment/CreateSubDepartment', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    saved = route.request().postDataJSON();
    if (saved.RDHR0000XVID_Encrypted) {
      const sub = subDepartments.find(
        (item) => item.RDHR0000XVID_Encrypted === saved.RDHR0000XVID_Encrypted,
      );
      sub.RDHR0000XVName = saved.RDHR0000XVName;
    } else {
      subDepartments.push({
        RDHR0000XVID_Encrypted: 'sub-2',
        RDHR0000XVName: saved.RDHR0000XVName,
        RDHR0000XIId: saved.RDHR0000XIId,
      });
    }
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record created successfully', Icon: 'success' },
    });
  });
  await openGradesList(page);
  await page.getByRole('link', { name: /^Departments/ }).click();
  await expect(page.getByRole('textbox', { name: 'Department name', exact: true })).toHaveCount(0);
  await page.getByText('Engineering', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Department name', exact: true })).toHaveCount(0);
  await page
    .getByRole('group', { name: 'Engineering actions' })
    .getByRole('button', { name: 'Edit department' })
    .click();
  await expect(page.getByRole('textbox', { name: 'Department name', exact: true })).toHaveValue(
    'Engineering',
  );
  await page.locator('.core-catalog-list').getByText('Operations', { exact: true }).hover();
  await page
    .getByRole('group', { name: 'Operations actions' })
    .getByRole('button', { name: 'Edit department' })
    .click();
  await expect(page.getByRole('textbox', { name: 'Department name', exact: true })).toHaveValue(
    'Operations',
  );
  await expect(page.getByRole('cell', { name: 'Support', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'New sub-department name' }).fill('Facilities');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('Record created successfully')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Facilities', exact: true })).toBeVisible();
  expect(saved).toMatchObject({ RDHR0000XVName: 'Facilities', RDHR0000XIId: 12 });
  await page.getByRole('button', { name: 'Edit sub-department Support' }).click();
  await expect(page.getByRole('textbox', { name: 'Edit sub-department name' })).toHaveValue(
    'Support',
  );
  await page.getByRole('textbox', { name: 'Edit sub-department name' }).fill('Customer support');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Record created successfully').first()).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Customer support', exact: true })).toBeVisible();
  expect(saved).toMatchObject({
    RDHR0000XVID_Encrypted: 'sub-1',
    RDHR0000XVName: 'Customer support',
    RDHR0000XIId: 12,
    IsDeactivated: true,
  });
  await page.route('**/core-settings/SubDepartment/CreateSubDepartment', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : { status: 400, headers, json: { Message: 'Sub-department rejected', Icon: 'error' } },
    ),
  );
  const subName = page.getByRole('textbox', { name: 'New sub-department name' });
  await subName.fill('Draft sub-department');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('.toast--error')).toHaveText(/Sub-department rejected/);
  await expect(page.locator('.core-department-subdepartments .core-inline-notice')).toHaveCount(0);
  await expect(subName).toHaveValue('Draft sub-department');
  await page.getByRole('button', { name: 'Dismiss Sub-department rejected' }).click();
  await page.route('**/core-settings/Department/CreateDepartment', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : { status: 400, headers, json: { Message: 'Department rejected', Icon: 'error' } },
    ),
  );
  await page.getByRole('textbox', { name: 'Department code' }).fill('OPS');
  await page.getByRole('button', { name: 'Save department' }).click();
  await expect(page.locator('.toast--error')).toHaveText(/Department rejected/);
  await expect(page.getByRole('textbox', { name: 'Department code' })).toHaveValue('OPS');
  const table = page.getByRole('table', { name: 'Sub-departments' });
  await expect(table.getByRole('columnheader', { name: 'Head' })).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: 'Status' })).toHaveCount(0);
  await page.locator('.core-catalog-list').getByText('Operations', { exact: true }).hover();
  await page
    .getByRole('group', { name: 'Operations actions' })
    .getByRole('button', { name: 'Delete department' })
    .click();
  await page.getByRole('dialog').getByRole('button', { name: 'Yes, delete' }).click();
  await expect(page.getByText('Record deleted successfully')).toBeVisible();
  await expect(page.getByRole('group', { name: 'Operations actions' })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Department name', exact: true })).toHaveCount(0);
  expect(deletedId).toBe('dept-2');
});

test('creates a designation with live department and grade options', async ({ page }) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization,x-correlation-id,content-type',
  };
  await page.route('**/core-settings/Designation/GetAllDesignation', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : {
            status: 200,
            headers,
            json: [
              {
                RDHR0000XIIID_Encrypted: 'designation-1',
                RDHR0000XIIName: 'Senior Engineer',
                RDHR0000XIID: 8,
                RDHR0000XVIIID: 5,
                RDHR0000XVIIName: 'Grade option',
                RecruitmentApplicable: false,
              },
            ],
          },
    ),
  );
  await page.route('**/payroll/Dropdown/GetDropdowns', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const name = route.request().postDataJSON().Names[0];
    return route.fulfill({
      status: 200,
      headers,
      json: {
        Success: true,
        Data: { [name]: [{ Id: name === 'Department' ? 8 : 5, Name: `${name} option` }] },
      },
    });
  });
  let saved;
  await page.route('**/core-settings/Designation/CreateDesignation', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    saved = route.request().postDataJSON();
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record created successfully', Icon: 'success' },
    });
  });
  await openGradesList(page);
  await page.getByRole('link', { name: 'Designations', exact: true }).click();
  await page.getByRole('combobox', { name: 'Department', exact: true }).click();
  await page.getByRole('option', { name: 'Department option' }).click();
  await page.getByRole('combobox', { name: 'Level (grade)', exact: true }).click();
  await page.getByRole('option', { name: 'Grade option' }).click();
  await page.getByRole('button', { name: '＋ Add designation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Add designation' });
  await drawer.getByLabel('Designation name').fill('Engineer');
  await drawer.getByLabel('Designation code').fill('ENG');
  await drawer.getByRole('combobox', { name: /^Department/ }).click();
  await drawer.getByRole('option', { name: 'Department option' }).click();
  await drawer.getByRole('combobox', { name: /^Level \(grade\)/ }).click();
  await drawer.getByRole('option', { name: 'Grade option' }).click();
  await drawer.getByLabel('Salary range (CTC per year) minimum').fill('100000');
  await drawer.getByLabel('Salary range (CTC per year) maximum').fill('200000');
  await drawer.getByRole('switch', { name: 'Enable eligibility criteria' }).locator('..').click();
  await drawer.getByRole('button', { name: 'Save designation' }).click();
  await expect(page.getByText('Record created successfully')).toBeVisible();
  expect(saved).toMatchObject({
    RDHR0000XIIID_Encrypted: null,
    RDHR0000XIIName: 'Engineer',
    RDHR0000XIID: 8,
    RDHR0000XVIIID: 5,
    MinSalaryRange: 100000,
    MaxSalaryRange: 200000,
    RecruitmentApplicable: false,
    MinimumAge: null,
  });
});

test('groups, edits and deletes designations from the API list', async ({ page }) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization,x-correlation-id,content-type',
  };
  let records = [
    {
      RDHR0000XIIID_Encrypted: 'designation-1',
      RDHR0000XIIName: 'Engineer',
      RDHR0000XIID: 8,
      RDHR0000XVIIID: 5,
      RDHR0000XVIIName: 'L4-Senior',
      Code: 'ENG',
      IsDeactivated: null,
      RecruitmentApplicable: false,
      MinimumAge: 21,
      MaximumAge: 45,
      MinSalaryRange: 100000,
      MaxSalaryRange: 200000,
      KeyResponsibilities: 'Build software',
    },
    {
      RDHR0000XIIID_Encrypted: 'designation-2',
      RDHR0000XIIName: 'Unassigned role',
      RDHR0000XIID: null,
      RDHR0000XVIIID: null,
      RecruitmentApplicable: false,
    },
  ];
  await page.route('**/core-settings/Designation/GetAllDesignation', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : { status: 200, headers, json: records },
    ),
  );
  await page.route('**/payroll/Dropdown/GetDropdowns', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const name = route.request().postDataJSON().Names[0];
    return route.fulfill({
      status: 200,
      headers,
      json: {
        Success: true,
        Data: { [name]: [{ Id: name === 'Department' ? 8 : 5, Name: `${name} option` }] },
      },
    });
  });
  let updated;
  await page.route('**/core-settings/Designation/CreateDesignation', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    updated = route.request().postDataJSON();
    records[0] = { ...records[0], ...updated };
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record created successfully', Icon: 'success' },
    });
  });
  let deleted;
  await page.route('**/core-settings/Designation/DeleteDesignation/*', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(route.request().method()).toBe('PATCH');
    deleted = route.request().url().split('/').pop();
    records = records.filter((record) => record.RDHR0000XIIID_Encrypted !== deleted);
    return route.fulfill({
      status: 200,
      headers,
      json: { Message: 'Record deleted successfully', Icon: 'success' },
    });
  });
  await openGradesList(page);
  await page.getByRole('link', { name: 'Designations', exact: true }).click();
  const list = page.locator('.core-catalog-list');
  await expect(list.getByText('L4-Senior', { exact: true })).toBeVisible();
  await expect(list.getByText('Unassigned', { exact: true })).toBeVisible();
  const row = page.locator('.core-designation-row').filter({ hasText: 'Engineer' });
  await row.hover();
  await row.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.getByLabel('Designation name')).toHaveValue('Engineer');
  await page.getByLabel('Designation name').fill('Lead engineer');
  await page.getByRole('button', { name: 'Save designation' }).click();
  await expect(page.getByText('Record created successfully')).toBeVisible();
  expect(updated).toMatchObject({
    RDHR0000XIIID_Encrypted: 'designation-1',
    RDHR0000XIIName: 'Lead engineer',
    RDHR0000XVIIID: 5,
    RecruitmentApplicable: false,
    MinimumAge: 21,
  });
  await page.route('**/core-settings/Designation/CreateDesignation', (route) =>
    route.fulfill(
      route.request().method() === 'OPTIONS'
        ? { status: 204, headers }
        : {
            status: 400,
            headers,
            json: { Message: 'This Designation name is already registered', Icon: 'error' },
          },
    ),
  );
  await page.getByRole('button', { name: 'Save designation' }).click();
  await expect(page.locator('.toast--error')).toHaveText(
    /This Designation name is already registered/,
  );
  await expect(page.locator('.core-designation-form [role="alert"]')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Designation name' })).toHaveValue(
    'Lead engineer',
  );
  const updatedRow = page.locator('.core-designation-row').filter({ hasText: 'Lead engineer' });
  await updatedRow.hover();
  await updatedRow.getByRole('button', { name: 'Delete', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Delete Lead engineer?' })
    .getByRole('button', { name: 'Yes, delete' })
    .click();
  await expect(page.getByText('Record deleted successfully')).toBeVisible();
  await expect(updatedRow).toHaveCount(0);
  expect(deleted).toBe('designation-1');
  await expect(page.getByRole('button', { name: 'Unassigned role' })).toBeVisible();
});

test('reveals grade actions on hover and keyboard focus', async ({ page }) => {
  await openGradesList(page);
  const row = page.locator('.core-grade-list__item').filter({ hasText: 'L5 · Lead' });
  await expect(row.getByText('2 designations')).toBeVisible();
  const actions = row.locator('.core-grade-list__actions');
  await page.mouse.move(0, 0);
  await expect(actions).toHaveCSS('opacity', '0');
  await row.hover();
  await expect(actions).toHaveCSS('opacity', '1');
  await expect(row.getByRole('button', { name: 'Edit grade L5 · Lead' })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Add grade near L5 · Lead' })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Delete grade L5 · Lead' })).toBeVisible();

  await page.mouse.move(0, 0);
  await page.getByRole('searchbox', { name: 'Search grades' }).focus();
  await page.keyboard.press('Tab');
  await expect(row.getByRole('button', { name: 'Edit grade L5 · Lead' })).toBeFocused();
  await expect(actions).toHaveCSS('opacity', '1');
});

test('edits a grade and refreshes the API list', async ({ page }) => {
  await openGradesList(page);
  const row = page.locator('.core-grade-list__item').filter({ hasText: 'L5 · Lead' });
  await row.hover();
  await expect(row.getByRole('button', { name: 'Delete grade L5 · Lead' })).toBeEnabled();
  await expect(row.getByText('2 designations')).toBeVisible();
  await row.getByRole('button', { name: 'Edit grade L5 · Lead' }).click();
  await expect(page.getByRole('textbox', { name: 'Grade name' })).toHaveValue('L5 · Lead');
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue('Lead grade');
  await page.getByRole('textbox', { name: 'Grade name' }).fill('L5 · Principal');
  const request = page.waitForRequest(
    (req) => req.url().includes('/Grade/CreateGrade') && req.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save grade' }).click();
  expect((await request).postDataJSON()).toMatchObject({
    RDHR0000XVIIID_Encrypted: 'grade-1',
    RDHR0000XVIIName: 'L5 · Principal',
    RDHR0000XVIIDescription: 'Lead grade',
    CreatedByUser: 'Test',
    SourceID: 'WEB',
  });
  await expect(page.getByText('Record created successfully')).toBeVisible();
  await expect(
    page.locator('.core-grade-list__item').filter({ hasText: 'L5 · Principal' }),
  ).toBeVisible();
  await expect(
    page
      .locator('.core-grade-list__item')
      .filter({ hasText: 'L5 · Principal' })
      .getByText('2 designations'),
  ).toBeVisible();
});

test('shows the Grade API 400 message in an error toast', async ({ page }) => {
  await openGradesList(page);
  await page.route('**/core-settings/Grade/CreateGrade', (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id,content-type',
    };
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    return route.fulfill({
      status: 400,
      headers,
      json: { Message: 'This grade name is already registered', Icon: 'error' },
    });
  });
  const row = page.locator('.core-grade-list__item').filter({ hasText: 'L5 · Lead' });
  await row.hover();
  await row.getByRole('button', { name: 'Edit grade L5 · Lead' }).click();
  await page.getByRole('button', { name: 'Save grade' }).click();
  await expect(page.locator('.toast--error')).toHaveText(/This grade name is already registered/);
  await expect(page.locator('.core-grade-editor [role="alert"]')).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Grade name' })).toHaveValue('L5 · Lead');
});

test('confirms Grade deletion and refreshes the list', async ({ page }) => {
  await openGradesList(page);
  const row = page.locator('.core-grade-list__item').filter({ hasText: 'L5 · Lead' });
  await row.hover();
  await row.getByRole('button', { name: 'Delete grade L5 · Lead' }).click();
  const dialog = page.getByRole('dialog', { name: 'Delete L5 · Lead?' });
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(row).toBeVisible();
  await row.hover();
  await row.getByRole('button', { name: 'Delete grade L5 · Lead' }).click();
  const request = page.waitForRequest(
    (req) => req.url().includes('/Grade/DeleteGrade/grade-1') && req.method() === 'PATCH',
  );
  await dialog.getByRole('button', { name: 'Yes, delete' }).click();
  expect((await request).method()).toBe('PATCH');
  await expect(page.getByText('Record deleted successfully')).toBeVisible();
  await expect(row).toHaveCount(0);
  await expect(page.getByText('No grades found.')).toBeVisible();
});

test.describe('grade actions on touch devices', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('remain visible without hover', async ({ page }) => {
    await openGradesList(page);
    const row = page.locator('.core-grade-list__item').filter({ hasText: 'L5 · Lead' });
    await expect(row.getByRole('button', { name: 'Edit grade L5 · Lead' })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Add grade near L5 · Lead' })).toBeVisible();
    await expect(row.getByRole('button', { name: 'Delete grade L5 · Lead' })).toBeVisible();
  });
});

test('shares the navbar between setup and organization profile', async ({ page }) => {
  await page.route('**/api/auth/login', async (route) => {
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
  await page.route('**/core-settings/Organization/GetAllOrganization', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({
      status: 200,
      headers,
      json: [
        { RDHR0000IID: 1, RDHR0000IName: 'First organization' },
        { RDHR0000IID: 2, RDHR0000IName: 'Second organization' },
      ],
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to workspace' }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await expect(page.getByRole('heading', { name: 'Set up First organization' })).toBeVisible();
  await expect(page.getByText('Preview only: setup progress is sample data.')).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Core settings sections' }).getByRole('link', {
      name: /^Organization profile/,
    }),
  ).toBeVisible();

  const topbar = page.locator('.core-topbar');
  await expect(topbar.getByText('Northwind')).toBeVisible();
  await expect(topbar.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
  await topbar.getByRole('button', { name: 'Current organization: First organization' }).click();
  await page.getByRole('menuitem', { name: /Second organization/ }).click();
  await expect(page.getByRole('heading', { name: 'Set up Second organization' })).toBeVisible();

  await page.evaluate(() => {
    window.history.pushState({}, '', '/core-settings/company-profile');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(topbar.getByText('Northwind')).toBeVisible();
  await expect(topbar.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible();
  await expect(
    topbar.getByRole('button', { name: 'Current organization: Second organization' }),
  ).toBeVisible();
});

test('signs in only after a successful login response', async ({ page }) => {
  await mockOrganizationCreation(page);
  let loginRequests = 0;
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

    loginRequests += 1;
    await route.fulfill({
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*' },
      json: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test User', ...navigationUser },
      },
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Two-factor authentication (demo)', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('note')).toContainText(
    'already signed in with backend-validated credentials',
  );
  await expect(page.getByLabel(/^Authenticator code/)).toHaveValue('123456');
  expect(loginRequests).toBe(1);
  await page.getByRole('button', { name: 'Continue to workspace', exact: true }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  expect(loginRequests).toBe(1);
  await expect(page.locator('.core-rail')).toBeVisible();
  await expect(page.locator('.core-topbar')).toBeVisible();
  await expect(
    page.getByRole('searchbox', { name: 'Search employees, settings, actions' }),
  ).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Core settings sections' })).toBeVisible();
  await expect(page.getByRole('heading', { name: "Let's set up your organization" })).toBeVisible();
  const setupTopbar = page.locator('.core-topbar');
  const setupTopbarHeight = (await setupTopbar.boundingBox()).height;
  const setupNavFont = await setupTopbar
    .locator('.app-topbar__organization')
    .evaluate((element) => getComputedStyle(element).fontSize);
  const setupSearchFont = await page
    .getByRole('searchbox', { name: 'Search employees, settings, actions' })
    .evaluate((element) => getComputedStyle(element).fontSize);
  const setupSearchHeight = (await page.locator('.app-topbar__search').boundingBox()).height;
  await expect(page.locator('.core-topbar')).toContainText('No organization yet');
  await expect(page.getByRole('button', { name: 'Account menu' })).toBeVisible();
  await expect(page.locator('.core-initial-setup__handy-icon svg')).toHaveCount(3);
  await expect(page.locator('.core-initial-setup__number svg')).toHaveCount(5);
  await page.getByRole('button', { name: 'Import from spreadsheet' }).click();
  await expect(page.getByRole('status')).toContainText(
    'Spreadsheet import is not connected in this preview.',
  );

  for (const [path, step] of [
    ['/core-settings/organization/gstin', 1],
    ['/core-settings/organization/confirm', 2],
    ['/core-settings/organization/done', 3],
  ]) {
    await page.evaluate((nextPath) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await expect(page.locator('.core-rail')).toHaveCount(0);
    await expect(page.locator('.core-topbar')).toBeVisible();
    expect((await setupTopbar.boundingBox()).height).toBe(setupTopbarHeight);
    await expect(page.locator('.core-topbar__wizard-title > strong')).toHaveCSS(
      'font-size',
      setupNavFont,
    );
    await expect(page.getByRole('button', { name: 'Exit setup' })).toHaveCSS(
      'font-size',
      setupNavFont,
    );
    await expect(page.locator('.core-wizard-card h1')).toHaveCSS(
      'font-size',
      step === 3 ? '18px' : '30px',
    );
    await expect(page.locator('.core-wizard-card > p').first()).toHaveCSS('font-size', '14px');
    await expect(page.locator('.core-topbar')).toContainText('Add organization');
    await expect(page.getByRole('button', { name: 'Exit setup' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Account menu' })).toHaveCount(0);
    await expect(page.getByRole('navigation', { name: `Step ${step} of 3` })).toBeVisible();
    await expect(page.locator('.core-wizard-progress [aria-current="step"]')).toHaveCount(1);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  for (const path of [
    '/core-settings/organization/gstin',
    '/core-settings/organization/confirm',
    '/core-settings/organization/done',
  ]) {
    await page.evaluate((nextPath) => {
      window.history.pushState({}, '', nextPath);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
    await expect(page.getByRole('button', { name: 'Exit setup' })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await page.getByRole('button', { name: 'Exit setup' }).click();
  await expect(page.getByRole('heading', { name: "Let's set up your organization" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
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
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByLabel(/^Authenticator code/)).toHaveValue('123456');
  await page.getByRole('button', { name: 'Continue to workspace', exact: true }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole('button', { name: /Add organization/ }).click();
  await expect(page).toHaveURL(/\/core-settings\/organization\/gstin$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await page.route('**/api/core-settings/GST/GetCompanyByGSTIN*', async (route) => {
    const request = route.request();
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id',
      'Access-Control-Allow-Methods': 'GET',
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(request.method()).toBe('GET');
    expect(request.headers().authorization === 'Bearer test-token').toBe(true);
    expect(new URL(request.url()).searchParams.get('gstin')).toBe('27ABCDE1234F1Z5');
    await route.fulfill({
      headers,
      json: {
        RDHR0000IName: 'Example Industries',
        ShortName: 'EXI',
        IndustryType: 'Wholesale Trade',
        EstablishedDate: '2026-12-18T05:46:46.136Z',
        PAN: 'ABCDE1234F',
        GSTNumber: '27ABCDE1234F1Z5',
        AddressLine1: 'Example Road',
        City: 'Pune',
        PostalCode: '411001',
        GSTRegistrationStatus: 'Active',
      },
    });
  });
  await page.getByLabel(/GST number/).fill('27abcde1234f1z5');
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/\/core-settings\/organization\/confirm$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Confirm your details' })).toBeVisible();
  await expect(page.getByLabel(/Organization name/)).toHaveValue('Example Industries');
  await expect(page.getByLabel(/Short name/)).toHaveValue('EXI');
  await expect(page.getByLabel(/Industry type/)).toContainText('Wholesale Trade');
  await expect(page.getByLabel(/Established date/)).toHaveValue('2026-12-18');
  await expect(page.getByText('Example Road, Pune, 411001')).toBeVisible();
  await expect(page.getByText('ABCDE1234F', { exact: true })).toBeVisible();
  await page.getByLabel('Organization name', { exact: false }).fill('Preview Organization');
  await page.getByLabel('Short name', { exact: false }).fill('PREV');
  await page.getByLabel('Industry type', { exact: false }).click();
  await page.getByRole('option', { name: 'Information Technology and Services' }).click();
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page).toHaveURL(/\/core-settings\/organization\/done$/);
  await expect(page.locator('.core-rail')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Organization created successfully' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Complete organization profile' }).click();
  await expect(page).toHaveURL(/\/core-settings\/setup$/);
  await expect(page.locator('.core-rail')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Organization structure' })).toBeVisible();

  const setupNavigation = page.getByRole('navigation', { name: 'Core settings sections' });
  for (const section of [
    'Organization profile',
    'Entities',
    'Departments',
    'Designations',
    'Countries and states',
  ]) {
    await setupNavigation.getByRole('link', { name: new RegExp(`^${section}`) }).click();
    await expect(page.locator('.core-rail')).toBeVisible();
    await expect(page.locator('.core-topbar')).toBeVisible();
    if (section === 'Organization profile') {
      expect((await setupTopbar.boundingBox()).height).toBe(setupTopbarHeight);
      await expect(page.locator('.app-topbar__organization')).toHaveCSS('font-size', setupNavFont);
      await expect(
        page.getByRole('searchbox', { name: 'Search employees, settings, actions' }),
      ).toHaveCSS('font-size', setupSearchFont);
      expect((await page.locator('.app-topbar__search').boundingBox()).height).toBe(
        setupSearchHeight,
      );
      await expect(page.locator('.core-profile-heading h1')).toHaveCSS('font-size', '24px');
      await expect(page.locator('.core-profile-heading p')).toHaveCSS('font-size', '12px');
    }
    await setupNavigation.getByRole('link', { name: 'Setup overview' }).click();
    await expect(page.locator('.core-rail')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Organization structure' })).toBeVisible();
  }

  await expect(setupNavigation.getByRole('link', { name: /^Grades/ })).toHaveCount(0);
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
  await page.getByRole('link', { name: /Organization profile/ }).click();
  await expect(page.getByRole('region', { name: 'Sample setup progress' })).toBeVisible();
  await expect(page.getByText('Create a new organization without a GSTIN.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Organization name' })).toHaveValue('');
  await expectFieldHeight(page.getByLabel('Upload Logo'));
  await expectFieldHeight(page.getByLabel('Upload Organization stamp'));
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  const sections = page.getByRole('navigation', { name: 'Organization profile sections' });
  await sections.getByRole('link', { name: 'Branding' }).click();
  await expect(sections.getByRole('link', { name: 'Branding' })).toHaveAttribute(
    'aria-current',
    'location',
  );
  await expect(
    page.getByRole('navigation', { name: 'Core settings sections' }).getByRole('link', {
      name: /Organization profile/,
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

async function mockOrganizationCreation(page) {
  await page.route('**/api/core-settings/Organization/CreateOrganization', async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'authorization,x-correlation-id,content-type',
      'Access-Control-Allow-Methods': 'POST',
    };
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    expect(request.method()).toBe('POST');
    expect(request.headers()['content-type']).toContain('multipart/form-data; boundary=');
    await route.fulfill({ headers, json: { Message: 'Created', Icon: 'success' } });
  });
}

test('does not request a session in the authenticator preview', async ({ page }) => {
  const posts = [];
  page.on('request', (request) => {
    if (request.method() === 'POST') posts.push(request.url());
  });

  for (const loginId of ['test@example.test', 'test-user', '12345']) {
    await page.goto('/login');
    await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill(loginId);
    await page.getByLabel(/^Password/).fill('example');
    await page.getByRole('button', { name: 'Preview 2FA', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Two-factor authentication' })).toBeVisible();
    await expect(page.getByText(loginId, { exact: true })).toBeVisible();
  }
  expect(posts).toEqual([]);
  await page.goto('/core-settings/setup');
  await expect(page).toHaveURL(/\/login$/);
});

test('rejects a login response without a session', async ({ page }) => {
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
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('unexpected response');
  await expect(page.getByRole('heading', { name: 'Two-factor authentication (demo)' })).toHaveCount(
    0,
  );
  await page.goto('/core-settings/setup');
  await expect(page).toHaveURL(/\/login$/);
});
