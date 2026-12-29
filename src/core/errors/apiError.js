export class AppError extends Error {
  constructor({
    status = null,
    code = 'UNKNOWN_ERROR',
    message = 'Something went wrong.',
    fieldErrors = {},
    correlationId = null,
    wwwAuthenticate = null,
  } = {}) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.correlationId = correlationId;
    this.wwwAuthenticate = wwwAuthenticate;
  }
}

export function normalizeApiError(error) {
  const response = error?.response;
  const data = response?.data;
  const correlationId = response?.headers?.['x-correlation-id'] || data?.correlationId || null;

  if (!response) {
    if (error?.code === 'ECONNABORTED') {
      return new AppError({
        code: 'REQUEST_TIMEOUT',
        message: 'The request timed out. Please try again.',
      });
    }
    if (error?.code === 'ERR_CANCELED') {
      return new AppError({ code: 'REQUEST_CANCELLED', message: 'The request was cancelled.' });
    }
    return new AppError({ code: 'NETWORK_ERROR', message: 'Unable to reach the server.' });
  }

  const status = response.status;
  const fieldErrors = data?.fieldErrors || data?.errors || {};
  const configuredMessage =
    status === 400 && typeof error?.config?.errorMessageField === 'string'
      ? data?.[error.config.errorMessageField]
      : undefined;
  const messages = {
    400: 'The request could not be processed.',
    401: 'Your session is no longer valid.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'The request conflicts with the current state.',
    422: 'Please verify the entered information.',
    429: 'Too many requests. Please try again later.',
    500: 'An unexpected server error occurred.',
    503: 'The service is temporarily unavailable.',
  };

  return new AppError({
    status,
    code: data?.code || `HTTP_${status}`,
    message:
      typeof configuredMessage === 'string' && configuredMessage.trim()
        ? configuredMessage
        : typeof data?.message === 'string'
          ? data.message
          : messages[status] || 'Something went wrong.',
    fieldErrors,
    correlationId,
    wwwAuthenticate: response?.headers?.['www-authenticate'] || null,
  });
}
