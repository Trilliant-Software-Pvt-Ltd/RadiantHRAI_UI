import { resolve } from 'node:path';
import { test, expect } from '@playwright/test';

for (const viewport of [
  { width: 1280, height: 800 },
  { width: 390, height: 340 },
]) {
  test(`organization menu scrolls within the viewport at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.setContent(`
      <style>body { margin: 0; }</style>
      <div style="position: relative; height: 58px">
        <div class="core-org-menu" role="menu" aria-label="Organizations">
          <p class="core-org-menu__caption">SWITCH ORGANIZATION</p>
          <button role="menuitem">Organization 1</button>
        </div>
      </div>
    `);
    await page.addStyleTag({
      path: resolve('src', 'admin', 'feature', 'core-settings', 'components', 'core-settings.css'),
    });

    const menu = page.getByRole('menu', { name: 'Organizations' });
    expect(await menu.evaluate((element) => element.scrollHeight <= element.clientHeight)).toBe(
      true,
    );
    await menu.evaluate((element) => {
      for (let index = 2; index <= 30; index += 1) {
        const button = document.createElement('button');
        button.textContent = `Organization ${index}`;
        button.setAttribute('role', 'menuitem');
        element.append(button);
      }
    });

    const box = await menu.boundingBox();
    expect(box.height).toBeLessThanOrEqual(400);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height - 16);
    expect(await menu.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
      true,
    );
    await menu.getByRole('menuitem', { name: 'Organization 30' }).scrollIntoViewIfNeeded();
    expect(await menu.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  });
}

test('organization menu contains large logos and long names within each row', async ({ page }) => {
  const image = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><rect width="600" height="300" fill="red"/></svg>',
  )}`;
  await page.setContent(`
    <div style="position: relative; height: 58px">
      <div class="core-org-menu" role="menu" aria-label="Organizations">
        <button role="menuitem">
          <span class="core-organization-mark core-organization-mark--image"><img src="${image}" alt="First logo"></span>
          <span><strong>FirstOrganizationWithAVeryLongUnbrokenNameThatMustStayInsideTheMenu</strong><small>Current organization</small></span>
        </button>
        <button role="menuitem">
          <span class="core-organization-mark">SC</span>
          <span><strong>Second organization</strong></span>
        </button>
      </div>
    </div>
  `);
  await page.addStyleTag({
    path: resolve('src', 'admin', 'feature', 'core-settings', 'components', 'core-settings.css'),
  });

  const menu = page.getByRole('menu', { name: 'Organizations' });
  const rows = menu.getByRole('menuitem');
  const logo = page.getByRole('img', { name: 'First logo' });
  await expect(logo).toHaveJSProperty('naturalWidth', 600);
  await expect(logo.locator('..')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(rows.nth(1).locator('.core-organization-mark')).toHaveCSS(
    'background-color',
    'rgb(21, 167, 123)',
  );
  const [logoBox, firstRowBox, secondRowBox] = await Promise.all([
    logo.boundingBox(),
    rows.nth(0).boundingBox(),
    rows.nth(1).boundingBox(),
  ]);
  expect(logoBox.width).toBe(18);
  expect(logoBox.height).toBe(18);
  expect(logoBox.y).toBeGreaterThanOrEqual(firstRowBox.y);
  expect(logoBox.y + logoBox.height).toBeLessThanOrEqual(firstRowBox.y + firstRowBox.height);
  expect(firstRowBox.y + firstRowBox.height).toBeLessThanOrEqual(secondRowBox.y);
  expect(await menu.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
});
