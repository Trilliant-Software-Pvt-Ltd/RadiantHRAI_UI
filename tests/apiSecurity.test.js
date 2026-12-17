import { describe, expect, it } from 'vitest';
import { isTrustedApiDestination, isTrustedMicrosoftDestination } from '@/core/api/apiClient';

const gateway = 'https://aiapi.radianthr.in/api';

describe('trusted API destinations', () => {
  it('allows gateway-relative and gateway-origin absolute URLs', () => {
    expect(isTrustedApiDestination({ url: '/auth/login', baseURL: gateway }, gateway)).toBe(true);
    expect(
      isTrustedApiDestination({ url: 'https://aiapi.radianthr.in/api/auth/login' }, gateway),
    ).toBe(true);
  });

  it('rejects external and lookalike origins', () => {
    expect(isTrustedApiDestination({ url: 'https://example.com/file' }, gateway)).toBe(false);
    expect(
      isTrustedApiDestination({ url: 'https://aiapi.radianthr.in.example.com/api' }, gateway),
    ).toBe(false);
  });

  it('rejects protocol-relative URLs', () => {
    expect(() =>
      isTrustedApiDestination({ url: '//example.com/api', baseURL: gateway }, gateway),
    ).toThrow('Protocol-relative URLs');
  });

  it('only allows the explicitly configured Microsoft redemption endpoint for SSO requests', () => {
    const base = 'https://localhost:44302/api/Login';
    const request = {
      url: `${base}/microsoft`,
      method: 'post',
      authMode: 'microsoft',
    };
    expect(isTrustedMicrosoftDestination(request, base)).toBe(true);
    expect(isTrustedMicrosoftDestination({ ...request, authMode: 'public' }, base)).toBe(false);
    expect(isTrustedMicrosoftDestination({ ...request, method: 'get' }, base)).toBe(false);
    expect(isTrustedMicrosoftDestination({ ...request, url: `${base}/other` }, base)).toBe(false);
    expect(isTrustedMicrosoftDestination(request, 'https://example.test/api/Login')).toBe(false);
  });
});
