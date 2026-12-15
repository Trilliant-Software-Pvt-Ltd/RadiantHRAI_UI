import { env } from '@/config/env';

export const authConfig = Object.freeze({
  microsoftSsoEnabled: env.microsoftSsoEnabled,
  clientId: env.microsoftClientId,
  authority: env.microsoftAuthority,
  redirectUri: env.microsoftRedirectUri || window.location.origin,
});
