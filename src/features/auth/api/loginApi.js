import { z } from 'zod';
import { env } from '@/config/env';
import { apiClient } from '@/core/api/apiClient';

const loginResponseSchema = z.object({
  Status: z.literal(200),
  Token: z.string().min(1),
  User: z.object({
    EmployeeID: z.number(),
    EmployeeName: z.string().min(1),
  }),
});

export async function login({ username, password }) {
  if (!env.loginEnabled) {
    throw new Error('Sign-in is not configured. Contact your administrator.');
  }

  const response = await apiClient.post(
    '/Login/login',
    { ClientId: 'ai', Id: username, Pass: password, SourceID: '1' },
    { authMode: 'public', withCredentials: false },
  );
  const result = loginResponseSchema.safeParse(response.data);
  if (!result.success) {
    throw new Error('Sign-in failed or the server returned an unexpected response.');
  }

  return {
    accessToken: result.data.Token,
    user: {
      employeeId: result.data.User.EmployeeID,
      name: result.data.User.EmployeeName,
    },
  };
}
