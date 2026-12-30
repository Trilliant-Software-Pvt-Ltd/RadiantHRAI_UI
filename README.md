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
3. Run `npm run dev` and open `http://localhost:5173` for local UI development.
4. Override values in `.env.local` only when needed.

The browser calls the configured API directly. With the hosted gateway, DevTools shows `https://aiapi.radianthr.in/api/auth/login`. Restart Vite after changing gateway settings.

Local sign-in requires the Gateway deployment that allows `http://localhost:5173` in `SessionOrigins`. Use that exact origin, not `127.0.0.1` or another port. Session restoration requires a browser that accepts partitioned cookies. The hosted development UI at `https://aidev.radianthr.in` keeps its separate same-site session.

The gateway login is opt-in via `VITE_LOGIN_ENABLED=true`, with `VITE_API_BASE_URL` set to the gateway's `/api` base URL. The current development login uses client `ai` and temporary source `1`. Deploy Auth and Gateway before the UI. Serve the UI and gateway over same-site HTTPS and add the exact UI origin to Gateway `SessionOrigins`. Point Microsoft login at the same gateway's `/api/auth`. A localhost UI calling a remote gateway is cross-site and cannot restore a Strict cookie. See [session contracts](docs/BACKEND_CONTRACTS.md#browser-sessions). MFA is not integrated.

Sign in uses the backend-validated username/password login. After successful authentication,
a clearly labeled 2FA UI demo shows the sample code `123456`; "Continue to workspace" opens the
workspace. The session is already authenticated before this cosmetic step, which does not verify
or enforce 2FA. The separate "Preview 2FA" button remains an unauthenticated, isolated UI preview
and cannot grant access. Required 2FA needs verified backend challenge and verification contracts.

Production builds still require the pipeline to provide `VITE_API_BASE_URL`. Never put secrets in Vite environment files.

### Attendance map and address search

Set `VITE_GOOGLE_MAPS_API_KEY` in `.env.local` and in the production build environment. Enable
Maps JavaScript API and Places API (New), enable billing, and restrict the browser key to the
permitted website origins and those APIs. Browser keys are public; do not use server credentials.
Restart Vite after changing the setting. Google receives map and address-search requests and usage
may incur charges. `VITE_GOOGLE_MAPS_MAP_ID` can specify a Google Maps map ID; without it the app
uses Google's `DEMO_MAP_ID` for testing, so configure your own map ID for production.
Site saving, state lookup, and time-zone lookup remain unavailable in this preview.

## Verification

```text
npm run lint
npm run format:check
npm run test
npm run build
npm run test:e2e
npm audit
```
