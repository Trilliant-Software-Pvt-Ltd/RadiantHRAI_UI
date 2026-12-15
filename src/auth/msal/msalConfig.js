import { LogLevel, PublicClientApplication } from "@azure/msal-browser";

// RadiantHR Client Configuration
const radiantClientId = (import.meta.env.VITE_CLIENT_ID || "")
  .trim()
  .toUpperCase();

// Detect Local Development
const isLocalhost =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1";

// Client-wise Microsoft Redirect URI
const redirectUriMap = {
  AI: "https://ai.radianthr.in/redirect.html",
  AIDEV: "https://aidev.radianthr.in/redirect.html",
};

// Resolve Microsoft Redirect URI
const microsoftRedirectUri = isLocalhost
  ? `${window.location.origin}/redirect.html`
  : redirectUriMap[radiantClientId];

if (!microsoftRedirectUri) {
  throw new Error(
    `Microsoft redirect URI is not configured for client: ${radiantClientId}`
  );
}

// Microsoft API Scope
export const microsoftScope =
  import.meta.env.VITE_MICROSOFT_SCOPE ||
  "api://d89d6d39-a9eb-4dfa-afea-17679ba41b14/access_as_user";

// Microsoft Authentication Configuration
export const msalInstance = new PublicClientApplication({
  auth: {
    clientId:
      import.meta.env.VITE_MICROSOFT_CLIENT_ID ||
      "f88e8b0d-0401-4243-b2d4-6a4c65d6fd31",

    authority:
      import.meta.env.VITE_MICROSOFT_AUTHORITY ||
      "https://login.microsoftonline.com/organizations",

    redirectUri: microsoftRedirectUri,

    postLogoutRedirectUri: window.location.origin,
  },

  cache: {
    cacheLocation: "sessionStorage",
  },

  system: {
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;

        if (level === LogLevel.Error) {
          console.error(message);
        }
      },

      piiLoggingEnabled: false,
    },
  },
});