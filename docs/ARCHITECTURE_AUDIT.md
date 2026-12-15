# RadiantHRAI Independent Architecture and Production Readiness Audit

Audit date: 2026-12-15

## 1. Executive Summary

The repository now has a coherent, mostly simple React 19 foundation. It separates application routing, workspaces, features, shared components, core infrastructure, and configuration in a generally understandable way. The centralized API client, TanStack Query provider, route guards, and lazy-loaded routes are sensible foundations.

It is not yet an application-ready or authentication-ready frontend. The login, MFA, authorization, tenant lifecycle, SignalR, and feature API flows are placeholders or unverified infrastructure. The most serious finding is that the shared Axios interceptor attaches the bearer token and tenant header to every absolute URL accepted by the client, including external URLs. This must be corrected before business modules call external or mixed-origin services.

The foundation should remain a simple SPA and does not require an additional architectural framework.

## 2. Current Architecture Assessment

The implemented dependency direction is mostly correct:

- `app` owns providers, guards, and routing.
- `workspaces` owns workspace layout composition.
- `features` owns business UI and future API/hook/mapper files.
- `core` owns infrastructure.
- `shared` owns business-independent UI and feedback.
- `config` owns environment and library defaults.

No circular imports or direct presentation Axios usage are present in the audited source. The directory is small, and no empty placeholder folder was found.

Major limitations remain: authentication is not initialized, no feature owns a verified API contract, permissions are not populated from the backend, and tenant switching is not connected to query or request cleanup.

## 3. Actual Folder Structure

```text
src/
  app/
    App.jsx
    guards/
    providers/
    router/
  config/
  core/
    api/
    auth/
    authorization/
    errors/
    realtime/
    tenant/
  features/
    auth/pages/
    dashboard/pages/
  shared/
    components/feedback/
    components/ui/
  workspaces/
    admin/
    employee/
  assets/        (not currently present)
  index.css
  main.jsx

tests/
  e2e/
  apiError.test.js
  setup.js

docs/
.github/copilot-instructions.md
```

The structure is appropriately small. `routeRegistry.js`, `MfaGuard.jsx`, `msalConfig.js`, `signalrClient.js`, and several stores are justified future integration points but are not active application behavior.

## 4. Green Flags

- GF-01: [apiClient.js](/d/RadiantHRAI_UI_New/src/core/api/apiClient.js) centralizes one normal Axios transport and normalizes errors.
- GF-02: [AppRoutes.jsx](/d/RadiantHRAI_UI_New/src/app/router/AppRoutes.jsx) uses route-level lazy loading and Suspense.
- GF-03: [AuthGuard.jsx](/d/RadiantHRAI_UI_New/src/app/guards/AuthGuard.jsx) denies protected routes unless the store is explicitly authenticated.
- GF-04: [authStore.js](/d/RadiantHRAI_UI_New/src/core/auth/authStore.js) defines named authentication states instead of inferring authentication from a token alone.
- GF-05: [queryClient.js](/d/RadiantHRAI_UI_New/src/core/api/queryClient.js) configures one QueryClient and disables mutation retry.
- GF-06: [tenantStore.js](/d/RadiantHRAI_UI_New/src/core/tenant/tenantStore.js) provides separate tenant state instead of embedding tenant identifiers in business components.
- GF-07: [vite.config.js](/d/RadiantHRAI_UI_New/vite.config.js) configures the `@` alias and disables production source maps.
- GF-08: [web.config](/d/RadiantHRAI_UI_New/public/web.config) supports SPA routing and basic security headers.
- GF-09: Source code has no direct presentation Axios or `fetch` usage.
- GF-10: No sensitive values were found in environment examples or source logging.

## 5. Critical Red Flags

### CR-01: External requests can receive RadiantHRAI credentials

- Severity: Critical
- File: [apiClient.js](/d/RadiantHRAI_UI_New/src/core/api/apiClient.js:15)
- Evidence: The request interceptor reads the bearer token and tenant ID and applies them whenever the interceptor runs. It does not verify that `config.url` belongs to `env.apiBaseUrl`.
- Problem: An absolute external URL passed through `apiClient` would receive `Authorization` and `X-Tenant-ID`.
- Impact: Accidental token or tenant context disclosure to an untrusted origin.
- Future impact: Every future external integration will be vulnerable unless each caller is manually audited.
- Recommendation: Resolve absolute and relative URLs and attach credentials only to an allow-listed gateway origin. Keep public authentication calls on an explicit public configuration or a separate client only if transport requirements genuinely differ.

### CR-02: Authentication state can be established only through an imperative placeholder

