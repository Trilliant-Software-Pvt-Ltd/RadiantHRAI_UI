import { expect, test } from '@playwright/test';

const contexts = [
  ['profile', 760],
  ['entities', 760],
  ['departments', 760],
  ['grades', 760],
  ['designations', 760],
  ['roles', 1000],
  ['punch', 800],
  ['shifts', 1000],
  ['requests', 900],
  ['holidays', 1000],
];

for (const [context, breakpoint] of contexts) {
  test(`${context} sidebar stays sticky, respects form/viewport bounds, and stacks normally`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/tests/e2e/fixtures/sticky-sidebar.html');
    await page.evaluate((context) => window.renderSidebarFixture({ context }), context);
    const panel = page.getByRole('navigation', { name: 'Page sections' });
    const content = page.getByRole('main');
    await expect(panel).toHaveCSS('position', 'sticky');
    const naturalHeight = (await panel.boundingBox()).height;
    expect(naturalHeight).toBe(270);

    await page.evaluate(() => window.scrollTo(0, 250));
    await expect.poll(async () => (await panel.boundingBox()).y).toBe(118);
    const contentBeforeScroll = (await content.boundingBox()).y;
    await page.evaluate(() => window.scrollBy(0, 150));
    expect((await panel.boundingBox()).y).toBe(118);
    expect((await panel.boundingBox()).height).toBe(naturalHeight);
    expect((await content.boundingBox()).y).toBeLessThan(contentBeforeScroll);

    await page.evaluate(() => {
      window.scrollTo(0, 0);
      window.renderSidebarFixture({ count: 80, height: 240 });
    });
    await expect.poll(async () => (await content.boundingBox()).height).toBe(240);
    await expect.poll(async () => (await panel.boundingBox()).height).toBe(270);
    expect(await panel.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(
      true,
    );
    const hiddenScrollbar = 'rgba(0, 0, 0, 0) rgba(0, 0, 0, 0)';
    await page.mouse.move(1200, 0);
    await expect(panel).toHaveCSS('scrollbar-width', 'thin');
    await expect(panel).toHaveCSS('scrollbar-color', hiddenScrollbar);
    await panel.hover();
    await expect(panel).not.toHaveCSS('scrollbar-color', hiddenScrollbar);
    await page.mouse.move(1200, 0);
    await expect(panel).toHaveCSS('scrollbar-color', hiddenScrollbar);
    const documentScroll = await page.evaluate(() => window.scrollY);
    await panel.getByRole('link').last().focus();
    await expect(panel).not.toHaveCSS('scrollbar-color', hiddenScrollbar);
    expect(await panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(documentScroll);

    await page.evaluate(() => window.renderSidebarFixture({ height: 1400 }));
    await expect.poll(async () => (await panel.boundingBox()).height).toBe(662);
    await page.setViewportSize({ width: 1280, height: 600 });
    await expect.poll(async () => (await panel.boundingBox()).height).toBe(462);
    await page.setViewportSize({ width: 1280, height: 320 });
    await expect.poll(async () => (await panel.boundingBox()).height).toBe(182);

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const panelBottom = await panel.boundingBox();
    const contentBottom = await content.boundingBox();
    expect(panelBottom.y + panelBottom.height).toBeLessThanOrEqual(
      contentBottom.y + contentBottom.height + 1,
    );

    await page.evaluate(() => {
      window.scrollTo(0, 0);
      window.renderSidebarFixture({ count: 2 });
    });
    await page.setViewportSize({ width: breakpoint, height: 800 });
    await expect(panel).toHaveCSS('position', 'static');
    await expect(panel).toHaveCSS('min-height', '0px');
    await expect(panel).toHaveCSS('max-height', 'none');
    await expect(panel).toHaveCSS('overflow-y', 'visible');
    expect((await panel.boundingBox()).height).toBeGreaterThan(0);
    expect((await panel.boundingBox()).height).toBeLessThan(270);
    const panelBox = await panel.boundingBox();
    expect((await content.boundingBox()).y).toBeGreaterThanOrEqual(panelBox.y + panelBox.height);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
  });
}

test('a sidebar remains usable before a form is selected', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/tests/e2e/fixtures/sticky-sidebar.html');
  await page.evaluate(() =>
    window.renderSidebarFixture({
      context: 'departments',
      height: 0,
      count: 80,
      constrainToContent: false,
    }),
  );
  const panel = page.getByRole('navigation', { name: 'Page sections' });
  await expect.poll(async () => (await panel.boundingBox()).height).toBe(662);
  await panel.getByRole('link').last().focus();
  expect(await panel.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});
