# Testing Guide

Commands:

- `npm run lint`
- `npm run format:check`
- `npm run test`
- `npm run build`
- `npm run test:e2e`
- `npm audit`

Use Vitest for API, guard, mapper, store, and shared-component behavior. Mock transports only in tests.

Use Playwright for browser startup and route behavior. The preview web server starts automatically.