- Severity: Critical
- File: [authStore.js](/d/RadiantHRAI_UI_New/src/core/auth/authStore.js:13)
- File: [main.jsx](/d/RadiantHRAI_UI_New/src/main.jsx:8)
- Evidence: The store defaults to unauthenticated and no initialization or login flow calls `setAuthenticated`. No protected route can be reached today through the UI.
- Problem: Authentication is correctly denied, but login, refresh/session validation, MFA, logout, and session expiration are not implemented.
- Impact: The application is not usable for authenticated business scenarios.
- Future impact: Without an explicit initialization lifecycle, sessions could become synchronized incorrectly or protected routes could be exposed through ad hoc store updates.
- Recommendation: Implement one backend-approved authentication lifecycle and make initialization the only path that transitions unauthenticated users to authenticated.

## 6. High-Priority Red Flags

### HP-01: Azure build environment variables do not match `env.js`

- Severity: High
- Files: [azure-pipelines.yml](/d/RadiantHRAI_UI_New/azure-pipelines.yml:39), [azure-pipelines-dev.yml](/d/RadiantHRAI_UI_New/azure-pipelines-dev.yml:48), [env.js](/d/RadiantHRAI_UI_New/src/config/env.js:5)
- Evidence: Pipelines inject old or module-specific variables and set `VITE_API_BASE_URL` to `/api/screen-config`. The centralized configuration reads `VITE_API_BASE_URL` as a generic gateway base.
- Impact: A deployed build can use the wrong gateway root or report an invalid configuration unexpectedly.
- Recommendation: Align the pipeline with the centralized environment contract. At minimum, inject a gateway base and expose module paths only through feature API functions.

### HP-02: No tenant or session cache cleanup lifecycle exists

- Severity: High
- Files: [tenantStore.js](/d/RadiantHRAI_UI_New/src/core/tenant/tenantStore.js:3), [tenantQueryKey.js](/d/RadiantHRAI_UI_New/src/core/tenant/queryKeys.js:3), [queryClient.js](/d/RadiantHRAI_UI_New/src/core/api/queryClient.js:5)
- Evidence: Query keys include tenant ID, but no code cancels queries, clears the QueryClient, or includes the authenticated user ID.
- Impact: Switching tenant or user does not cancel old requests or remove old session cache entries.
- Future impact: A stale tenant response or a response race could remain available after logout or tenant switching.
- Recommendation: Implement one session-change service that cancels in-flight requests, clears or isolates caches, resets tenant/menu state, and scopes keys to tenant and authenticated user.

### HP-03: HTTP 401 and 403 handling does not implement session/MFA/authorization lifecycle decisions

- Severity: High
- Files: [apiError.js](/d/RadiantHRAI_UI_New/src/core/errors/apiError.js:42), [apiClient.js](/d/RadiantHRAI_UI_New/src/core/api/apiClient.js:31)
- Evidence: The interceptor only returns a normalized error. It does not distinguish login 401s, business request 401s, expired sessions, or MFA-required responses.
- Impact: Incomplete authentication handling can leave the UI in an inconsistent state.
- Recommendation: Add contract-specific handling by authentication state: login/MFA failures stay local, business 401 starts approved session handling, and 403 remains permission denied.

### HP-04: The tenant header name and header contract are unverified

- Severity: High
- File: [apiClient.js](/d/RadiantHRAI_UI_New/src/core/api/apiClient.js:22)
- Evidence: `X-Tenant-ID` is invented in the foundation and is not backed by a verified backend contract.
- Impact: Requests may fail or use an unintended tenant mechanism.
- Recommendation: Replace it only after confirming the gateway's client/tenant contract and allowed header names.

### HP-05: MFA guard is disconnected from routing

- Severity: High
- Files: [MfaGuard.jsx](/d/RadiantHRAI_UI_New/src/app/guards/MfaGuard.jsx:3), [AppRoutes.jsx](/d/RadiantHRAI_UI_New/src/app/router/AppRoutes.jsx:24)
- Evidence: `/mfa` is public and `<MfaGuard>` is not used in the route tree.
- Impact: MFA routes are not enforcing MFA state and `/mfa/enroll` has no registered route.
- Recommendation: Implement routes only after verified MFA contracts exist, and compose the MFA guard between public login and protected app routes.

### HP-06: Permission deny behavior exists but is not integrated

- Severity: High
- File: [PermissionGuard.jsx](/d/RadiantHRAI_UI_New/src/app/guards/PermissionGuard.jsx:3)
- Evidence: The guard denies missing or absent permissions, but no route uses it and no menu service populates permissions.
- Impact: Permission UX is unavailable until backend screen permissions are mapped.
- Recommendation: Integrate only verified permission identifiers and keep backend authorization as the final authority.

