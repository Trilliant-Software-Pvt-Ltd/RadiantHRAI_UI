# RadiantHRAI React Foundation

RadiantHRAI is a React 19, Vite, and JavaScript SPA foundation for the enterprise HRMS.

## Commands

- `npm run dev`
- `npm run build`
- `npm run preview`
- `npm run lint`
- `npm run format`
- `npm run test`
- `npm run test:e2e`

Copy `.env.example` to `.env.local` for local configuration. Vite variables are public and must not contain secrets.

The existing Azure DevOps and IIS deployment configuration is preserved. Backend business routes and remaining authentication contracts must be supplied and verified before feature integration.

## Local setup

1. Install Node.js 22.
2. Run `npm ci`.
3. Run `npm run dev`; `.env.development` supplies the public development gateway by default.
4. Override values in `.env.local` only when needed.

The direct-service login is opt-in via `VITE_LOGIN_ENABLED=true`, with `VITE_API_BASE_URL` set to the verified service's `/api` base URL. The current development login uses client `ai` and temporary source `1`; it keeps the session in memory only, so refreshing signs the user out. MFA, session restoration, and logout are not integrated. Use HTTPS except on an explicitly approved development network.

Production builds still require the pipeline to provide `VITE_API_BASE_URL`. Never put secrets in Vite environment files.

## Verification

```text
npm run lint
npm run format:check
npm run test
npm run build
npm run test:e2e
npm audit
```
