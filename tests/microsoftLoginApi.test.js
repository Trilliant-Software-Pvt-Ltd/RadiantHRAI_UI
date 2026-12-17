import { afterEach, describe, expect, it, vi } from 'vitest';
import { InteractionRequiredAuthError } from '@azure/msal-browser';
import { env } from '@/config/env';
import { apiClient } from '@/core/api/apiClient';
import { AppError } from '@/core/errors/apiError';
import { initializeMsalInstance } from '@/core/auth/msalConfig';
import { loginWithMicrosoft } from '@/features/auth/api/microsoftLoginApi';

vi.mock('@azure/msal-browser', () => ({
  InteractionRequiredAuthError: class InteractionRequiredAuthError extends Error {},
}));

vi.mock('@/config/env', () => ({
  env: {
    apiBaseUrl: 'https://example.test/api',
    microsoftApiBaseUrl: '',
    microsoftSsoEnabled: true,
  },
}));

vi.mock('@/config/auth.config', () => ({
  authConfig: {
    apiScope: 'api://api-client/access_as_user',
    licenseKey: 'tenant-license',
  },
}));

vi.mock('@/core/auth/msalConfig', () => ({
  initializeMsalInstance: vi.fn(),
}));

describe('Microsoft login API', () => {
  afterEach(() => {
    env.microsoftApiBaseUrl = '';
    vi.restoreAllMocks();
  });

  it('uses the configured Microsoft API base and maps the application session', async () => {
    env.microsoftApiBaseUrl = 'https://example.test/api/auth';
    const account = { homeAccountId: 'account-id' };
    const instance = {
      loginPopup: vi.fn().mockResolvedValue({ account, accessToken: 'microsoft-token' }),
    };
    vi.mocked(initializeMsalInstance).mockResolvedValue(instance);
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        Status: 200,
        Token: 'radiant-session-token',
        User: { EmployeeID: 42, EmployeeName: 'Test User' },
      },
    });

    await expect(loginWithMicrosoft()).resolves.toEqual({
      accessToken: 'radiant-session-token',
      user: { employeeId: 42, name: 'Test User' },
    });
    expect(post).toHaveBeenCalledWith(
      'https://example.test/api/auth/microsoft',
      { ClientId: 'tenant-license' },
      {
        authMode: 'microsoft',
        withCredentials: false,
        headers: { Authorization: 'Bearer microsoft-token' },
      },
    );
  });

  it('reacquires a token when the backend returns a Microsoft claims challenge', async () => {
    const account = { homeAccountId: 'account-id' };
    const challenge = JSON.stringify({ access_token: { acrs: { value: 'c1' } } });
    const encodedChallenge = btoa(challenge);
    const instance = {
      loginPopup: vi.fn().mockResolvedValue({ account, accessToken: 'initial-token' }),
      acquireTokenSilent: vi.fn().mockRejectedValue(new InteractionRequiredAuthError()),
      acquireTokenPopup: vi.fn().mockResolvedValue({ accessToken: 'challenged-token' }),
    };
    vi.mocked(initializeMsalInstance).mockResolvedValue(instance);
    const post = vi
      .spyOn(apiClient, 'post')
      .mockRejectedValueOnce(
        new AppError({
          status: 401,
          wwwAuthenticate: `Bearer error="insufficient_claims", claims="${encodedChallenge}"`,
        }),
      )
      .mockResolvedValueOnce({
        data: {
          Status: 200,
          Token: 'radiant-session-token',
          User: { EmployeeID: 42, EmployeeName: 'Test User' },
        },
      });

    await expect(loginWithMicrosoft()).resolves.toMatchObject({
      accessToken: 'radiant-session-token',
      user: { employeeId: 42, name: 'Test User' },
    });
    expect(instance.acquireTokenPopup).toHaveBeenCalledWith({
      scopes: ['api://api-client/access_as_user'],
      account,
      claims: challenge,
    });
    expect(post).toHaveBeenLastCalledWith(
      '/auth/microsoft',
      { ClientId: 'tenant-license' },
      expect.objectContaining({
        headers: { Authorization: 'Bearer challenged-token' },
      }),
    );
  });
});