### HP-07: IIS header policy lacks CSP and cache policy

- Severity: High
- File: [web.config](/d/RadiantHRAI_UI_New/public/web.config:2)
- Evidence: Basic frame, MIME, and referrer headers exist, but no Content Security Policy or static-asset cache policy is defined.
- Impact: CSP and cache behavior remain hosting-dependent.
- Recommendation: Coordinate a CSP with gateway origins and deployed MSAL/SignalR dependencies; add explicit cache rules for hashed assets and HTML.

## 7. Medium-Priority Issues

### MP-01: `routeRegistry.js` is not used

- Severity: Medium
- File: [routeRegistry.js](/d/RadiantHRAI_UI_New/src/app/router/routeRegistry.js:1)
- Impact: It is currently duplicate documentation rather than a functioning registry.
- Recommendation: Either implement controlled dynamic route registration or remove the file before business modules begin.

### MP-02: Environment validation is logged but does not block startup

- Severity: Medium
- File: [main.jsx](/d/RadiantHRAI_UI_New/src/main.jsx:8)
- Impact: A missing API base or invalid MSAL configuration is logged while the app still starts.
- Recommendation: Render a startup configuration error for required public configuration rather than allowing a partially configured application.

### MP-03: Error Boundary logs raw component stack in browser console

- Severity: Medium
- File: [ErrorBoundary.jsx](/d/RadiantHRAI_UI_New/src/shared/components/feedback/ErrorBoundary.jsx:10)
- Impact: Console diagnostics may become noisy or expose implementation details in production.
- Recommendation: Use an allow-listed sanitized logging adapter and do not log API payloads or employee data.

### MP-04: MSAL cache location needs security and lifecycle verification

- Severity: Medium
- File: [msalConfig.js](/d/RadiantHRAI_UI_New/src/core/auth/msalConfig.js:13)
- Impact: Session storage is not an approved bearer-token strategy until RadiantHRAI's login contract is verified.
- Recommendation: Keep challenge secrets and recovery codes in memory and coordinate cookie/bearer storage with security requirements.

### MP-05: Playwright web-server configuration did not start reliably

- Severity: Medium
- Files: [playwright.config.js](/d/RadiantHRAI_UI_New/playwright.config.js:3), [vite.config.js](/d/RadiantHRAI_UI_New/vite.config.js:11)
- Evidence: The first direct `npm run test:e2e` run timed out waiting for `127.0.0.1:4173`. It passed when preview was explicitly started with `--host 127.0.0.1`.
- Impact: The documented E2E command is not independently reliable in this Windows environment.
- Recommendation: Align preview host and base URL in Playwright configuration or add a stable web-server host setting.

### MP-06: IIS rewrite rule may intercept API-like paths

- Severity: Medium
- File: [web.config](/d/RadiantHRAI_UI_New/public/web.config:16)
- Impact: Same-origin `/api/*` requests would match the SPA fallback if no physical file exists.
- Recommendation: Add an explicit stop rule or exclusion for `/api` when gateway traffic is hosted under an IIS reverse-proxy path.

### MP-07: Documentation does not explain verified implementation gaps

- Severity: Medium
- Files: [API_INTEGRATION.md](/d/RadiantHRAI_UI_New/docs/API_INTEGRATION.md:1), [DEVELOPER_GUIDE.md](/d/RadiantHRAI_UI_New/docs/DEVELOPER_GUIDE.md:1)
- Impact: A junior developer may interpret infrastructure as an implemented login or CRUD pattern.
- Recommendation: Mark authentication, MFA, tenant, permissions, and CRUD as pending until backend contracts are supplied.

## 8. Low-Priority Issues

### LP-01: `MfaGuard` and `routeRegistry` increase file count before real use

- Severity: Low
- Impact: A small amount of speculative infrastructure exists.
- Recommendation: Retain now if it is part of the approved authentication roadmap; otherwise remove after the initial lifecycle is implemented.

### LP-02: Shared component folder is intentionally minimal

- Severity: Low
- Impact: Business development can currently use only `Button`; this is a feature-ready gap, not an overlibrary problem.
- Recommendation: Add components only when a verified screen requires them.

### LP-03: README is brief

- Severity: Low
- Impact: It points to commands but not scripts or backend prerequisites.
- Recommendation: Add a short local setup section for environment variables and authentication status.

## 9. Security Assessment

Implemented controls:

- Protected routes deny non-authenticated store states.
- Permission guard denies missing permissions.
- Vite environment values are treated as public configuration.
- Production source maps are disabled.
- Basic IIS security headers are configured.
- No password, MFA secret, or recovery-code persistence was found.
- No unsafe HTML rendering was found.
- No direct presentation Axios or `fetch` usage was found.

