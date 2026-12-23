import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
    env: {
      ...process.env,
      VITE_API_BASE_URL: 'http://login-test.invalid/api',
      VITE_API_BASE_URL_LOGIN: 'http://127.0.0.1:4173/api',
      VITE_LOGIN_ENABLED: 'true',
      VITE_MICROSOFT_SSO_ENABLED: 'true',
      VITE_MICROSOFT_CLIENT_ID: '00000000-0000-4000-8000-000000000001',
      VITE_MICROSOFT_AUTHORITY: 'https://login.microsoftonline.com/common',
      VITE_MICROSOFT_API_SCOPE: 'api://test/access_as_user',
      VITE_MICROSOFT_LICENSE_KEY: 'test-license',
    },
  },
});
