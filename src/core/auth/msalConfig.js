import { PublicClientApplication } from '@azure/msal-browser';
import { authConfig } from '@/config/auth.config';

export function createMsalInstance() {
  if (!authConfig.microsoftSsoEnabled || !authConfig.clientId || !authConfig.authority) {
    return null;
  }

  return new PublicClientApplication({
    auth: {
      clientId: authConfig.clientId,
      authority: authConfig.authority,
      redirectUri: authConfig.redirectUri,
    },
    cache: {
      cacheLocation: 'sessionStorage',
      storeAuthStateInCookie: false,
    },
  });
}
