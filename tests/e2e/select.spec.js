import { expect, test } from '@playwright/test';

test('searchable department select works inside the drawer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
      json: { Status: 200, Token: 'test-token', User: { EmployeeID: 42, EmployeeName: 'Test' } },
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
