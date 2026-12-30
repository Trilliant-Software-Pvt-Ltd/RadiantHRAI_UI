import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/core/api/apiClient';
import { login, restoreSession } from '@/features/auth/api/loginApi';

vi.mock('@/config/env', () => ({
  env: { loginEnabled: true, apiBaseUrl: 'https://example.test/api' },
}));

describe('login API', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ['aidev.radianthr.in', 'aidev'],
    ['ai.radianthr.in', 'ai'],
    ['customer-one.radianthr.in', 'customer-one'],
    ['localhost', 'ai'],
    ['127.0.0.1', 'ai'],
    ['[::1]', 'ai'],
  ])('uses ClientId %s from the browser hostname', async (hostname, clientId) => {
    vi.stubGlobal('window', { location: { hostname } });
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Status: 200, Token: 'test-token', User: { EmployeeID: 42, EmployeeName: 'Test' } },
    });
    await login({ username: 'test', password: 'example' });
    expect(post).toHaveBeenCalledWith(
      '/auth/login',
      { ClientId: clientId, Id: 'test', Pass: 'example', SourceID: '1' },
      expect.any(Object),
    );
  });

  it.each(['radianthr.in', 'example.com', 'aidev.radianthr.in.example.com', '192.168.1.10'])(
    'blocks login on unsupported hostname %s before sending credentials',
    async (hostname) => {
      vi.stubGlobal('window', { location: { hostname } });
      const post = vi.spyOn(apiClient, 'post');
      await expect(login({ username: 'test', password: 'example' })).rejects.toThrow(
        'Sign-in requires a valid organization subdomain.',
      );
      expect(post).not.toHaveBeenCalled();
    },
  );

  it('sends the documented credentials and maps a successful response', async () => {
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        Status: 200,
        Token: 'test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test User', SourceID: 'WEB' },
      },
    });

    await expect(login({ username: 'test', password: 'example' })).resolves.toEqual({
      accessToken: 'test-token',
      user: { employeeId: 42, name: 'Test User', sourceId: 'WEB' },
    });
    expect(post).toHaveBeenCalledWith(
      '/auth/login',
      { ClientId: 'ai', Id: 'test', Pass: 'example', SourceID: '1' },
      { authMode: 'public', withCredentials: true, headers: { 'X-Radiant-Session': '1' } },
    );
  });

  it('keeps the role and menus returned at sign-in', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        Status: 200,
        Token: 'test-token',
        User: {
          EmployeeID: 1,
          RoleID: 12,
          EmployeeName: 'Deep',
          Menus: [{ ID: 1, MenuName: 'Core Setting', Icon: null }],
        },
      },
    });
    await expect(login({ username: 'test', password: 'example' })).resolves.toMatchObject({
      user: { roleId: 12, menus: [{ id: 1, name: 'Core Setting' }] },
    });
  });

  it('rejects a response without a valid authenticated session', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: { Status: 200, User: { EmployeeID: 42, EmployeeName: 'Test User' } },
    });
    await expect(login({ username: 'test', password: 'example' })).rejects.toThrow(
      'Sign-in failed or the server returned an unexpected response.',
    );
  });

  it('accepts the verified session restore shape without inventing a missing SourceID', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        Status: 200,
        Token: 'restored-test-token',
        User: { EmployeeID: 42, EmployeeName: 'Test User' },
      },
    });
    await expect(restoreSession()).resolves.toEqual({
      accessToken: 'restored-test-token',
      user: { employeeId: 42, name: 'Test User' },
    });
  });
});
