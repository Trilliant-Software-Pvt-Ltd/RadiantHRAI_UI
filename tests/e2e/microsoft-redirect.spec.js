import { expect, test } from '@playwright/test';

test('Microsoft callback relays the response to the originating window', async ({
  page,
  context,
}) => {
  await page.goto('/login');
  const stateId = 'test-redirect-bridge';
  const response = page.evaluate((id) => {
    return new Promise((resolve) => {
      const channel = new BroadcastChannel(id);
      channel.onmessage = (event) => {
        channel.close();
        resolve(event.data);
      };
    });
  }, stateId);
  const callback = await context.newPage();
  const state = Buffer.from(
    JSON.stringify({ id: stateId, meta: { interactionType: 'popup' } }),
  ).toString('base64');

  await callback.goto(`/redirect.html#code=test-code&state=${encodeURIComponent(state)}`);
  await expect(response).resolves.toMatchObject({
    v: 1,
    payload: `code=test-code&state=${encodeURIComponent(state)}`,
  });
  await callback.close();
});
