import { expect, test } from '@playwright/test';

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 844 },
]) {
  test(`calendar works at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/tests/e2e/fixtures/calendar-picker.html');
    const date = page.getByRole('textbox', { name: 'Date of joining' });
    await expect(date).toHaveCSS('height', '40px');
    await page.getByRole('button', { name: 'Open Date of joining' }).click();
    const calendar = page.getByRole('dialog', { name: 'Date of joining picker' });
    await expect(calendar).toBeVisible();
    await calendar.getByRole('button', { name: 'Sunday, 10 January 2027' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(calendar.getByRole('button', { name: 'Monday, 11 January 2027' })).toBeFocused();
    await calendar.getByRole('button', { name: 'Previous month' }).click();
    await calendar.getByRole('button', { name: 'Tuesday, 22 December 2026' }).click();
    await expect(date).toHaveValue('22/12/2026');

    await page.getByRole('button', { name: 'Open Leave period' }).click();
    const range = page.getByRole('dialog', { name: 'Leave period picker' });
    await expect(range.getByText('12 days (1 holiday)')).toBeVisible();
    const box = await range.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(await range.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
      true,
    );
    await page.keyboard.press('Escape');
    await expect(range).toBeHidden();

    await page.evaluate((height) => {
      document.getElementById('root').style.marginTop = `${height - 180}px`;
    }, viewport.height);
    await page.getByRole('button', { name: 'Open Leave period' }).click();
    const nearBottom = await range.boundingBox();
    expect(nearBottom.y).toBeGreaterThanOrEqual(0);
    expect(nearBottom.y + nearBottom.height).toBeLessThanOrEqual(viewport.height);
  });
}