Configured but unverified:

- MSAL browser configuration.
- Bearer-token injection.
- Cookie transport settings.
- Correlation IDs.
- Tenant header.
- SignalR authentication.

Placeholders or missing controls:

- Authentication initialization and logout.
- MFA challenge verification.
- Refresh/session-expiration handling.
- Backend permission population.
- Tenant cleanup and cache cancellation.
- External URL credential allow-list.
- CSP.
- CSRF/cookie security by hosting and backend.
- Open redirect validation.

The store default is secure for access control because it starts unauthenticated. It is not an authentication implementation.

## 10. Backend Integration Assessment

The Axios client is sufficiently centralized for normal business APIs. It supports timeout, bearer and tenant context, correlation headers, upload/download helpers, and normalized Axios errors.

It does not yet support verified token propagation without leaking external credentials, tenant switching cleanup, public authentication requests, or cancellation coordination. The current pipeline also does not supply the generic gateway contract assumed by `env.js`.

No backend routes or response properties were invented in the foundation.

## 11. Developer Experience Assessment

A future developer currently needs to add:

1. Feature page/component files.
2. Feature API file.
3. Feature hook file.
4. Mapper/schema/constants files as needed.
5. Route registration.
6. Query keys.
7. Permission contract.
8. Form binding.

However, no reference Organization CRUD implementation exists, and no shared form/table foundation is available. The API and route pattern are understandable but not demonstrated end-to-end.

The practical workflow should be:

```text
verified screen contract
  -> feature API
  -> feature mapper/schema
  -> feature query/mutation hooks
  -> feature page/components
  -> controlled route
  -> permission guard
  -> test
```

Central infrastructure should not be changed for each screen.

## 12. Dependency Assessment

Required for the intended foundation:

- React, React DOM, React Router: application runtime and routing.
- Vite and plugin: build/runtime.
- Axios: centralized HTTP client.
- TanStack Query: server state.
- Zustand: clearly scoped shared client state.
- React Hook Form, Zod, resolver: mandated form foundation, not yet used by business code.
- MSAL: planned Microsoft SSO, but no runtime initialization.
- SignalR: planned real-time foundation, no connection lifecycle.
- Vitest, Testing Library, jsdom: unit testing.
- Playwright: browser testing.
- ESLint, Prettier: quality tooling.

No dependency duplication was found. React Hook Form/Zod/MSAL/SignalR are configured or architecturally intended but not currently exercised. The audit did not install or remove dependencies.

## 13. Performance Assessment

Measured build results:

- Initial JavaScript: 289.53 kB (91.30 kB gzip)
- Total listed CSS: 1.86 kB (0.83 kB gzip)
- Each route/page is a separate lazy-loaded chunk
- Production source maps are disabled

This is a lightweight initial build. There is no measured evidence of runtime rendering performance, request waterfalls, or deployment asset loading.

Current risks are not premature optimization issues: unauthenticated initialization is absent, stale cache cleanup is absent, and every future feature will inherit only the current 30-second stale time. Those need contract-specific decisions rather than premature memoization.

## 14. Testing Assessment

Unit tests:

- 2 tests passed
- They verify only network and 422 error normalization

E2E test:

- 1 test passed when preview was started explicitly with `127.0.0.1`
- It verifies only that `/login` renders a heading

The suite does not meaningfully verify authentication, MFA, permissions, tenant isolation, external URL tokens, cache cleanup, cancellation, or session transitions.

Meaningful missing tests include API request and response interceptors, absolute URL token protection, auth guard state transitions, MFA route behavior, permission denial, tenant and user cache isolation, logout/tenant switching cancellation, and 401/403 handling.

## 15. Deployment Assessment

Deployment compatibility is mostly preserved:

- Azure pipeline Node 22 and `npm ci` remain
- Existing build agent and deployment agent names remain
- Existing IIS site, application pool, and Dev deployment path remain
- `dist` and `web.config` validation remain

The build environment mismatch is a required correction. The pipeline should use `VITE_API_BASE_URL=https://aiapi.radianthr.in/api`, not a module-specific URL, unless the backend contract uses a different gateway shape. The pipeline's old multiple `VITE_API_BASE_URL_*` variables do not satisfy this centralized environment configuration.

No deployment or IIS infrastructure was modified during the audit.

## 16. Production Readiness Scores

### Architecture foundation readiness

