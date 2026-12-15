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

The existing Azure DevOps and IIS deployment configuration is preserved. Backend business routes and authentication contracts must be supplied and verified before feature integration.

## Local setup

1. Install Node.js 22.
2. Run `npm ci`.
3. Run `npm run dev`; `.env.development` supplies the public development gateway by default.
4. Override values in `.env.local` only when needed.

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
