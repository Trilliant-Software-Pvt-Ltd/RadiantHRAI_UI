# Developer Onboarding

1. Clone the approved repository.
2. Install Node.js 22.
3. Run `npm ci`.
4. Run `npm run dev`; `.env.development` provides the development API Gateway URL. Use `.env.local` only to override public settings.
5. Read `ARCHITECTURE.md` and `DEVELOPER_GUIDE.md`.
6. Review `BACKEND_CONTRACTS.md` before writing API code.
7. Obtain Swagger or controller/DTO verification for the target endpoint.
8. Create only the required feature folders.
9. Implement API, mapper, schema, hooks, components, and route.
10. Apply only verified permissions.
11. Run lint, format check, tests, build, E2E, and audit.
