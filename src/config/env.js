const value = (key, fallback = '') => import.meta.env[key] ?? fallback;

export const env = Object.freeze({
  appName: value('VITE_APP_NAME', 'RadiantHRAI'),
  apiBaseUrl: value('VITE_API_BASE_URL_LOGIN') || value('VITE_API_BASE_URL'),
  googleMapsApiKey: value('VITE_GOOGLE_MAPS_API_KEY'),
  googleMapsMapId: value('VITE_GOOGLE_MAPS_MAP_ID') || 'DEMO_MAP_ID',
  loginEnabled: value('VITE_LOGIN_ENABLED', 'false') === 'true',
  microsoftSsoEnabled: value('VITE_MICROSOFT_SSO_ENABLED', 'false') === 'true',
  microsoftClientId: value('VITE_MICROSOFT_CLIENT_ID', ''),
  microsoftAuthority: value('VITE_MICROSOFT_AUTHORITY', ''),
  microsoftRedirectUri: value('VITE_MICROSOFT_REDIRECT_URI', ''),
  microsoftApiBaseUrl: value('VITE_API_BASE_URL_MICROSOFT'),
  microsoftApiScope: value('VITE_MICROSOFT_API_SCOPE') || value('VITE_MICROSOFT_SCOPE', ''),
  microsoftLicenseKey: value('VITE_MICROSOFT_LICENSE_KEY') || value('VITE_CLIENT_ID', ''),
  signalRHubUrl: value('VITE_SIGNALR_HUB_URL', ''),
});

export function validateEnv() {
  if (!env.apiBaseUrl) {
    return ['VITE_API_BASE_URL or VITE_API_BASE_URL_LOGIN is required'];
  }
  if (
    env.microsoftSsoEnabled &&
    (!env.microsoftClientId ||
      !env.microsoftAuthority ||
      !env.microsoftApiScope ||
      !env.microsoftLicenseKey)
  ) {
    return [
      'Microsoft SSO requires VITE_MICROSOFT_CLIENT_ID, VITE_MICROSOFT_AUTHORITY, a Microsoft API scope, and a tenant/license key',
    ];
  }
  return [];
}
