import { z } from 'zod';
import { BrowserAuthErrorCodes, InteractionRequiredAuthError } from '@azure/msal-browser';
import { authConfig } from '@/config/auth.config';
import { env } from '@/config/env';
import { apiClient } from '@/core/api/apiClient';
import { AppError } from '@/core/errors/apiError';
import { initializeMsalInstance } from '@/core/auth/msalConfig';
import { mapUserNavigation, userNavigationShape } from '@/features/auth/api/userNavigation';

const microsoftLoginResponseSchema = z.object({
  Status: z.literal(200),
  Token: z.string().min(1),
  User: z.object({
    EmployeeID: z.number().int().positive(),
    EmployeeName: z.string().trim().min(1),
    ...userNavigationShape,
  }),
});

function decodeClaimsChallenge(wwwAuthenticate) {
  const encoded = wwwAuthenticate?.match(/(?:^|,\s*)claims="([^"]+)"/i)?.[1];
  if (!encoded) return null;

  try {
    const binary = atob(encoded);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

function popupError(error) {
  if (error.errorCode === BrowserAuthErrorCodes.userCancelled) {
    return new DOMException('Microsoft sign-in cancelled.', 'AbortError');
  }
  return new Error('Microsoft sign-in could not be completed. Please try again.', { cause: error });
}

async function acquireApiToken(instance, account, claims) {
  const request = {
    scopes: [authConfig.apiScope],
    account,
    ...(claims ? { claims } : {}),
  };

  try {
    const tokenResult = await instance.acquireTokenSilent(request);
    if (!tokenResult?.accessToken) {
      throw new Error('Microsoft did not return an access token.');
    }
    return tokenResult;
  } catch (error) {
    if (!(error instanceof InteractionRequiredAuthError)) {
      throw new Error('Microsoft sign-in could not be completed. Please try again.', {
        cause: error,
      });
    }
    let tokenResult;
    try {
      tokenResult = await instance.acquireTokenPopup(request);
    } catch (popupFailure) {
      throw popupError(popupFailure);
    }
    if (!tokenResult?.accessToken) {
      throw new Error('Microsoft sign-in could not be completed. Please try again.', {
        cause: error,
      });
    }
    return tokenResult;
  }
}

async function redeemMicrosoftToken(accessToken) {
  const endpoint = env.microsoftApiBaseUrl
    ? `${env.microsoftApiBaseUrl.replace(/\/+$/, '')}/microsoft`
    : '/auth/microsoft';
  const response = await apiClient.post(
    endpoint,
    { ClientId: authConfig.licenseKey },
    {
      authMode: 'microsoft',
      withCredentials: true,
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Radiant-Session': '1' },
    },
  );
  const result = microsoftLoginResponseSchema.safeParse(response.data);
  if (!result.success) {
    throw new Error('Microsoft sign-in failed or the server returned an unexpected response.');
  }

  return {
    accessToken: result.data.Token,
    user: {
      employeeId: result.data.User.EmployeeID,
      name: result.data.User.EmployeeName,
      ...mapUserNavigation(result.data.User),
    },
  };
}

export async function loginWithMicrosoft() {
  if (!env.microsoftSsoEnabled || !authConfig.apiScope || !authConfig.licenseKey) {
    throw new Error('Microsoft sign-in is not configured. Contact your administrator.');
  }

  const instance = await initializeMsalInstance();
  if (!instance) {
    throw new Error('Microsoft sign-in is not configured. Contact your administrator.');
  }

  let loginResult;
  try {
    loginResult = await instance.loginPopup({
      scopes: [authConfig.apiScope],
      prompt: 'select_account',
    });
  } catch (error) {
    throw popupError(error);
  }

  if (!loginResult.account) {
    throw new Error('Microsoft sign-in did not return an account. Please try again.');
  }

  let microsoftAccessToken = loginResult.accessToken;
  if (!microsoftAccessToken) {
    const tokenResult = await acquireApiToken(instance, loginResult.account);
    microsoftAccessToken = tokenResult.accessToken;
  }

  try {
    return await redeemMicrosoftToken(microsoftAccessToken);
  } catch (error) {
    if (!(error instanceof AppError)) {
      throw error;
    }

    const claims = decodeClaimsChallenge(error.wwwAuthenticate);
    if (!claims) {
      throw error;
    }

    const tokenResult = await acquireApiToken(instance, loginResult.account, claims);
    return redeemMicrosoftToken(tokenResult.accessToken);
  }
}
