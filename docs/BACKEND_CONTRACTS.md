# Backend Contract Register

This document records only contract evidence found in the repository. It does not claim backend verification unless Swagger, backend source, or gateway behavior confirms the route.

## Development Gateway

- Gateway reference: `https://aiapi.radianthr.in/api`
- Verification source: existing environment and pipeline configuration
- Status: Gateway origin identified; route behavior is not live-verified.

## Username and Password Login

Evidence found in the existing UI reference:

- Method: POST
- Gateway route: `/auth/login`
- Payload fields observed: `clientId`, `id`, `pass`, `sourceID`
- Auth requirement: public
- Source: tracked existing `src/auth/services/loginApi.js`
- Status: Reference evidence only; backend DTO and response contract require cross-checking before implementation.

Do not implement a login screen against this route until the backend controller and response model are verified.

## Microsoft SSO Redemption

Evidence found in the existing UI reference:

- Method: POST
- Gateway route: `/auth/microsoft`
- Payload field observed: `clientId`
- Header observed: `Authorization: Bearer <Microsoft access token>`
- Source: tracked existing `src/auth/services/microsoftLoginApi.js`
- Status: Reference evidence only; exact gateway route and redemption response require backend verification.

The Microsoft access token is distinct from the RadiantHRAI session token.

## Organization Reference

Evidence found in the existing UI reference:

- List: `GET /Organization/GetAllOrganization`
- Dropdown: `GET /Organization/GetOrganisationList`
- Create: `POST /Organization/CreateOrganization`
- Update: `PATCH /Organization/UpdateOrganization/{encryptedId}`
- Delete: `PATCH /Organization/DeleteOrganization/{encryptedId}`
- Source: tracked existing organization services and mappers
- Status: Reference evidence only; verify against controller/DTO/Swagger before integration.

The reference feature is intentionally blocked because no Swagger or backend repository is available in this workspace.

## Missing Contracts

- MFA challenge and verification models
- Recovery code and authenticator replacement models
- Session initialization and restoration
- Logout/session revocation
- JWT claims and tenant/client resolution
- Tenant header or claim mechanism
- Dynamic menu response
- Screen permission identifiers
- Operation permission identifiers
- SignalR hub and event names
