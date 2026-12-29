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

  it('uses an explicitly configured 400 message field without changing other requests', () => {
    const response = {
      status: 400,
      data: { Message: 'This grade name is already registered', Icon: 'error' },
    };
    expect(normalizeApiError({ response }).message).toBe('The request could not be processed.');
    expect(normalizeApiError({ response, config: { errorMessageField: 'Message' } }).message).toBe(
      'This grade name is already registered',
    );
    expect(
      normalizeApiError({
        response: { status: 400, data: { Message: ' ' } },
        config: { errorMessageField: 'Message' },
      }).message,
    ).toBe('The request could not be processed.');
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
