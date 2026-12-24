# Backend Contract Register

This document records only contract evidence found in the repository. It does not claim backend verification unless Swagger, backend source, or gateway behavior confirms the route.

## Development Gateway

- Gateway reference: `https://aiapi.radianthr.in/api`
- Verification source: user confirmation that the public gateway exposes `POST /api/auth/login` with the same request and response format as the direct service.
- Status: Gateway login route and format confirmed by the user; a live credentialed login has not been tested.

## Browser sessions

Verified against the local backend `Auth/Controller/LoginController.cs`, `Gateway/Program.cs` and `Gateway/appsettings.json`; deployment has not been verified. Use credentialed requests with `X-Radiant-Session: 1` and the configured HTTPS UI origin.

- `POST /api/auth/login` and `POST /api/auth/microsoft` set an opaque, host-only `__Secure-RadiantSession` cookie (`HttpOnly; Secure; SameSite=Strict; Path=/api/auth`) after successful authentication.
- For `http://localhost:5173` only, the updated Gateway uses `SameSite=None; Partitioned` when setting and expiring that cookie. It retains `Secure`, `HttpOnly`, and the auth path. Deploy the Gateway before testing local sign-in against the hosted API.
- `GET /api/auth/session` returns `200` with `Status`, the original `Token`, and `User` (`EmployeeID`, `EmployeeName`), or `401` without a valid session. The Auth process caches the session only until the JWT expires (currently eight hours). No renewal occurs. Restarts or eviction require sign-in; multiple instances need session affinity or a shared session store.
- `POST /api/auth/logout` returns `204`, removes the cached session and expires the cookie. Already issued bearer tokens are not revoked. Visiting `/login` does not sign out.

## Username and Password Login

Backend Swagger at `http://192.168.3.2:8183/swagger/v1/swagger.json` describes:

- Method and service route: `POST /api/Login/login`
- Request DTO: `LoginDTO`, with nullable string properties `ClientId`, `Id`, `Pass`, and `SourceID`
- Response: Swagger lists HTTP 200 without a response schema. A user-provided successful response contains `Status`, `Token`, and `User` with `EmployeeID` and `EmployeeName`.
- Security: Swagger declares a global Bearer requirement; the login operation does not override it.
- Status: The direct service route and a successful response have been confirmed. Error and MFA contracts remain unverified.
- The UI uses gateway route `POST /api/auth/login` with the same request and response format, as confirmed by the user.
- Local development uses `ClientId: "ai"` and the temporary `SourceID: "1"` requested by the user; this is not an IPv4 address. Login must be explicitly enabled with `VITE_LOGIN_ENABLED=true` and a configured `VITE_API_BASE_URL` ending in `/api`.
- The provided development service uses HTTP. Credentials and tokens sent to it are unencrypted; use HTTPS outside the explicitly approved development network.

Evidence found in the existing UI reference:

- Method: POST
- Gateway route: `/auth/login`
- Payload fields observed: `clientId`, `id`, `pass`, `sourceID`
- Auth requirement: public
- Source: tracked existing `src/auth/services/loginApi.js`
- Status: Historical reference only; the user confirmed the gateway uses the direct-service request and response format described above.

The historical reference's payload casing has not been independently verified.

### Session profile and unit save audit fields

- The user supplied a gateway login response whose `User` includes numeric `EmployeeID`,
  string `EmployeeName` and string `SourceID`. The login boundary maps these to `employeeId`,
  `name` and `sourceId`; the authenticated transition stores only these profile values under
  sessionStorage keys `EmployeeID`, `EmployeeName` and `SourceID`. Storage represents the
  numeric ID as a string. Tokens, credentials, roles and menus are not persisted by this flow.
- Authentication continues to depend on the verified server response/session, never these
  storage keys. Existing responses without `SourceID` remain compatible with sign-in; there
  is no invented default source for saving records.
- After successful server session restoration, a previously stored SourceID may be retained
  only when the returned employee ID and name match. A new login never reuses a previous
  login's missing SourceID. Logout, session expiry, failed restoration and transitions into
  MFA clear the three profile keys without clearing unrelated sessionStorage values.
