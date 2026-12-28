import { resolve } from 'node:path';
import { test, expect } from '@playwright/test';

test('nested entity actions fit in a narrow structure tree', async ({ page }) => {
  const actions = (name) =>
    ['Edit', 'Add', 'Delete']
      .map(
        (action) =>
          `<button class="button button--small button--text core-tree-action" aria-label="${action} ${name}"><svg viewBox="0 0 24 24"></svg></button>`,
      )
      .join('');
  await page.setContent(`
    <style>* { box-sizing: border-box; }</style>
    <aside class="core-entity-tree" style="width: 280px">
      <div class="core-tree-nested">
        <div class="core-tree-row core-tree-row--nested">
          <span class="core-tree-toggle"></span>
          <button class="core-tree-item core-tree-item--sub"><span class="core-tree-item__icon"></span><span>A very long sub-entity name</span></button>
          <div class="core-tree-row__actions" role="group" aria-label="Sub-entity actions">${actions('sub-entity')}</div>
        </div>
        <div class="core-tree-nested">
          <div class="core-tree-row">
            <button class="core-tree-item core-tree-item--cell"><span class="core-tree-item__icon"></span><span>A very long cell name</span></button>
            <div class="core-tree-row__actions" role="group" aria-label="Cell actions">${actions('cell')}</div>
          </div>
        </div>
      </div>
    </aside>
  `);
  for (const path of [
    ['src', 'shared', 'styles', 'tokens.css'],
    ['src', 'shared', 'styles', 'components.css'],
    ['src', 'admin', 'feature', 'core-settings', 'components', 'core-settings.css'],
  ]) {
    await page.addStyleTag({ path: resolve(...path) });
  }

  const tree = page.locator('.core-entity-tree');
  expect(await tree.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  for (const kind of ['Sub-entity', 'Cell']) {
    const group = page.getByRole('group', { name: `${kind} actions` });
    await group.locator('..').hover();
    await expect(group).toHaveCSS('opacity', '1');
    const buttons = group.getByRole('button');
    const boxes = await Promise.all([0, 1, 2].map((index) => buttons.nth(index).boundingBox()));
    expect(boxes[0].x + boxes[0].width).toBeLessThanOrEqual(boxes[1].x);
    expect(boxes[1].x + boxes[1].width).toBeLessThanOrEqual(boxes[2].x);
    const treeBox = await tree.boundingBox();
    expect(boxes[2].x + boxes[2].width).toBeLessThanOrEqual(treeBox.x + treeBox.width);
  }
});
