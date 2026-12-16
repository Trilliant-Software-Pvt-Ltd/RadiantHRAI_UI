import { describe, expect, it } from 'vitest';
import { isTrustedApiDestination } from '@/core/api/apiClient';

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
});
