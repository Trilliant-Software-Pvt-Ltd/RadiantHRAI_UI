import axios from 'axios';
import { env } from '@/config/env';
import { apiConfig } from '@/config/api.config';
import { normalizeApiError } from '@/core/errors/apiError';
import { useAuthStore } from '@/core/auth/authStore';

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: apiConfig.timeoutMs,
  withCredentials: apiConfig.withCredentials,
  headers: { Accept: 'application/json' },
  maxRedirects: 0,
});

export function normalizeRequestUrl(config, fallbackBaseUrl = env.apiBaseUrl) {
  const rawUrl = String(config?.url || '');
  if (!rawUrl) return null;
  if (rawUrl.startsWith('//')) throw new Error('Protocol-relative URLs are not allowed.');

  let url;
  try {
    url = new URL(rawUrl, config?.baseURL || fallbackBaseUrl);
  } catch {
    throw new Error('Invalid API URL.');
  }

  if (!['https:', 'http:'].includes(url.protocol)) {
    throw new Error('Unsupported API protocol.');
  }

  return url;
}

export function isTrustedApiDestination(config, gatewayBaseUrl = env.apiBaseUrl) {
  if (!gatewayBaseUrl) return false;
  const gateway = new URL(gatewayBaseUrl);
  const requestUrl = normalizeRequestUrl(config, gatewayBaseUrl);
  if (!requestUrl) return false;

  if (requestUrl.protocol !== gateway.protocol || requestUrl.origin !== gateway.origin) {
    return false;
  }

  if (gateway.protocol === 'https:' && requestUrl.protocol !== 'https:') {
    return false;
  }

  return true;
}

export function isTrustedMicrosoftDestination(config, microsoftBaseUrl = env.microsoftApiBaseUrl) {
  if (!microsoftBaseUrl || config?.authMode !== 'microsoft' || config?.method !== 'post') {
    return false;
  }

  const base = new URL(microsoftBaseUrl);
  if (base.username || base.password || base.search || base.hash) return false;
  if (base.protocol !== 'https:' && !(base.protocol === 'http:' && base.hostname === 'localhost')) {
    return false;
  }

  const expected = new URL(`${base.href.replace(/\/+$/, '')}/microsoft`);
  const request = normalizeRequestUrl(config);
  return request?.href === expected.href;
}

apiClient.interceptors.request.use((config) => {
  const { accessToken, state } = useAuthStore.getState();
  if (!isTrustedApiDestination(config) && !isTrustedMicrosoftDestination(config)) {
    throw new Error('Untrusted API destination.');
  }

  if (
    !['public', 'microsoft'].includes(config.authMode) &&
    state === 'authenticated' &&
    accessToken
  ) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  config.headers['X-Correlation-ID'] =
    config.headers['X-Correlation-ID'] || crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    if (
      !['public', 'microsoft'].includes(error?.config?.authMode) &&
      normalized.status === 401 &&
      useAuthStore.getState().state === 'authenticated'
    ) {
      useAuthStore.getState().setSessionExpired();
    }
    return Promise.reject(normalized);
  },
);

export async function downloadFile(url, options = {}) {
  return apiClient.get(url, { ...options, responseType: 'blob' });
}

export async function uploadFile(url, formData, options = {}) {
  return apiClient.post(url, formData, {
    ...options,
    headers: { 'Content-Type': 'multipart/form-data', ...options.headers },
  });
}
