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
