import { env } from '@/config/env';

const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const redirectUri = isLocalHost
  ? `${window.location.origin}/redirect.html`
  : env.microsoftRedirectUri || `${window.location.origin}/redirect.html`;

export const authConfig = Object.freeze({
  microsoftSsoEnabled: env.microsoftSsoEnabled,
  clientId: env.microsoftClientId,
  authority: env.microsoftAuthority,
  redirectUri,
  apiBaseUrl: env.microsoftApiBaseUrl,
  apiScope: env.microsoftApiScope,
  licenseKey: env.microsoftLicenseKey,
});
