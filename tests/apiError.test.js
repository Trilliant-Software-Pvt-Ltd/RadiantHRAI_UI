import { describe, expect, it } from 'vitest';
import { normalizeApiError } from '@/core/errors/apiError';
import { sanitizeDiagnostic } from '@/core/logging/logger';

describe('normalizeApiError', () => {
  it('normalizes HTTP validation responses', () => {
    const error = normalizeApiError({
      response: {
        status: 422,
        data: {
          code: 'VALIDATION_ERROR',
          message: 'Please verify.',
          fieldErrors: { name: 'Required' },
        },
        headers: { 'x-correlation-id': 'corr-123' },
      },
    });

    expect(error.status).toBe(422);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fieldErrors.name).toBe('Required');
    expect(error.correlationId).toBe('corr-123');
  });

  it('normalizes network failures', () => {
    const error = normalizeApiError({ code: 'ERR_NETWORK' });
    expect(error.code).toBe('NETWORK_ERROR');
  });
});

describe('sanitized diagnostics', () => {
  it('drops payload and stack fields', () => {
    expect(
      sanitizeDiagnostic({
        code: 'VALIDATION_ERROR',
        status: 422,
        correlationId: 'corr-123',
        password: 'do-not-log',
        response: { token: 'do-not-log' },
      }),
    ).toEqual({
      code: 'VALIDATION_ERROR',
      status: 422,
      correlationId: 'corr-123',
    });
  });
});
