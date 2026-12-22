import { PublicClientApplication } from '@azure/msal-browser';
import { authConfig } from '@/config/auth.config';

let msalInstance = null;
let initialization = null;

export function createMsalInstance() {
  if (!authConfig.microsoftSsoEnabled || !authConfig.clientId || !authConfig.authority) {
    return null;
  }

  return new PublicClientApplication({
    auth: {
      clientId: authConfig.clientId,
      authority: authConfig.authority,
      redirectUri: authConfig.redirectUri,
      originCheck: true,
    },
    system: {
      // MSAL's bridge waits for a response even after the user closes the popup.
      enableLegacyPolling: true,
    },
    cache: {
      cacheLocation: 'sessionStorage',
      storeAuthStateInCookie: false,
    },
  });
}

export async function initializeMsalInstance() {
  if (!msalInstance) {
    msalInstance = createMsalInstance();
  }
  if (!msalInstance) {
    return null;
  }

  if (!initialization) {
    initialization = msalInstance.initialize().catch((error) => {
      initialization = null;
      throw error;
    });
  }

  await initialization;
  return msalInstance;
}