- Every Entity, Sub-Entity and Cell create/update service reads and validates the current
  sessionStorage profile against the authenticated user before making its request.
  `CreatedByUser` is the stored EmployeeName and `SourceID` is the stored SourceID, overriding
  older or null values in a fetched record. EmployeeID is stored but is not added to unit
  request DTOs that do not define it. Missing, mismatched or inaccessible profile data blocks
  the save with an explicit sign-in/storage error rather than sending empty or stale audit fields.
- Entity uses multipart fields for both values; Sub-Entity and Cell use JSON properties.
  Other record fields and auth/permission decisions are unchanged.

The Mobile option changes the login form only. Mobile sign-in does not send a request because
its backend contract has not been verified. Company SSO selects the existing username/password
form; it does not initiate a separate SSO flow.

## Password Recovery

The direct-service Swagger documents `POST /api/ForgotPassword/forgotpassword`,
`POST /api/ForgotPassword/generateandsendotp`, `POST /api/ForgotPassword/verify-otp`, and
`POST /api/ForgotPassword/reset-password`. It does not document their response bodies.
The gateway routes, successful response formats, sequence, and expiry or lockout rules remain
unverified. The password recovery screens are UI previews only; they do not call these endpoints,
send emails, or verify codes.

## Authenticator UI Preview

Sign in uses the verified gateway username/password contract. A separate "Preview 2FA" button
opens the UI-only authenticator screen for a work email, user name, or login ID. The six-digit code
represents a Google Authenticator or Microsoft Authenticator code, not email verification or
password recovery. This preview makes no login or verification requests, clears the password
before opening the code screen, and never creates an authenticated session or grants workspace
access. Any six digits can demonstrate the UI, but are not accepted as authentication.
Required 2FA needs verified backend challenge and verification contracts.

After a successful gateway login, an additional cosmetic 2FA demo shows sample code `123456`
and a "Continue to workspace" button. Authentication is complete before this step; it is not an
MFA challenge or a security gate. No verification endpoint is called and no authentication or MFA
guard is changed. The sample code only illustrates the future UI flow.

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

These reference routes have not been independently verified against Swagger or backend source.

The user supplied `GET /core-settings/Organization/GetOrganisationList` for the layout dropdown
and an array response containing `RDHR0000IID_Encrypted`, `RDHR0000IName`, `ShortName`,
`RDHR0000ILogo`, and `EntityCount`. The encrypted ID identifies the selected organization's
structure request. The supplied response contains no numeric organization ID; entity creation
uses the numeric `RDHR0000IID` from the structure response instead. Live behavior has not
been independently verified.

The setup screen uses the existing organization list integration to choose between the first-login
screen and the setup overview. A non-empty list does not establish setup completion: the overview
progress remains sample data. Organization creation, the list contract, and persisted setup
progress require backend verification.

After successful GST-based creation, the company profile uses the confirmed values in memory for
the current session. Save changes validates the preview but does not save edits or uploads, and the
screen cannot reload those values after a page refresh, until the profile read and update contracts
are verified.

## Organization Structure

- The existing UI calls `GET /core-settings/SetupOverview/GetOrganizationStructure`. The user
  supplied a response with an `organizations` array containing organization IDs, names, address
  fields, and nested `entities` and `subEntities`.
- For the entity page, the user confirmed
  `GET /core-settings/SetupOverview/GetOrganizationStructure/{EncryptedId}` with the same
  `{ "organizations": [...] }` response shape. The path parameter comes from the selected
  dropdown item's `RDHR0000IID_Encrypted` and is URL-encoded. The unit list reloads when that
  selection changes; no unfiltered request is sent if the encrypted ID is missing.
- The user confirmed that organization items contain numeric `RDHR0000IID` and
  `RDHR0000IID_Encrypted`. Creation uses `RDHR0000IID` from the selected Search units company.
  The mapper also retains support for the previously supplied `organizationId` response field.
- The setup overview continues to use the existing unfiltered route.
- The existing mapper also expects `cells` with `cellId` and `cellName`; a cell example and live
  response have not been independently verified.
- The user confirmed that structure records include `RDHR0000IIID_Encrypted` for entities,
  `RDHR0000IIIID_Encrypted` for sub-entities, and `RDHR0000IVID_Encrypted` for cells. Entity
  detail requests use the entity encrypted ID, never its numeric ID. Internal tree selection IDs
  are namespaced by unit kind to avoid collisions between entity, sub-entity and cell numeric IDs.

## Create Entity

