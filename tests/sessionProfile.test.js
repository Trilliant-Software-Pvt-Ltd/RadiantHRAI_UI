import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '@/core/api/apiClient';
import { AUTH_STATES, useAuthStore } from '@/core/auth/authStore';
import { getSessionAuditFields } from '@/core/auth/sessionProfile';
import { initializeSecureSession } from '@/core/auth/sessionLifecycle';
import { login } from '@/features/auth/api/loginApi';
import { createEntity, updateEntity } from '@/admin/services/core-settings/entityApi';
import { saveSubEntity } from '@/admin/services/core-settings/subentityApi';
import { saveCell } from '@/admin/services/core-settings/cellApi';

vi.mock('@/config/env', () => ({
  env: { loginEnabled: true, apiBaseUrl: 'https://example.test/api' },
}));

const user = { employeeId: 77, name: 'Current User', sourceId: 'WEB' };

afterEach(() => {
  vi.restoreAllMocks();
  useAuthStore.getState().setUnauthenticated();
  window.sessionStorage.removeItem('unrelated-setting');
});

describe('session profile for unit saves', () => {
  it('stores only the profile fields and navigation cache, never tokens', async () => {
    window.sessionStorage.setItem('unrelated-setting', 'keep');
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: {
        Status: 200,
        Token: 'test-session-token',
        User: {
          EmployeeID: 77,
          EmployeeName: 'Current User',
          SourceID: 'WEB',
          RoleID: 1,
          Menus: [],
        },
      },
    });
    const session = await login({ username: 'test', password: 'test-password' });
    useAuthStore.getState().setAuthenticated(session.user, session.accessToken);
    expect(window.sessionStorage.getItem('EmployeeID')).toBe('77');
    expect(window.sessionStorage.getItem('EmployeeName')).toBe('Current User');
    expect(window.sessionStorage.getItem('SourceID')).toBe('WEB');
    expect(window.sessionStorage.getItem('unrelated-setting')).toBe('keep');
    expect(Object.keys(window.sessionStorage).sort()).toEqual(
      ['EmployeeID', 'EmployeeName', 'Navigation', 'SourceID', 'unrelated-setting'].sort(),
    );
    expect(JSON.parse(window.sessionStorage.getItem('Navigation'))).toEqual({
      employeeId: 77,
      roleId: 1,
      menus: [],
    });
    expect(Object.values(window.sessionStorage)).not.toContain('test-session-token');
    expect(getSessionAuditFields(useAuthStore.getState().user)).toEqual({
      createdByUser: 'Current User',
      sourceId: 'WEB',
    });
  });

  it.each([
    'setUnauthenticated',
    'setSessionExpired',
    'setMfaRequired',
    'setMfaEnrollmentRequired',
  ])('clears only profile keys on %s', (action) => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    window.sessionStorage.setItem('unrelated-setting', 'keep');
    useAuthStore.getState()[action]();
    for (const key of ['EmployeeID', 'EmployeeName', 'SourceID', 'Navigation']) {
      expect(window.sessionStorage.getItem(key)).toBeNull();
    }
    expect(window.sessionStorage.getItem('unrelated-setting')).toBe('keep');
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it('retains the same-user SourceID only after successful server session restoration', async () => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    useAuthStore.getState().setInitializing();
    await initializeSecureSession(
      vi.fn().mockResolvedValue({
        user: { employeeId: user.employeeId, name: user.name },
        accessToken: 'restored-test-token',
      }),
    );
    expect(useAuthStore.getState().state).toBe(AUTH_STATES.AUTHENTICATED);
    expect(getSessionAuditFields(useAuthStore.getState().user)).toEqual({
      createdByUser: user.name,
      sourceId: 'WEB',
    });
    expect(Object.values(window.sessionStorage)).not.toContain('restored-test-token');
  });

  it('does not reuse SourceID from another user during session restoration', async () => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    useAuthStore.getState().setInitializing();
    await initializeSecureSession(
      vi.fn().mockResolvedValue({
        user: { employeeId: 88, name: 'Other User' },
        accessToken: 'restored-test-token',
      }),
    );
    expect(window.sessionStorage.getItem('EmployeeID')).toBe('88');
    expect(window.sessionStorage.getItem('SourceID')).toBeNull();
    expect(() => getSessionAuditFields(useAuthStore.getState().user)).toThrow(
      /missing or outdated/,
    );
  });

  it('clears profile data when server session restoration fails', async () => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    useAuthStore.getState().setInitializing();
    await initializeSecureSession(vi.fn().mockRejectedValue({ status: 401 }));
    expect(useAuthStore.getState().state).toBe(AUTH_STATES.UNAUTHENTICATED);
    expect(window.sessionStorage.getItem('EmployeeName')).toBeNull();
    expect(window.sessionStorage.getItem('SourceID')).toBeNull();
  });

  it('does not reuse old SourceID on a new login whose response omits it', () => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    useAuthStore
      .getState()
      .setAuthenticated({ employeeId: 77, name: 'Current User' }, 'new-test-token');
    expect(window.sessionStorage.getItem('SourceID')).toBeNull();
    expect(() => getSessionAuditFields(useAuthStore.getState().user)).toThrow(
      /missing or outdated/,
    );
  });

  it.each([
    ['EmployeeID', '88'],
    ['EmployeeName', 'Other User'],
    ['SourceID', 'OTHER'],
  ])('rejects a mismatched stored %s', (key, value) => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    window.sessionStorage.setItem(key, value);
    expect(() => getSessionAuditFields(useAuthStore.getState().user)).toThrow(
      /missing or outdated/,
    );
  });

  it.each([
    ['Entity create', createEntity],
    ['Entity update', updateEntity],
    ['Sub-Entity', saveSubEntity],
    ['Cell', saveCell],
  ])('blocks %s before HTTP when required session metadata is missing', async (_label, save) => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    window.sessionStorage.removeItem('SourceID');
    const post = vi.spyOn(apiClient, 'post');
    await expect(save({})).rejects.toThrow(/missing or outdated/);
    expect(post).not.toHaveBeenCalled();
  });

  it('reports inaccessible sessionStorage before attempting a save', async () => {
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage denied', 'SecurityError');
    });
    const post = vi.spyOn(apiClient, 'post');
    await expect(createEntity({})).rejects.toThrow(/Session storage is unavailable/);
    expect(post).not.toHaveBeenCalled();
  });

  it('does not change authentication success when profile storage is blocked', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage full', 'QuotaExceededError');
    });
    useAuthStore.getState().setAuthenticated(user, 'test-session-token');
    expect(useAuthStore.getState().state).toBe(AUTH_STATES.AUTHENTICATED);
    expect(window.sessionStorage.getItem('EmployeeID')).toBeNull();
    expect(() => getSessionAuditFields(user)).toThrow(/missing or outdated/);
    expect(log).toHaveBeenCalledWith('Application error', {
      operation: 'storeSessionProfile',
      code: 'SESSION_PROFILE_STORAGE_FAILED',
    });
  });
});
