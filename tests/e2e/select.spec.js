import { expect, test } from '@playwright/test';

test('searchable department select works inside the drawer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
      json: { Status: 200, Token: 'test-token', User: { EmployeeID: 42, EmployeeName: 'Test' } },
    });
  });

  await page.goto('/login');
  await page.getByRole('textbox', { name: /Work Email \/ User Name \/ Login ID/ }).fill('test');
  await page.getByLabel(/^Password/).fill('example');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to workspace' }).click();
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('button', { name: 'More appearance settings' }).click();
  await page.getByRole('link', { name: 'Organization profile', exact: true }).click();
  const industry = page.getByRole('combobox', { name: /Industry type/ });
  await expect(industry).toHaveCSS('height', '40px');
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