- Gateway route: `POST /core-settings/Entity/CreateEntity`, using `multipart/form-data`.
- Source: user-provided endpoint, request field list and success response; live behavior has not
  been independently verified.
- The user corrected the parent organization field to numeric `RDHR0000IID`, not
  `RDHR0000IID_Encrypted`. The UI sends the numeric ID from the selected Search units company,
  `RDHR0000IName` (organization name),
  `RDHR0000IIName`, `RDHR0000IIShortName` (entity code), `PhoneNo`, `Email`, `IsActive=false`
  and `LogoSameAsOrganization`. When organization branding is disabled, an optional selected
  `Logo` file is sent; inherited logos are omitted.
- Add entity requires a loaded company with a valid numeric ID. It resets all entity-specific input
  fields and file selections, retaining the company name and existing branding preference default.
  Address inheritance starts unchecked; checking it displays the structure response's company
  address. Unchecking it clears the address inputs for manual entry.
- `RDHR0000IIAddress` combines address line 1, PIN code, city and state in that order, separated
  by commas, as specified by the user. For organization addresses, the user supplied a structure
  API response containing `AddressLine1`, `PostalCode`, `City`, and `State`. Creation is blocked
  if any inherited address field is missing. Website is not sent. The user stated that the stored
  procedure supplies creation metadata and entity IDs. The requested CreatedByUser and SourceID
  values now come from the session profile described above rather than being omitted on creation.
- The user confirmed the current success response
  `{ "Message": "Entity created successfully", "Icon": "success" }`. The UI displays `Message`
  on success and rejects `Icon: "error"` or an unconfirmed response. The previously supplied
  `title`/`logo` format remains supported. The response has no new entity ID. After saving, the
  structure is refreshed and the new entity is selected when exactly one new ID matches its
  submitted name under the saved company. The search is cleared so the selection is visible.
  If the match is missing or ambiguous, the UI asks the user to select it rather than guessing.
  Explicit pending navigation takes priority; changing navbar organization during the save does
  not select an entity in the new organization's tree.

## Entity Details and Update

- User-confirmed gateway route: `GET /core-settings/Entity/GetEntityByID/{EncryptedId}`.
  Selection expands the entity card and requests its URL-encoded structure encrypted ID.
- The supplied response is one flat object with numeric `RDHR0000IID` and `RDHR0000IIID`,
  string `RDHR0000IIID_Encrypted`, boolean `IsActive`, `IsDeactivated` and
  `LogoSameAsOrganization`, nullable string `CreatedByUser` and `SourceID`, and string `CreatedDate`,
  `RDHR0000IName`, `RDHR0000IIName`, `RDHR0000IIShortName`, `RDHR0000IIAddress`,
  `PhoneNo` and `Email`. The supplied `Logo` and `Stamp` are null. Live behavior has not been
  independently verified.
- The mapper rejects mismatched numeric organization/entity identities and malformed responses.
  Encrypted values are opaque and may differ between structure and detail responses; numeric
  identities are checked instead of assuming ciphertext equality.
- Details use a tenant-, user-, session-, organization- and entity-scoped TanStack Query
  in-memory cache. At the user's request, the selected mapped record is also copied to a
  `radiant:entity-edit:` localStorage key with that same scope. Edit reads the localStorage copy
  without another GET and rejects missing, malformed or changed copies rather than editing
  another record. Storage failures are reported explicitly. The copy is removed when selection
  changes, details refresh or the screen unmounts; a fresh selection never trusts an old
  localStorage copy instead of loading details. No authentication tokens are stored.
  Loading/error states disable Edit; failed detail requests have a Retry action.
- The user confirmed `POST /core-settings/Entity/CreateEntity` also updates an existing entity.
  Updates send the returned `RDHR0000IIID_Encrypted`, numeric `RDHR0000IIID`, and preserve
  `IsActive`, `IsDeactivated` and `CreatedDate`, alongside the
  editable fields and numeric organization ID. Successful updates invalidate the detail cache,
  refresh the structure and keep that entity selected. Edit itself does not invalidate the cache.
  The latest user-supplied response confirms nullable `CreatedByUser` and `SourceID`. These
  remain null in the mapped/stored detail record when returned as null, but every save sends
  the current session EmployeeName and SourceID instead of those old/null audit values.