| Category                         | Weight | Score | Evidence                                                                                                                   |
| -------------------------------- | -----: | ----: | -------------------------------------------------------------------------------------------------------------------------- |
| Architecture and maintainability |    20% | 17/20 | Clean layer separation and route lazy loading; `routeRegistry` is unused and feature patterns are not demonstrated         |
| Backend integration              |    20% |  9/20 | One API client exists, but external URL protection, tenant contract, public calls, and session handling are missing        |
| Security                         |    20% | 10/20 | Secure default deny and basic headers; authentication, MFA, CSP, cache cleanup, and external URL protection are incomplete |
| Performance                      |    15% | 12/15 | Small initial bundle and route chunks; runtime/request behavior is unverified                                              |
| Code quality                     |    10% |  9/10 | JavaScript-only, lint passes, naming is consistent                                                                         |
| Testing                          |    10% |  3/10 | Unit/E2E smoke tests pass, but critical security behavior is untested                                                      |
| Deployment/documentation         |     5% |   3/5 | IIS and pipeline structure retained; environment variables mismatch and e2e web-server reliability issue                   |

**Architecture foundation score: 63/100**

### Complete application production readiness

| Category                         | Weight | Score | Evidence                                                       |
| -------------------------------- | -----: | ----: | -------------------------------------------------------------- |
| Architecture and maintainability |    20% | 14/20 | Foundation is usable but not demonstrated with a CRUD feature  |
| Backend integration              |    20% |  4/20 | No verified business endpoints or authentication contracts     |
| Security                         |    20% |  5/20 | Placeholder auth/MSAL/MFA and external credential leakage risk |
| Performance                      |    15% |  9/15 | Good initial build structure; runtime data behavior unverified |
| Code quality                     |    10% |  8/10 | Strong foundation conventions, lint passes                     |
| Testing                          |    10% |  2/10 | Smoke-level tests only                                         |
| Deployment/documentation         |     5% |   3/5 | Deployment structure exists; environment alignment remains     |

**Complete application production score: 45/100**

These scores are foundation assessments, not promises of backend or infrastructure readiness.

## 17. Recommended Architecture Improvements

1. Add origin allow-listing to the Axios interceptor before any external URL integration.
2. Implement approved authentication/session initialization and logout.
3. Implement MFA and permission guards only with verified backend state contracts.
4. Add QueryClient and request cancellation to tenant/user/session transitions.
5. Align pipeline variables with `env.js`.
6. Add a tested public-auth transport strategy if login endpoints must bypass bearer injection.
7. Implement a CSP and asset cache rules with IIS.
8. Add a minimal Organization reference CRUD only after its backend contracts are available.
9. Remove or complete `routeRegistry.js` and unused MFA route infrastructure.
10. Add critical test coverage before business development.

## 18. Prioritized Remediation Plan

### Before business modules

- Correct external URL token protection.
- Implement authentication initialization and logout lifecycle.
- Verify and align tenant header contract.
- Implement tenant/user cache cleanup and cancellation.
- Align Azure pipeline environment variables.
- Integrate MFA and permission state only with verified contracts.
- Add CSP and API rewrite exclusions.

### Before first production screen

- Implement a verified feature CRUD API pattern.
- Add RHF/Zod form controls and backend validation mapping.
- Add loading, empty, error, and success components only as required.
- Implement meaningful API, guard, cache, and tenant tests.
- Verify direct URL navigation on IIS.

### Before enterprise launch

- Complete authentication and SSO verification.
- Complete MFA and recovery flows.
- Complete authorization and backend audit.
- Add monitoring and sanitized logging.
- Run dependency, security header, browser, and E2E verification in CI.

## 19. Verification Results

Commands executed:

- `npm run lint`: Passed.
- `npm run test`: Passed; 2 unit tests.
- `npm run build`: Passed.
- `npm run test:e2e`: 1 Playwright test passed after starting preview explicitly with `127.0.0.1`.
- Direct first `npm run test:e2e` attempt: Failed while waiting for `127.0.0.1:4173`.
- `npm audit`: 0 known vulnerabilities reported.

Build output:

- 289.53 kB JavaScript, 91.30 kB gzip.
- 1.86 kB CSS, 0.83 kB gzip.
- Production source maps disabled.

No successful verification should be interpreted as proof of security or backend correctness.

## 20. Pending Backend Dependencies

- Login endpoint and response contract
- Microsoft Entra ID redemption contract
- RadiantHRAI JWT or approved HttpOnly cookie session contract
- MFA challenge, verification, enrollment, and replacement contracts
- Session refresh or expiration contract
- Tenant/client identifier contract
- Dynamic menu contract
- Screen and operation permission contract
- Organization CRUD contract
- Logout/session revocation contract
- SignalR hubs and event contracts
- CSP and CSRF security requirements
