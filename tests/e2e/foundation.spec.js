import { test, expect } from '@playwright/test';

test('shows login foundation with approved public configuration', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});
