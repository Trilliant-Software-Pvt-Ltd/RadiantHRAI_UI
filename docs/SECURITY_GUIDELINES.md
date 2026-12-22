# Security Guidelines

Treat frontend configuration as public. Never commit secrets or log authentication or employee sensitive data. Keep MFA challenge data in memory. Do not render unsafe HTML. Backend authorization remains authoritative. Tenant validation and CSRF or cookie settings are backend and infrastructure responsibilities.

The centralized Axios client rejects untrusted destinations and protocol-relative or unsupported-protocol URLs. Do not disable these checks or use a direct external Axios client for RadiantHRAI credentials.

Returning to the login page from an authenticated workspace clears the local application session and cached session data. Browser Forward cannot restore that session; the user must sign in again. This does not revoke a backend token or sign the user out of Microsoft.
