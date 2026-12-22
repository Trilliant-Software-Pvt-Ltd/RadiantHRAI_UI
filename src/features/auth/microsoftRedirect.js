import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge';

// Leave the response URL intact for MSAL's popup and iframe monitors.
if (!window.opener && window.parent === window) {
  broadcastResponseToMainFrame().catch(() => {
    document.body.textContent =
      'Microsoft sign-in could not be completed. Close this window and try again.';
  });
}
