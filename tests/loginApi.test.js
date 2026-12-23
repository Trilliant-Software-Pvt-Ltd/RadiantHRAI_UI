import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/core/api/apiClient';
import { login } from '@/features/auth/api/loginApi';

vi.mock('@/config/env', () => ({
  env: { loginEnabled: true, apiBaseUrl: 'https://example.test/api' },
}));

describe('login API', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sends the documented credentials and maps a successful response', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test User' },
      },
    });

    await expect(login({ username: 'test', password: 'example' })).resolves.toEqual({
      accessToken: 'test-token',
      user: { employeeId: 42, name: 'Test User' },
    });
    expect(post).toHaveBeenCalledWith(
      '/auth/login',
      { ClientId: 'ai', Id: 'test', Pass: 'example', SourceID: '1' },
      { authMode: 'public', withCredentials: true, headers: { 'X-Radiant-Session': '1' } },
    );
  });

  it('rejects a response without a valid authenticated session', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Status: 200, User: { EmployeeID: 42, EmployeeName: 'Test User' } },
    });

    await expect(login({ username: 'test', password: 'example' })).rejects.toThrow(
      'Sign-in failed or the server returned an unexpected response.',
    );
  });
});
