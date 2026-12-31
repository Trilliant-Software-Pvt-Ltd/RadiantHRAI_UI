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

test('edit and delete icons keep their colors across screen styles, themes, and states', async ({
  page,
}) => {
  const contexts = [
    [
      'core-tree-row__actions',
      'core-tree-action core-tree-action--edit',
      'core-tree-action--delete',
    ],
    ['core-state-actions', 'core-catalog-table-edit', 'core-catalog-table-edit core-state-delete'],
    [
      'core-department-row__actions',
      'core-department-row__action',
      'core-department-row__action--delete',
    ],
    [
      'core-designation-row__actions',
      'core-designation-row__action',
      'core-designation-row__action--delete',
    ],
    ['core-grade-list__actions', '', 'core-grade-list__delete'],
    ['attendance-punch-row-actions', '', 'attendance-punch-delete'],
    ['attendance-shift-row-actions', '', 'attendance-shift-delete'],
    ['attendance-request-row-actions', '', 'attendance-request-delete'],
    ['entity-mapping__row-actions', '', 'entity-mapping__delete-action'],
    ['role-access__header-actions', '', ''],
  ];
  await page.setContent(
    contexts
      .map(
        ([context, editClass, deleteClass]) => `
          <div class="${context}" style="opacity: 1; pointer-events: auto">
            ${['edit', 'delete']
              .map(
                (action) => `
                  <button class="button button--small button--text ${action === 'edit' ? editClass : deleteClass}" aria-label="${context} ${action}">
                    <span><svg class="action-icon--${action}" width="16" height="16" aria-hidden="true"></svg></span>
                  </button>
                `,
              )
              .join('')}
          </div>
        `,
      )
      .join(''),
  );
  for (const path of [
    ['src', 'shared', 'styles', 'tokens.css'],
    ['src', 'shared', 'styles', 'components.css'],
    ['src', 'admin', 'feature', 'core-settings', 'components', 'core-settings.css'],
    ['src', 'admin', 'feature', 'attendance', 'attendance.css'],
    ['src', 'admin', 'feature', 'authorization', 'components', 'role-access.css'],
  ]) {
    await page.addStyleTag({ path: resolve(...path) });
  }

  for (const mode of ['light', 'dark']) {
    for (const palette of ['navy', 'teal']) {
      await page.locator('html').evaluate(
        (element, { mode, palette }) => {
          element.dataset.colorMode = mode;
          element.dataset.colorTheme = palette;
        },
        { mode, palette },
      );
      for (const [context] of contexts) {
        for (const action of ['edit', 'delete']) {
          const button = page.getByRole('button', { name: `${context} ${action}`, exact: true });
          const icon = button.locator('svg');
          if (context === 'core-state-actions') {
            await expect(icon).toHaveCSS('width', '16px');
            await expect(icon).toHaveCSS('height', '16px');
          }
          const color =
            action === 'edit'
              ? mode === 'dark'
                ? 'rgb(130, 164, 255)'
                : 'rgb(42, 82, 190)'
              : mode === 'dark'
                ? 'rgb(255, 154, 154)'
                : 'rgb(214, 69, 69)';
          await expect(icon).toHaveCSS('color', color);
          await button.hover();
          await expect(icon).toHaveCSS('color', color);
          await button.focus();
          await expect(icon).toHaveCSS('color', color);
          await button.evaluate((element) => {
            element.disabled = true;
          });
          await expect(icon).toHaveCSS(
            'color',
            mode === 'dark' ? 'rgb(100, 112, 138)' : 'rgb(138, 147, 166)',
          );
          await button.evaluate((element) => {
            element.disabled = false;
          });
        }
      }
    }
  }
});
