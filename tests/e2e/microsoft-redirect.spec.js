import { expect, test } from '@playwright/test';

test('closing Microsoft sign-in allows another attempt without refreshing', async ({
  page,
  context,
}) => {
  await context.route('https://login.microsoftonline.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Microsoft sign-in' }),
  );
  await page.goto('/login');
  const button = page.getByRole('button', { name: 'Microsoft', exact: true });
  for (let attempt = 0; attempt < 2; attempt++) {
    const opened = page.waitForEvent('popup');
    await button.click();
    const popup = await opened;
    await expect(popup.getByText('Microsoft sign-in')).toBeVisible();
    await expect(button).toBeDisabled();
    await popup.close();
    await expect(button).toBeEnabled({ timeout: 2000 });
    await expect(page.getByText(/Microsoft sign-in could not be completed/)).toHaveCount(0);
  }

  const opened = page.waitForEvent('popup');
  await button.click();
  const popup = await opened;
  await expect(popup.getByText('Microsoft sign-in')).toBeVisible();
  const authorize = new URL(popup.url());
  const callback = new URL(authorize.searchParams.get('redirect_uri'));
  callback.hash = new URLSearchParams({
    state: authorize.searchParams.get('state'),
    error: 'server_error',
    error_description: 'Test sign-in failure',
  });
  await popup.evaluate((url) => window.location.assign(url), callback.href);
  await expect(page.getByText(/Microsoft sign-in could not be completed/)).toBeVisible();
  await expect(button).toBeEnabled();
});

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
