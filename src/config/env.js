const value = (key, fallback = '') => import.meta.env[key] ?? fallback;

export const env = Object.freeze({
  appName: value('VITE_APP_NAME', 'RadiantHRAI'),
  apiBaseUrl: value('VITE_API_BASE_URL', ''),
  loginEnabled: value('VITE_LOGIN_ENABLED', 'false') === 'true',
  microsoftSsoEnabled: value('VITE_MICROSOFT_SSO_ENABLED', 'false') === 'true',
  microsoftClientId: value('VITE_MICROSOFT_CLIENT_ID', ''),
  microsoftAuthority: value('VITE_MICROSOFT_AUTHORITY', ''),
  microsoftRedirectUri: value('VITE_MICROSOFT_REDIRECT_URI', ''),
  signalRHubUrl: value('VITE_SIGNALR_HUB_URL', ''),
});

export function validateEnv() {
  if (!env.apiBaseUrl) {
    return ['VITE_API_BASE_URL is required'];
  }
  if (env.microsoftSsoEnabled && (!env.microsoftClientId || !env.microsoftAuthority)) {
    return ['Microsoft SSO requires VITE_MICROSOFT_CLIENT_ID and VITE_MICROSOFT_AUTHORITY'];
  }
  return [];
}