- Because the detail response has only the combined `RDHR0000IIAddress`, editing presents one
  complete Address field; it does not guess separate PIN, city or state values or an address
  inheritance flag. The checkbox starts unchecked for a loaded record and can still be checked
  to copy the selected organization's full address; unchecking clears it for manual entry.
  Creation retains its existing separate address inputs and inheritance checkbox.
- Website is not an Entity API field. Existing-record website and logo replacement are disabled.
  Non-null Logo/Stamp response representations and asset-retention semantics are unverified;
  entities containing those assets can be viewed but cannot be edited until that contract is supplied.

## Sub-Entity and Cell Details, Creation and Update

Source: user-provided detail responses, request examples, and confirmation that both save routes
use POST JSON for creation and update. Live backend behavior has not been independently verified.

- Sub-Entity detail: `GET /core-settings/SubEntity/GetSubEntityByID/{EncryptedId}`.
  The flat response contains `RDHR0000IIIID_Encrypted`, numeric organization `RDHR0000IID`
  and parent entity `RDHR0000IIID`, `RDHR0000IIIName`, nullable `RDHR0000IIICode`, and
  the common fields below.
- Cell detail: `GET /core-settings/Cell/GetCellByID/{EncryptedId}`.
  The flat response contains `RDHR0000IVID_Encrypted`, numeric `RDHR0000IID` and
  `RDHR0000IIID`, `RDHR0000IVName`, nullable `RDHR0000IIIID` (parent Sub-Entity) and
  `CellCode`, and the common fields below.
- Common fields: boolean `IsDefault`; nullable booleans `IsActive` and `IsDeactivated`;
  nullable strings `CreatedByUser`, `CreatedDate` and `SourceID`; nullable numeric employee
  ID `HEAD_RDHR0000XIVID`. The user confirmed that null GET fields may be sent back unchanged.
- The responses do not contain their own numeric Sub-Entity/Cell record IDs. The UI retains the
  requested numeric structure ID for cache/selection identity; it is not added as an invented
  request field. Organization and parent entity identities are checked against the selected
  hierarchy. A non-null Cell parent Sub-Entity must match the hierarchy; null remains null on edit.
- Sub-Entity save: `POST /core-settings/SubEntity/CreateSubEntity`, `application/json`.
  The body uses the fields from its detail response, including the returned encrypted ID for updates.
- Cell save: `POST /core-settings/Cell/CreateCell`, `application/json`.
  The body uses the fields from its detail response. On updates, the returned
  `RDHR0000IVID_Encrypted` is also sent as the `encryptedId` query parameter. New records omit
  the encrypted ID body/query values.
- The user confirmed the shared success response
  `{ "Message": "Record created successfully", "Icon": "success" }`. The UI displays `Message`,
  rejects `Icon: "error"`, and does not report unconfirmed responses as success.
- Selecting either unit expands it and loads its encoded encrypted-ID route. Edit reads the
  selected mapped localStorage copy without another GET, using the same scoped cache/storage
  lifecycle as Entity. Save refreshes the detail and hierarchy caches, reselects an edited record,
  or selects a unique new numeric ID/name under the saved parent. Parent branches are expanded
  after the refreshed structure is rendered. Pending navigation and navbar organization changes
  take priority over automatic selection.
- Add Sub-Entity requires a valid company and entity; Add Cell requires a valid company, entity
  and Sub-Entity. Parent numeric IDs come from that hierarchy. New forms have blank name/code
  fields, retain the existing Active default of true, and send `IsDefault=false`, null
  CreatedDate/deactivation metadata and a null head ID. CreatedByUser and SourceID come from
  the session profile on every save. Code is optional and an empty code is sent as null.
  Updates preserve the creation date, default/deactivation flags and head IDs; an untouched null
  Active value stays null rather than being silently converted by the checkbox.
- Head employee lookup has not been supplied. The form shows the existing numeric head ID
  read-only instead of sending a free-text employee name as an ID. A null Cell parent is shown
  as unassigned on edit, not silently replaced by the tree's Sub-Entity.

The Role and Access screen uses local sample data. Its changes are temporary and do not affect
authorization; role management and assignment contracts must be verified before connecting it
to real access.

## Missing Contracts

- MFA challenge and verification models
- Recovery code and authenticator replacement models
- JWT claims and tenant/client resolution
- Tenant header or claim mechanism
- Dynamic menu response
- Screen permission identifiers
- Operation permission identifiers
- SignalR hub and event names
