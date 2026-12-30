import { z } from 'zod';
import { env } from '@/config/env';
import { apiClient } from '@/core/api/apiClient';
import { mapUserNavigation, userNavigationShape } from '@/features/auth/api/userNavigation';

const sessionConfig = {
  authMode: 'public',
  withCredentials: true,
  headers: { 'X-Radiant-Session': '1' },
};

const loginResponseSchema = z.object({
  Status: z.literal(200),
  Token: z.string().min(1),
  User: z.object({
    EmployeeID: z.number(),
    EmployeeName: z.string().min(1),
    SourceID: z.string().min(1).optional(),
    ...userNavigationShape,
  }),
});

function getLoginClientId() {
  const hostname = window.location.hostname.toLowerCase();
  if (['localhost', '127.0.0.1', '[::1]'].includes(hostname)) return 'aidev';

  const match = /^([a-z0-9](?:[a-z0-9-]*[a-z0-9])?)\.radianthr\.in$/.exec(hostname);
  if (!match) {
    throw new Error('Sign-in requires a valid organization subdomain.');
  }
  return match[1];
}

export async function login({ username, password }) {
  if (!env.loginEnabled) {
    throw new Error('Sign-in is not configured. Contact your administrator.');
  }

  const response = await apiClient.post(
    '/auth/login',
    { ClientId: getLoginClientId(), Id: username, Pass: password, SourceID: '1' },
    sessionConfig,
  );
  return mapSession(response.data);
}

export async function restoreSession() {
  const response = await apiClient.get('/auth/session', sessionConfig);
  return mapSession(response.data);
}

export async function endSession() {
  const response = await apiClient.post('/auth/logout', null, sessionConfig);
  if (response.status !== 204) throw new Error('Sign-out was not confirmed.');
}

function mapSession(data) {
  const result = loginResponseSchema.safeParse(data);
  if (!result.success) {
    throw new Error('Sign-in failed or the server returned an unexpected response.');
  }

  return {
    accessToken: result.data.Token,
    user: {
      employeeId: result.data.User.EmployeeID,
      name: result.data.User.EmployeeName,
      ...(result.data.User.SourceID !== undefined ? { sourceId: result.data.User.SourceID } : {}),
      ...mapUserNavigation(result.data.User),
    },
  };
}
